import { FRAMING_PLAN, SURVEY } from '../data/plan';
import type { FramingPlanSpec, FurnitureDimensions } from '../types/model';

/** Finds the wall that a wall-hung shelf is fixed to, and what is in its way there. */

interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** One straight side of a wall. `out` is the direction it faces along the other axis. */
interface Face {
  axis: 'x' | 'z';
  at: number;
  out: 1 | -1;
  from: number;
  to: number;
}

export interface WallSpot {
  x: number;
  z: number;
  rotationY: number;
  /** Longest piece that fits between whatever stands on both sides */
  room: number;
}

const EPS = 0.006;
const DOOR_DEPTH_M = 0.2;

/** Sides of a rectangle: facing out of a wall block, or into a room */
function facesOf(r: Rect, out: 1 | -1): Face[] {
  const flip = (-out) as 1 | -1;
  return [
    { axis: 'x', at: r.maxZ, out, from: r.minX, to: r.maxX },
    { axis: 'x', at: r.minZ, out: flip, from: r.minX, to: r.maxX },
    { axis: 'z', at: r.maxX, out, from: r.minZ, to: r.maxZ },
    { axis: 'z', at: r.minX, out: flip, from: r.minZ, to: r.maxZ },
  ];
}

/** Parts of a face that are free, once every blocked range is taken out */
function freeRuns(from: number, to: number, blocked: readonly (readonly [number, number])[]) {
  const runs: [number, number][] = [];
  let start = from;
  for (const [a, b] of [...blocked].sort((p, q) => p[0] - q[0])) {
    if (a > start) runs.push([start, Math.min(a, to)]);
    start = Math.max(start, b);
  }
  if (start < to) runs.push([start, to]);
  return runs;
}

/**
 * The place nearest to (x, z) where the back of the piece is flat on a wall, clear of other walls
 * and, below their tops, of doors. Null when it is too long for every wall.
 */
export function nearestWallSpot(
  x: number,
  z: number,
  bottom: number,
  { width, depth }: FurnitureDimensions,
  plan: FramingPlanSpec
): WallSpot | null {
  const { envelope } = FRAMING_PLAN;
  const kitchen = FRAMING_PLAN.rooms.find((r) => r.id === 'kitchen')!.bounds;
  const inKitchen = x > kitchen.minX && z < kitchen.maxZ;
  const glass = plan.walls.filter((w) => w.category === 'glass_sliding_partition');
  // Structural walls are the edge of the room itself
  const blocks = inKitchen
    ? []
    : plan.staticColliders.filter(
        (c) => c.category === 'vbk_wall' || c.category === 'interior_partition'
      );
  const region: Rect = inKitchen
    ? kitchen
    : { minX: envelope.minX, maxX: envelope.maxX, minZ: envelope.hallMinZ, maxZ: envelope.hallMaxZ };
  const faces = [
    ...facesOf(region, -1),
    ...blocks
      // Nothing can be screwed into a glass partition
      .filter((c) => !glass.some((w) => c.id.startsWith(`col_${w.id}_`)))
      .flatMap((c) => facesOf(c, 1)),
  ];
  const obstacles: Rect[] = [
    ...blocks,
    ...plan.staticColliders.filter(
      (c) => c.category === 'door_swing_clearance' && bottom < FRAMING_PLAN.doors[0].height
    ),
    ...plan.doors
      .filter((d) => bottom < d.height)
      .map((d) => {
        const alongX = d.start[1] === d.end[1];
        const [px, pz] = alongX ? [0, DOOR_DEPTH_M] : [DOOR_DEPTH_M, 0];
        return {
          minX: Math.min(d.start[0], d.end[0]) - px,
          maxX: Math.max(d.start[0], d.end[0]) + px,
          minZ: Math.min(d.start[1], d.end[1]) - pz,
          maxZ: Math.max(d.start[1], d.end[1]) + pz,
        };
      }),
  ];
  const gap = SURVEY.plasterM + 0.002;

  let best: (WallSpot & { distance: number }) | null = null;
  for (const face of faces) {
    const alongX = face.axis === 'x';
    const [lowAcross, highAcross] = alongX ? [region.minZ, region.maxZ] : [region.minX, region.maxX];
    const [lowAlong, highAlong] = alongX ? [region.minX, region.maxX] : [region.minZ, region.maxZ];
    const far = face.at + face.out * (gap + depth);
    if (far < lowAcross || far > highAcross) continue;
    const near = Math.min(face.at, far) + EPS;
    const deep = Math.max(face.at, far) - EPS;
    const blocked = obstacles.flatMap((o): [number, number][] => {
      const [oLow, oHigh] = alongX ? [o.minZ, o.maxZ] : [o.minX, o.maxX];
      if (oHigh <= near || oLow >= deep) return [];
      return [alongX ? [o.minX, o.maxX] : [o.minZ, o.maxZ]];
    });
    const from = Math.max(face.from, lowAlong);
    const to = Math.min(face.to, highAlong);
    for (const [a, b] of freeRuns(from, to, blocked)) {
      const room = b - a - gap * 2;
      if (room < width - 0.0005) continue;
      const wished = alongX ? x : z;
      const along = Math.max(a + gap + width / 2, Math.min(b - gap - width / 2, wished));
      const across = face.at + face.out * (gap + depth / 2);
      const spot = alongX ? { x: along, z: across } : { x: across, z: along };
      const distance = Math.hypot(spot.x - x, spot.z - z);
      if (best && distance >= best.distance) continue;
      const rotationY = alongX ? (face.out === 1 ? 0 : Math.PI) : (face.out * Math.PI) / 2;
      best = { ...spot, rotationY, room, distance };
    }
  }
  return best;
}

/** Windows that a piece on the wall covers, by id */
export function windowsBehind(
  [x, y, z]: readonly [number, number, number],
  { width, depth, height }: FurnitureDimensions
): string[] {
  return FRAMING_PLAN.windows
    .filter((win) => {
      if (y >= win.sillHeight + win.height || y + height <= win.sillHeight) return false;
      const alongX = win.start[1] === win.end[1];
      const [along, across] = alongX ? [x, z] : [z, x];
      const [from, to, at] = alongX
        ? [win.start[0], win.end[0], win.start[1]]
        : [win.start[1], win.end[1], win.start[0]];
      const overlap =
        Math.min(along + width / 2, Math.max(from, to)) - Math.max(along - width / 2, Math.min(from, to));
      return overlap > 0.005 && Math.abs(across - at) < depth / 2 + 0.1;
    })
    .map((win) => win.id);
}
