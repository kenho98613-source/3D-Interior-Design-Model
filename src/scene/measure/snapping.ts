import * as THREE from 'three';
import { dimensionsOf } from '../../furniture/placement';
import { TV_WALL_MILLWORK, useModelStore } from '../../store/useModelStore';
import type { Vec3Tuple } from '../../types/model';

/**
 * Object snap (OSNAP) for the measuring tool. Candidates come from the boxes of whatever is
 * really visible around the pointer, and are compared on screen, so the tolerance is the same
 * at every zoom level.
 */

export type SnapKind =
  | 'endpoint'
  | 'intersection'
  | 'midpoint'
  | 'quadrant'
  | 'perpendicular'
  | 'nearest';

export interface Pick {
  point: Vec3Tuple;
  /** Null when the pointer is not near anything to snap to */
  snap: SnapKind | null;
}

export interface PickInput {
  clientX: number;
  clientY: number;
  camera: THREE.Camera;
  dom: HTMLElement;
  scene: THREE.Scene;
  /** First point of the measurement in progress */
  start: Vec3Tuple | null;
  /** Measuring on plan: heights do not count */
  planar: boolean;
  osnap: boolean;
  /** Keep the second point straight along one axis, unless it snaps to something */
  ortho: boolean;
  tolerancePx: number;
}

interface Segment {
  a: THREE.Vector3;
  b: THREE.Vector3;
  /** Edge of a whole piece, preferred over the panels and frames inside it */
  overall?: boolean;
}

interface Candidate {
  kind: SnapKind;
  point: THREE.Vector3;
  score: number;
}

/** Added to the distance in px, so that a corner wins over a line that is slightly closer. */
const PENALTY_PX: Record<SnapKind, number> = {
  endpoint: 0,
  intersection: 1,
  quadrant: 2,
  midpoint: 3,
  perpendicular: 3,
  nearest: 1000,
};

const BOUNDS = new THREE.Box3(
  new THREE.Vector3(-1.1, -0.05, -1.8),
  new THREE.Vector3(6.8, 3, 5.2)
);
const OVERALL_BONUS_PX = 6;
/** Fronts and tops this close to the overall size count as the overall size */
const FLUSH_M = 0.022;
const STRIP_M = 0.03;
const MAX_VISIBILITY_CHECKS = 12;
const ROUND_GEOMETRY = /^(Cylinder|Sphere|Ring|Circle|Cone|Torus|Capsule|Lathe|Tube)/;
const ROUND_ITEMS = new Set(['table_pedestal', 'rug_round']);
const IGNORED_GROUPS = new Set(['measure-tool-3d', 'furniture-selection-gizmo']);

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/** Material opacity; 1 for anything that hides what is behind it. */
function opacityOf(mesh: THREE.Mesh): number {
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  return mat?.transparent ? mat.opacity : 1;
}

/** Coloured caps and films laid on walls; they overhang by a few mm, so measure what is below */
function isSkin(mesh: THREE.Mesh): boolean {
  const { geometry } = mesh;
  return geometry instanceof THREE.BoxGeometry && geometry.parameters.height < 0.01;
}

function visibleMeshes(root: THREE.Object3D, out: THREE.Mesh[] = []): THREE.Mesh[] {
  if (!root.visible || IGNORED_GROUPS.has(root.name)) return out;
  if (root instanceof THREE.Mesh && opacityOf(root) >= 0.15 && !isSkin(root)) out.push(root);
  for (const child of root.children) visibleMeshes(child, out);
  return out;
}

const isGlassy = (mesh: THREE.Mesh) => opacityOf(mesh) < 0.7;

/** What the ray meets: the first thing, and what can be seen through it when that is glass. */
function visibleHits(meshes: THREE.Mesh[]): THREE.Intersection[] {
  const hits = raycaster.intersectObjects(meshes, false).filter((h) => BOUNDS.containsPoint(h.point));
  const solid = hits.findIndex((h) => !isGlassy(h.object as THREE.Mesh));
  if (solid <= 0) return hits.slice(0, 1);
  return [hits[0], hits[solid]];
}

interface Piece {
  /** Identifies the piece, so that its overall box is only added once */
  key: object;
  toWorld: THREE.Matrix4;
  box: THREE.Box3;
  round: boolean;
}

const IDENTITY = new THREE.Matrix4();

const FIXED_PIECES: Piece[] = [
  TV_WALL_MILLWORK.overhead,
  TV_WALL_MILLWORK.leftGlassCabinet,
  TV_WALL_MILLWORK.rightGlassCabinet,
].map((part) => ({
  key: part,
  toWorld: IDENTITY,
  box: new THREE.Box3(
    new THREE.Vector3(part.minX, part.minY, TV_WALL_MILLWORK.wallBackZ),
    new THREE.Vector3(part.maxX, part.maxY, TV_WALL_MILLWORK.frontZ)
  ),
  round: false,
}));

/** The furniture or built-in cabinet that a mesh is part of, at its overall size */
function pieceOf(obj: THREE.Mesh): Piece | null {
  const { furniture, catalogItems } = useModelStore.getState();
  for (let cur: THREE.Object3D | null = obj; cur; cur = cur.parent) {
    if (!cur.name.startsWith('furniture-')) continue;
    const id = cur.name.slice('furniture-'.length);
    const inst = furniture.find((f) => f.instanceId === id);
    const item = inst && catalogItems.find((c) => c.id === inst.catalogId);
    if (!inst || !item) continue;
    const { width, depth, height } = dimensionsOf(item, inst);
    return {
      key: cur,
      toWorld: cur.matrixWorld,
      round:
        ROUND_ITEMS.has(item.generatorKey ?? '') ||
        item.category === 'lighting' ||
        item.category === 'decor',
      box: new THREE.Box3(
        new THREE.Vector3(-width / 2, 0, -depth / 2),
        new THREE.Vector3(width / 2, height, depth / 2)
      ),
    };
  }
  const centre = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
  return FIXED_PIECES.find((p) => p.box.containsPoint(centre)) ?? null;
}

/** True when the matrix only turns by quarter turns, so boxes stay boxes. */
function isAxisAligned(m: THREE.Matrix4): boolean {
  const e = m.elements;
  return [0, 4, 8].every((c) => {
    const col = [Math.abs(e[c]), Math.abs(e[c + 1]), Math.abs(e[c + 2])];
    const largest = Math.max(...col);
    return col.filter((v) => v > largest * 0.001).length === 1;
  });
}

function addBoxEdges(box: THREE.Box3, toWorld: THREE.Matrix4, out: Segment[], overall = false) {
  const corner = (i: number) =>
    new THREE.Vector3(
      i & 1 ? box.max.x : box.min.x,
      i & 2 ? box.max.y : box.min.y,
      i & 4 ? box.max.z : box.min.z
    ).applyMatrix4(toWorld);
  const corners = Array.from({ length: 8 }, (_, i) => corner(i));
  for (let i = 0; i < 8; i++) {
    for (const bit of [1, 2, 4]) {
      if (!(i & bit)) out.push({ a: corners[i], b: corners[i | bit], overall });
    }
  }
}

/** Edges, and quadrant points of round pieces, that belong to one visible mesh. */
function collectGeometry(
  mesh: THREE.Mesh,
  seen: Set<object>,
  segments: Segment[],
  quadrants: THREE.Vector3[]
) {
  const piece = pieceOf(mesh);
  if (piece && !seen.has(piece.key)) {
    seen.add(piece.key);
    const { min, max } = piece.box;
    if (piece.round) {
      for (const y of [0, max.y]) {
        for (const [x, z] of [[min.x, 0], [max.x, 0], [0, min.z], [0, max.z], [0, 0]]) {
          quadrants.push(new THREE.Vector3(x, y, z).applyMatrix4(piece.toWorld));
        }
      }
    } else {
      addBoxEdges(piece.box, piece.toWorld, segments, true);
    }
  }
  if (piece?.round || ROUND_GEOMETRY.test(mesh.geometry.type)) return;

  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox!.clone();
  let toWorld = piece ? piece.toWorld : IDENTITY;
  const toFrame = piece
    ? piece.toWorld.clone().invert().multiply(mesh.matrixWorld)
    : mesh.matrixWorld;
  if (isAxisAligned(toFrame)) box.applyMatrix4(toFrame);
  else if (piece) return;
  else toWorld = mesh.matrixWorld;

  const size = box.getSize(new THREE.Vector3());
  const dims = [size.x, size.y, size.z].sort((a, b) => a - b);
  if (dims[1] < STRIP_M) return; // handles, light strips, shadow gaps
  if (!piece && size.y < 0.03 && size.x * size.z > 2) return; // floor finishes
  if (piece) {
    for (const axis of ['x', 'y', 'z'] as const) {
      for (const end of ['min', 'max'] as const) {
        if (Math.abs(box[end][axis] - piece.box[end][axis]) < FLUSH_M) {
          box[end][axis] = piece.box[end][axis];
        }
      }
    }
  }
  addBoxEdges(box, toWorld, segments);
}

/** Point where two edges meet, or null when they are parallel or pass each other. */
function meetingPoint(s: Segment, t: Segment): THREE.Vector3 | null {
  const u = s.b.clone().sub(s.a);
  const v = t.b.clone().sub(t.a);
  const w = s.a.clone().sub(t.a);
  const a = u.dot(u);
  const b = u.dot(v);
  const c = v.dot(v);
  const den = a * c - b * b;
  if (den < 1e-6 * a * c) return null;
  const p = (b * v.dot(w) - c * u.dot(w)) / den;
  const q = (a * v.dot(w) - b * u.dot(w)) / den;
  if (p < -0.001 || p > 1.001 || q < -0.001 || q > 1.001) return null;
  const onS = s.a.clone().addScaledVector(u, p);
  return onS.distanceTo(t.a.clone().addScaledVector(v, q)) < 0.003 ? onS : null;
}

const toTuple = (p: THREE.Vector3): Vec3Tuple => [p.x, Math.max(0, p.y), p.z];

export function pickPoint(input: PickInput): Pick | null {
  const { camera, dom, start, planar, tolerancePx } = input;
  const rect = dom.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const px = input.clientX - rect.left;
  const py = input.clientY - rect.top;
  const aim = (x: number, y: number) => {
    ndc.set((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  };
  const projected = new THREE.Vector3();
  /** Distance on screen between the pointer and a point; infinite when it is behind the camera */
  const pxFrom = (p: THREE.Vector3) => {
    projected.copy(p).project(camera);
    if (projected.z > 1) return Infinity;
    return Math.hypot(
      ((projected.x + 1) / 2) * rect.width - px,
      ((1 - projected.y) / 2) * rect.height - py
    );
  };

  const meshes = visibleMeshes(input.scene);
  aim(px, py);
  const pointerRay = raycaster.ray.clone();
  const centre = visibleHits(meshes);
  const free =
    centre[0]?.point.clone() ?? pointerRay.intersectPlane(floor, new THREE.Vector3());
  const from = start && new THREE.Vector3(...start);
  const straight = input.ortho && from !== null;

  if (input.osnap) {
    const hits = [...centre];
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      aim(px + Math.cos(angle) * tolerancePx, py + Math.sin(angle) * tolerancePx);
      hits.push(...visibleHits(meshes));
    }
    const segments: Segment[] = [];
    const quadrants: THREE.Vector3[] = [];
    const seen = new Set<object>();
    for (const mesh of new Set(hits.map((h) => h.object as THREE.Mesh))) {
      collectGeometry(mesh, seen, segments, quadrants);
    }

    const candidates: Candidate[] = [];
    const add = (kind: SnapKind, point: THREE.Vector3, overall = false) => {
      const distance = pxFrom(point);
      if (distance <= tolerancePx) {
        candidates.push({ kind, point, score: distance + PENALTY_PX[kind] - (overall ? OVERALL_BONUS_PX : 0) });
      }
    };

    const near: Segment[] = [];
    for (const s of segments) {
      if (s.a.distanceToSquared(s.b) < 1e-6) continue;
      const closest = new THREE.Vector3();
      pointerRay.distanceSqToSegment(s.a, s.b, undefined, closest);
      if (pxFrom(closest) > tolerancePx) continue;
      near.push(s);
      add('endpoint', s.a, s.overall);
      add('endpoint', s.b, s.overall);
      // On plan an upright edge is a corner, wherever along its height the pointer is
      const upright = Math.hypot(s.a.x - s.b.x, s.a.z - s.b.z) < 0.001;
      if (planar && upright) {
        add('endpoint', closest, s.overall);
        continue;
      }
      // The middle of an edge as short as a wall's thickness would only get in the way of its corners
      if (pxFrom(s.a) + pxFrom(s.b) > tolerancePx * 3) add('midpoint', s.a.clone().lerp(s.b, 0.5), s.overall);
      if (!straight) add('nearest', closest, s.overall);
      if (from) {
        const dir = s.b.clone().sub(s.a);
        const to = from.clone().sub(s.a);
        if (planar) {
          dir.y = 0;
          to.y = 0;
        }
        const t = to.dot(dir) / dir.lengthSq();
        if (t > 0 && t < 1) add('perpendicular', s.a.clone().lerp(s.b, t), s.overall);
      }
    }
    for (const q of quadrants) add('quadrant', q);
    for (let i = 0; i < Math.min(near.length, 24); i++) {
      for (let j = i + 1; j < Math.min(near.length, 24); j++) {
        const p = meetingPoint(near[i], near[j]);
        if (p) add('intersection', p);
      }
    }
    // Square onto a wall or cabinet face, for a clear width between two faces
    const face = centre[0];
    if (from && face?.face) {
      const n = face.face.normal.clone().transformDirection(face.object.matrixWorld);
      if (Math.abs(n.y) < 0.01 || !planar) {
        const foot = from.clone().addScaledVector(n, -n.dot(from.clone().sub(face.point)));
        if (planar) foot.y = face.point.y;
        if (foot.distanceTo(from) > 0.005) add('perpendicular', foot);
      }
    }

    candidates.sort((a, b) => a.score - b.score);
    const eye = camera.getWorldPosition(new THREE.Vector3());
    for (const c of candidates.slice(0, MAX_VISIBILITY_CHECKS)) {
      const distance = eye.distanceTo(c.point);
      raycaster.set(eye, c.point.clone().sub(eye).normalize());
      const blocker = raycaster
        .intersectObjects(meshes, false)
        .find((h) => !isGlassy(h.object as THREE.Mesh));
      if (blocker && blocker.distance < distance - Math.max(0.02, distance * 0.004)) continue;
      return { point: toTuple(c.point), snap: c.kind };
    }
  }

  if (!free || !BOUNDS.containsPoint(free)) return null;
  if (input.ortho && from) {
    const axes = planar ? (['x', 'z'] as const) : (['x', 'y', 'z'] as const);
    const delta = free.clone().sub(from);
    const main = axes.reduce((a, b) => (Math.abs(delta[b]) > Math.abs(delta[a]) ? b : a));
    const end = from.clone();
    end[main] = free[main];
    return { point: toTuple(end), snap: null };
  }
  return { point: toTuple(free), snap: null };
}
