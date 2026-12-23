import { FRAMING_PLAN } from '../data/plan';
import type { DoorOpening, PartitionKind, PartitionWall, Vec2Tuple } from '../types/model';

/** Plan geometry shared by the wall editor, the 3D scene and the drawings. All in metres. */

export interface Rect {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export type Axis = 'x' | 'z';

export const PARTITION_THICKNESS: Readonly<Record<PartitionKind, number>> = {
  solid: 0.08,
  glass: 0.05,
};

const { envelope } = FRAMING_PLAN;

/** The open floor that partitions can divide */
export const HALL: Rect = {
  minX: envelope.minX,
  maxX: envelope.maxX,
  minZ: envelope.hallMinZ,
  maxZ: envelope.hallMaxZ,
};

function outlineOf(wallIds: readonly string[]): Rect {
  const rects = FRAMING_PLAN.walls.filter((w) => wallIds.includes(w.id)).map((w) => wallRect(w));
  return {
    minX: Math.min(...rects.map((r) => r.minX)),
    maxX: Math.max(...rects.map((r) => r.maxX)),
    minZ: Math.min(...rects.map((r) => r.minZ)),
    maxZ: Math.max(...rects.map((r) => r.maxZ)),
  };
}

/** Footprint of a wall that runs along X or Z */
export function wallRect(w: {
  readonly start: Vec2Tuple;
  readonly end: Vec2Tuple;
  readonly thickness: number;
}): Rect {
  const half = w.thickness / 2;
  const vertical = w.start[0] === w.end[0];
  return {
    minX: Math.min(w.start[0], w.end[0]) - (vertical ? half : 0),
    maxX: Math.max(w.start[0], w.end[0]) + (vertical ? half : 0),
    minZ: Math.min(w.start[1], w.end[1]) - (vertical ? 0 : half),
    maxZ: Math.max(w.start[1], w.end[1]) + (vertical ? 0 : half),
  };
}

/** Precast bathroom and kitchen, which no partition may enter */
export const LOCKED_ZONES: readonly Rect[] = [
  outlineOf(['wall_vbk_bath_west', 'wall_vbk_bath_south', 'wall_vbk_bath_east']),
  outlineOf(['wall_kitchen_west', 'wall_vbk_kitchen_south', 'wall_struct_right_kitchen']),
];

/** Positive when the rectangles overlap by more than `eps` both ways */
export function overlaps(a: Rect, b: Rect, eps = 0.002): boolean {
  return (
    Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > eps &&
    Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > eps
  );
}

export const thicknessOf = (w: PartitionWall) => PARTITION_THICKNESS[w.kind];

export const axisOf = (w: { start: Vec2Tuple; end: Vec2Tuple }): Axis =>
  w.start[1] === w.end[1] ? 'x' : 'z';

/** Coordinates of a partition along its own direction, and the one it stands at */
export function spanOf(w: PartitionWall): { axis: Axis; from: number; to: number; at: number } {
  return axisOf(w) === 'x'
    ? { axis: 'x', from: w.start[0], to: w.end[0], at: w.start[1] }
    : { axis: 'z', from: w.start[1], to: w.end[1], at: w.start[0] };
}

/** The same partition at other coordinates, rounded to 0.1 mm */
export function withSpan(w: PartitionWall, axis: Axis, from: number, to: number, at: number): PartitionWall {
  const [f, t, a] = [from, to, at].map((v) => Math.round(v * 10_000) / 10_000);
  return axis === 'x' ? { ...w, start: [f, a], end: [t, a] } : { ...w, start: [a, f], end: [a, t] };
}

export const partitionRect = (w: PartitionWall): Rect => wallRect({ ...w, thickness: thicknessOf(w) });

/** Range of a rectangle along an axis */
export const rangeOf = (r: Rect, axis: Axis): readonly [number, number] =>
  axis === 'x' ? [r.minX, r.maxX] : [r.minZ, r.maxZ];

export const otherAxis = (axis: Axis): Axis => (axis === 'x' ? 'z' : 'x');

/** Solid parts of a partition, left and right of its door, as ranges from its start */
export function solidRuns(w: PartitionWall): (readonly [number, number])[] {
  const { from, to } = spanOf(w);
  const length = to - from;
  if (!w.door) return [[0, length]];
  const { offset, width } = w.door;
  return ([[0, offset], [offset + width, length]] as const).filter(([a, b]) => b - a > 0.001);
}

/** Footprint of part of a partition */
export function runRect(w: PartitionWall, [a, b]: readonly [number, number]): Rect {
  const { axis, from, at } = spanOf(w);
  return partitionRect(withSpan(w, axis, from + a, from + b, at));
}

type Point = Vec2Tuple;

export interface DoorFrame {
  /** Middle of the opening */
  readonly centre: Point;
  /** Unit vector from the start to the end of the wall */
  readonly along: Point;
  /** Unit vector to side 1 of the wall */
  readonly normal: Point;
}

export function doorFrame(door: Pick<DoorOpening, 'start' | 'end'>): DoorFrame {
  const dx = door.end[0] - door.start[0];
  const dz = door.end[1] - door.start[1];
  const length = Math.hypot(dx, dz) || 1;
  const along: Point = [dx / length, dz / length];
  return {
    centre: [(door.start[0] + door.end[0]) / 2, (door.start[1] + door.end[1]) / 2],
    along,
    // `|| 0` turns -0 into 0
    normal: [-along[1] || 0, along[0]],
  };
}
