import type {
  DoorLeaf,
  InteriorLayout,
  PartitionDoor,
  PartitionKind,
  PartitionWall,
  SelectedPart,
} from '../types/model';
import {
  HALL,
  LOCKED_ZONES,
  axisOf,
  otherAxis,
  overlaps,
  partitionRect,
  rangeOf,
  spanOf,
  thicknessOf,
  withSpan,
  type Axis,
  type Rect,
} from './geometry';
import { partitionDoorId, planFor } from './livePlan';

/**
 * Changes to partitions and doors. Every function returns a new layout, or the same object when
 * nothing changes or the change is not possible. Locked walls are not part of the layout, and
 * partitions are kept out of the precast bathroom and kitchen.
 */

export const MIN_WALL_M = 0.1;
export const MIN_DOOR_M = 0.6;
export const MAX_DOOR_M = 1.6;
export const MAX_PARTITIONS = 20;
/** Wall left beside an opening, for the frame */
export const JAMB_M = 0.03;

const GRID_M = 0.01;
/** Wall faces this close to each other are lined up */
const ALIGN_M = 0.025;
const END_SNAP_M = 0.06;
const TOUCH_M = 0.03;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const toGrid = (v: number) => Math.round(v / GRID_M) * GRID_M;

const replace = (interior: InteriorLayout, next: PartitionWall): InteriorLayout => ({
  ...interior,
  partitions: interior.partitions.map((w) => (w.id === next.id ? next : w)),
});

/** Nearest value to `v` in `options`, if one is within `tolerance` */
function snapTo(v: number, options: readonly number[], tolerance: number): number {
  let best = v;
  let distance = tolerance;
  for (const o of options) {
    if (Math.abs(o - v) < distance) {
      best = o;
      distance = Math.abs(o - v);
    }
  }
  return best;
}

/** Everything that can stop a partition, apart from itself */
const obstacles = (interior: InteriorLayout, id: string): Rect[] => [
  ...LOCKED_ZONES,
  ...interior.partitions.filter((w) => w.id !== id).map(partitionRect),
];

/** Keep the opening inside the wall; the door goes when the wall is too short for one */
export function fitDoor(w: PartitionWall): PartitionWall {
  if (!w.door) return w;
  const { from, to } = spanOf(w);
  const room = to - from - 2 * JAMB_M;
  if (room < MIN_DOOR_M) return { ...w, door: null };
  const width = clamp(w.door.width, MIN_DOOR_M, Math.min(MAX_DOOR_M, room));
  const offset = clamp(w.door.offset, JAMB_M, to - from - JAMB_M - width);
  return { ...w, door: { ...w.door, width, offset } };
}

/** Change the ends of a wall while its door stays at the same place in the flat */
function withEnds(w: PartitionWall, from: number, to: number): PartitionWall {
  const span = spanOf(w);
  const next = withSpan(w, span.axis, from, to, span.at);
  if (!w.door) return next;
  return fitDoor({ ...next, door: { ...w.door, offset: w.door.offset + span.from - from } });
}

/** First thing a wall end meets when it is stretched from `at` in direction `dir` */
function reach(w: PartitionWall, blocks: readonly Rect[], at: number, dir: 1 | -1): number {
  const axis = axisOf(w);
  const [low, high] = rangeOf(partitionRect(w), otherAxis(axis));
  let limit = dir > 0 ? rangeOf(HALL, axis)[1] : rangeOf(HALL, axis)[0];
  for (const b of blocks) {
    const [bLow, bHigh] = rangeOf(b, otherAxis(axis));
    if (Math.min(high, bHigh) - Math.max(low, bLow) < 0.002) continue;
    const [near, far] = rangeOf(b, axis);
    if (dir > 0 && near >= at - TOUCH_M) limit = Math.min(limit, near);
    if (dir < 0 && far <= at + TOUCH_M) limit = Math.max(limit, far);
  }
  return limit;
}

/** Clear distance from each end of a wall to the next wall */
export function endGaps(interior: InteriorLayout, w: PartitionWall): { start: number; end: number } {
  const blocks = obstacles(interior, w.id);
  const { axis, from, to } = spanOf(w);
  const t = thicknessOf(w);
  const [low, high] = rangeOf(partitionRect(w), otherAxis(axis));
  // An end that another wall meets at a corner is closed too
  const cornered = (a: number, b: number) =>
    blocks.some((block) => {
      const [near, far] = rangeOf(block, axis);
      const [bLow, bHigh] = rangeOf(block, otherAxis(axis));
      return (
        Math.min(b, far) - Math.max(a, near) > 0.01 &&
        Math.min(high, bHigh) - Math.max(low, bLow) > -TOUCH_M
      );
    });
  return {
    start: cornered(from, from + t) ? 0 : Math.max(0, from - reach(w, blocks, from, -1)),
    end: cornered(to - t, to) ? 0 : Math.max(0, reach(w, blocks, to, 1) - to),
  };
}

/** Longest corner piece that is offered to close a gap */
const MAX_RETURN_M = 1.5;

/**
 * Close an open end with a short wall at a right angle, back to the nearest wall beside it: what
 * a room needs after its wall moved past the corner that it used to end at. Null if none is near.
 */
export function addReturnWall(
  interior: InteriorLayout,
  id: string,
  end: 'start' | 'end'
): { interior: InteriorLayout; id: string } | null {
  const w = interior.partitions.find((p) => p.id === id);
  if (!w || endGaps(interior, w)[end] === 0 || interior.partitions.length >= MAX_PARTITIONS) return null;
  const { axis, from, to } = spanOf(w);
  const half = thicknessOf(w) / 2;
  const tip = end === 'start' ? from : to;
  const out = end === 'start' ? -half : half;
  const across = otherAxis(axis);
  const [low, high] = rangeOf(partitionRect(w), across);
  const blocks = obstacles(interior, id);
  const newId = freeId(interior);

  const options = [tip - out, tip + out].flatMap((at) => {
    const piece = (a: number, b: number) =>
      withSpan({ ...w, ...newId, door: null }, across, a, b, at);
    const up = reach(piece(low - 0.01, low), blocks, low, -1);
    const down = reach(piece(high, high + 0.01), blocks, high, 1);
    return [piece(up, low), piece(high, down)];
  });
  const best = options
    .filter((p) => {
      const { from: a, to: b } = spanOf(p);
      return b - a >= MIN_WALL_M && b - a <= MAX_RETURN_M && !LOCKED_ZONES.some((z) => overlaps(partitionRect(p), z));
    })
    .sort((a, b) => spanOf(a).to - spanOf(a).from - (spanOf(b).to - spanOf(b).from))[0];
  if (!best) return null;
  // The first wall covers the whole corner
  const corner = spanOf(best).at + out;
  const covered = end === 'start' ? withEnds(w, Math.min(from, corner), to) : withEnds(w, from, Math.max(to, corner));
  const next = replace(interior, covered);
  return { interior: { ...next, partitions: [...next.partitions, best] }, id: best.id };
}

function freeId(interior: InteriorLayout): Pick<PartitionWall, 'id' | 'label'> {
  let number = 1;
  while (interior.partitions.some((w) => w.id === `part_new_${number}`)) number += 1;
  return { id: `part_new_${number}`, label: `新間隔 ${number}` };
}

/** Clear distance from each face of a wall to whatever wall is opposite, measured at its middle */
export function sideClearances(interior: InteriorLayout, w: PartitionWall): { low: number; high: number } {
  const { axis, from, to, at } = spanOf(w);
  const middle = (from + to) / 2;
  const across = otherAxis(axis);
  const half = thicknessOf(w) / 2;
  const [min, max] = rangeOf(HALL, across);
  let low = min;
  let high = max;
  for (const b of obstacles(interior, w.id)) {
    const [bFrom, bTo] = rangeOf(b, axis);
    if (middle < bFrom || middle > bTo) continue;
    const [near, far] = rangeOf(b, across);
    if (far <= at + 0.001) low = Math.max(low, far);
    if (near >= at - 0.001) high = Math.min(high, near);
  }
  return { low: Math.max(0, at - half - low), high: Math.max(0, high - at - half) };
}

/** The wall sideways at `at`, or at the nearest place beside the locked walls. Null if there is none. */
export function standAt(w: PartitionWall, at: number): PartitionWall | null {
  const { axis, from, to } = spanOf(w);
  const across = otherAxis(axis);
  const half = thicknessOf(w) / 2;
  const [min, max] = rangeOf(HALL, across);
  const wallAt = (a: number) => withSpan(w, axis, from, to, a);
  const free = (a: number) =>
    a >= min + half - 1e-6 &&
    a <= max - half + 1e-6 &&
    !LOCKED_ZONES.some((z) => overlaps(partitionRect(wallAt(a)), z));

  const wanted = clamp(at, min + half, max - half);
  if (free(wanted)) return wallAt(wanted);
  const beside = LOCKED_ZONES.flatMap((z) => {
    const [near, far] = rangeOf(z, across);
    return [near - half, far + half];
  }).filter(free);
  if (beside.length === 0) return null;
  return wallAt(beside.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a)));
}

/**
 * Put `next` in place of `w`. Partitions that end against its faces are stretched or shortened so
 * that they still do, but never into the locked walls.
 */
function replaceWithNeighbours(interior: InteriorLayout, w: PartitionWall, next: PartitionWall): InteriorLayout {
  const axis = axisOf(w);
  const across = otherAxis(axis);
  const [wFrom, wTo] = rangeOf(partitionRect(w), axis);
  const [oldNear, oldFar] = rangeOf(partitionRect(w), across);
  const [near, far] = rangeOf(partitionRect(next), across);
  const partitions = interior.partitions.map((p) => {
    if (p.id === w.id) return next;
    const other = spanOf(p);
    if (other.axis === axis || other.at < wFrom - TOUCH_M || other.at > wTo + TOUCH_M) return p;
    if (Math.abs(other.from - oldFar) < TOUCH_M) {
      const from = Math.max(far, Math.min(other.from, reach(p, LOCKED_ZONES, other.from, -1)));
      return other.to - from >= MIN_WALL_M ? withEnds(p, from, other.to) : p;
    }
    if (Math.abs(other.to - oldNear) < TOUCH_M) {
      const to = Math.min(near, Math.max(other.to, reach(p, LOCKED_ZONES, other.to, 1)));
      return to - other.from >= MIN_WALL_M ? withEnds(p, other.from, to) : p;
    }
    return p;
  });
  return { ...interior, partitions };
}

/**
 * Move a wall sideways to the coordinate `to`. Its door goes with it, and partitions that end
 * against it follow. While dragging, pass the layout from before the drag, or walls it merely
 * passes would stick to it.
 */
export function moveWall(interior: InteriorLayout, id: string, to: number, snap = false): InteriorLayout {
  const w = interior.partitions.find((p) => p.id === id);
  if (!w || !Number.isFinite(to)) return interior;
  const { axis, at } = spanOf(w);
  const half = thicknessOf(w) / 2;
  let wanted = to;
  if (snap) {
    const faces = obstacles(interior, id)
      .flatMap((b) => rangeOf(b, otherAxis(axis)))
      .flatMap((f) => [f - half, f + half]);
    wanted = snapTo(toGrid(to), faces, ALIGN_M);
  }
  const next = standAt(w, wanted);
  if (!next || Math.abs(spanOf(next).at - at) < 1e-6) return interior;
  return replaceWithNeighbours(interior, w, next);
}

/** Drag one end of a wall to the coordinate `to`; it stops at the first wall in its way */
export function moveWallEnd(
  interior: InteriorLayout,
  id: string,
  end: 'start' | 'end',
  to: number,
  snap = false
): InteriorLayout {
  const w = interior.partitions.find((p) => p.id === id);
  if (!w || !Number.isFinite(to)) return interior;
  const { axis, from, to: far } = spanOf(w);
  const shortest = Math.max(MIN_WALL_M, w.door ? w.door.width + 2 * JAMB_M : 0);
  const zones = LOCKED_ZONES;
  const faces = obstacles(interior, id)
    .filter((b) => {
      const [low, high] = rangeOf(partitionRect(w), otherAxis(axis));
      const [bLow, bHigh] = rangeOf(b, otherAxis(axis));
      return Math.min(high, bHigh) - Math.max(low, bLow) > -0.002;
    })
    .flatMap((b) => rangeOf(b, axis));
  const [hallMin, hallMax] = rangeOf(HALL, axis);
  const target = snap ? snapTo(toGrid(to), [...faces, hallMin, hallMax], END_SNAP_M) : to;
  const next =
    end === 'start'
      ? withEnds(w, clamp(target, Math.min(from, reach(w, zones, from, -1)), far - shortest), far)
      : withEnds(w, from, clamp(target, from + shortest, Math.max(far, reach(w, zones, far, 1))));
  const { from: f, to: t } = spanOf(next);
  return f === from && t === far ? interior : replace(interior, next);
}

/** Stretch both ends of a wall to the walls they face */
export function closeWallGaps(interior: InteriorLayout, id: string): InteriorLayout {
  const w = interior.partitions.find((p) => p.id === id);
  if (!w) return interior;
  const gaps = endGaps(interior, w);
  if (gaps.start < 0.001 && gaps.end < 0.001) return interior;
  const { from, to } = spanOf(w);
  return replace(interior, withEnds(w, from - gaps.start, to + gaps.end));
}

/** Turn a wall a quarter turn around its middle */
export function turnWall(interior: InteriorLayout, id: string): InteriorLayout {
  const w = interior.partitions.find((p) => p.id === id);
  if (!w) return interior;
  const { axis, from, to, at } = spanOf(w);
  const turned = placeFree(w, otherAxis(axis), at, (from + to) / 2, to - from);
  return turned ? replace(interior, turned) : interior;
}

/** The wall with its middle as near to (`middle`, `at`) as the hall and locked walls allow */
function placeFree(w: PartitionWall, axis: Axis, middle: number, at: number, length: number): PartitionWall | null {
  const [min, max] = rangeOf(HALL, axis);
  const [low, high] = rangeOf(HALL, otherAxis(axis));
  const half = thicknessOf(w) / 2;
  const a = clamp(at, low + half, high - half);
  for (let l = Math.min(length, max - min); l >= MIN_WALL_M; l -= 0.1) {
    const from = clamp(middle - l / 2, min, max - l);
    const next = withSpan(w, axis, from, from + l, a);
    if (!LOCKED_ZONES.some((z) => overlaps(partitionRect(next), z))) return fitDoor(next);
  }
  return null;
}

export function addWall(
  interior: InteriorLayout,
  kind: PartitionKind,
  axis: Axis
): { interior: InteriorLayout; id: string } | null {
  if (interior.partitions.length >= MAX_PARTITIONS) return null;
  const { bounds } = planFor(interior).rooms.find((r) => r.id === 'living')!;
  const x = (bounds.minX + bounds.maxX) / 2;
  const z = (bounds.minZ + bounds.maxZ) / 2;
  const blank: PartitionWall = {
    ...freeId(interior),
    kind,
    start: [0, 0],
    end: [1, 0],
    door: null,
  };
  const wall = placeFree(blank, axis, axis === 'x' ? x : z, axis === 'x' ? z : x, 1.2);
  return wall && { interior: { ...interior, partitions: [...interior.partitions, wall] }, id: wall.id };
}

export const removeWall = (interior: InteriorLayout, id: string): InteriorLayout => ({
  ...interior,
  partitions: interior.partitions.filter((w) => w.id !== id),
});

export function setWallKind(interior: InteriorLayout, id: string, kind: PartitionKind): InteriorLayout {
  const w = interior.partitions.find((p) => p.id === id);
  if (!w || w.kind === kind) return interior;
  // A thicker wall may need to step away from a locked one
  const next = standAt({ ...w, kind }, spanOf(w).at);
  return next ? replaceWithNeighbours(interior, w, next) : interior;
}

export const canHaveDoor = (w: PartitionWall): boolean => {
  const { from, to } = spanOf(w);
  return to - from >= MIN_DOOR_M + 2 * JAMB_M;
};

export function addDoor(interior: InteriorLayout, id: string): InteriorLayout {
  const w = interior.partitions.find((p) => p.id === id);
  if (!w || w.door || !canHaveDoor(w)) return interior;
  const { from, to } = spanOf(w);
  const width = Math.min(0.75, to - from - 2 * JAMB_M);
  const door: PartitionDoor = {
    offset: (to - from - width) / 2,
    width,
    style: w.kind === 'glass' ? 'glass-sliding' : 'cream-hinged',
    hinge: 'start',
    side: 1,
  };
  return replace(interior, fitDoor({ ...w, door }));
}

/** Change a partition's door, or remove it with `null` */
export function setDoor(
  interior: InteriorLayout,
  wallId: string,
  patch: Partial<PartitionDoor> | null
): InteriorLayout {
  const w = interior.partitions.find((p) => p.id === wallId);
  if (!w?.door) return interior;
  if (!patch) return replace(interior, { ...w, door: null });
  return replace(interior, fitDoor({ ...w, door: { ...w.door, ...patch } }));
}

/** Slide a door along its wall; `centre` is measured from the start of the wall */
export function moveDoor(interior: InteriorLayout, wallId: string, centre: number, snap = false): InteriorLayout {
  const door = interior.partitions.find((p) => p.id === wallId)?.door;
  if (!door || !Number.isFinite(centre)) return interior;
  const offset = centre - door.width / 2;
  return setDoor(interior, wallId, { offset: snap ? toGrid(offset) : offset });
}

/** Width a door can grow to while its `fixed` edge stays where it is */
export function maxDoorWidth(w: PartitionWall, fixed: 'start' | 'end'): number {
  if (!w.door) return 0;
  const { from, to } = spanOf(w);
  const { offset, width } = w.door;
  const room = fixed === 'start' ? to - from - JAMB_M - offset : offset + width - JAMB_M;
  return Math.max(MIN_DOOR_M, Math.min(MAX_DOOR_M, room));
}

/** Make a door wider or narrower; its `fixed` edge never moves */
export function setDoorWidth(
  interior: InteriorLayout,
  wallId: string,
  width: number,
  fixed: 'start' | 'end'
): InteriorLayout {
  const w = interior.partitions.find((p) => p.id === wallId);
  if (!w?.door || !Number.isFinite(width)) return interior;
  const next = clamp(width, MIN_DOOR_M, maxDoorWidth(w, fixed));
  if (Math.abs(next - w.door.width) < 1e-6) return interior;
  const offset = fixed === 'start' ? w.door.offset : w.door.offset + w.door.width - next;
  return setDoor(interior, wallId, { width: next, offset });
}

/** Drag one edge of a door by `delta` along its wall; the other edge stays */
export function moveDoorEdge(
  interior: InteriorLayout,
  wallId: string,
  edge: 'start' | 'end',
  delta: number
): InteriorLayout {
  const door = interior.partitions.find((p) => p.id === wallId)?.door;
  if (!door) return interior;
  return edge === 'start'
    ? setDoorWidth(interior, wallId, toGrid(door.width - delta), 'end')
    : setDoorWidth(interior, wallId, toGrid(door.width + delta), 'start');
}

/** Change the leaf of a door whose opening is fixed */
export function setFixedDoorLeaf(
  interior: InteriorLayout,
  doorId: string,
  patch: Partial<DoorLeaf>
): InteriorLayout {
  const leaf = interior.fixedDoors[doorId];
  if (!leaf) return interior;
  return { ...interior, fixedDoors: { ...interior.fixedDoors, [doorId]: { ...leaf, ...patch } } };
}

/** Remove a partition, or the door in one. Doors in locked walls stay. */
export function removePart(interior: InteriorLayout, part: SelectedPart): InteriorLayout {
  const wall = interior.partitions.find((w) =>
    part.type === 'wall' ? w.id === part.id : partitionDoorId(w.id) === part.id
  );
  if (!wall) return interior;
  return part.type === 'wall' ? removeWall(interior, wall.id) : setDoor(interior, wall.id, null);
}
