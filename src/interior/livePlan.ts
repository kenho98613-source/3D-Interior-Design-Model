import { FRAMING_PLAN } from '../data/plan';
import type {
  CollisionBox,
  DoorOpening,
  FramingPlanSpec,
  InteriorLayout,
  PartitionWall,
  RoomId,
  RoomZone,
  WallSegment,
} from '../types/model';
import {
  HALL,
  LOCKED_ZONES,
  partitionRect,
  runRect,
  solidRuns,
  spanOf,
  thicknessOf,
  type Rect,
} from './geometry';

/** A closed space that the user made and that is none of the named rooms */
export interface ExtraZone {
  readonly id: string;
  readonly nameZh: string;
  readonly bounds: Rect;
  readonly areaSqm: number;
  readonly areaSqft: number;
}

/**
 * The locked Framing Plan together with the partitions and doors as they stand now. Rooms are
 * worked out from the walls: `bounds` is the largest clear rectangle, `areaSqm` the clear area.
 */
export interface LivePlan extends FramingPlanSpec {
  readonly extraZones: readonly ExtraZone[];
  roomAt(x: number, z: number): RoomId;
}

const SQFT_PER_SQM = 10.7639;
const CEILING = FRAMING_PLAN.netCeilingHeightM;
/** Gaps narrower than this between a wall end and the next wall do not join two rooms */
const SEAL_M = 0.05;
const MIN_COLLIDER_M = 0.05;
const MIN_ZONE_SQM = 0.3;
const HELPER = FRAMING_PLAN.rooms.find((r) => r.id === 'helper')!.bounds;

export const partitionDoorId = (wallId: string) => `DOOR_${wallId}`;

function partitionDoor(w: PartitionWall): DoorOpening | null {
  if (!w.door) return null;
  const { axis, from, at } = spanOf(w);
  const { offset, width, style, hinge, side } = w.door;
  const point = (v: number): readonly [number, number] => (axis === 'x' ? [v, at] : [at, v]);
  return {
    id: partitionDoorId(w.id),
    label: `${w.label}的門`,
    wallId: w.id,
    start: [...point(from + offset)],
    end: [...point(from + offset + width)],
    width,
    height: w.kind === 'glass' ? CEILING - 0.05 : 2.15,
    kind: 'interior_door',
    leaf: { style, hinge, side },
    locked: false,
    passableInFP: true,
  };
}

const partitionSegment = (w: PartitionWall): WallSegment => ({
  id: w.id,
  label: w.label,
  start: w.start,
  end: w.end,
  thickness: thicknessOf(w),
  height: CEILING,
  category: w.kind === 'glass' ? 'glass_sliding_partition' : 'interior_partition',
  locked: false,
});

function partitionColliders(w: PartitionWall): CollisionBox[] {
  return solidRuns(w)
    .filter(([a, b]) => b - a >= MIN_COLLIDER_M)
    .map((run, i) => ({
      ...runRect(w, run),
      id: `col_${w.id}_${i}`,
      label: w.label,
      locked: false,
      category: 'interior_partition',
    }));
}

const inside = (r: Rect, x: number, z: number) =>
  x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;

/** The hall cut along every wall edge, with each cell numbered by the closed space it is in */
class RegionMap {
  readonly xs: number[];
  readonly zs: number[];
  /** Region number per cell, row by row; -1 is wall */
  readonly cells: number[];
  readonly count: number;

  constructor(partitions: readonly PartitionWall[]) {
    const solid = [...LOCKED_ZONES, ...partitions.map(partitionRect)];
    // Flood with the wall ends stretched a little, so that a hairline gap does not join two rooms
    const sealed = [
      ...solid,
      ...partitions.map((w) => {
        const r = partitionRect(w);
        return spanOf(w).axis === 'x'
          ? { ...r, minX: r.minX - SEAL_M, maxX: r.maxX + SEAL_M }
          : { ...r, minZ: r.minZ - SEAL_M, maxZ: r.maxZ + SEAL_M };
      }),
    ];
    const cuts = (values: number[], min: number, max: number) =>
      [...new Set([min, max, ...values.filter((v) => v > min && v < max)].map((v) => Math.round(v * 1e4) / 1e4))].sort(
        (a, b) => a - b
      );
    this.xs = cuts([...sealed, HELPER].flatMap((b) => [b.minX, b.maxX]), HALL.minX, HALL.maxX);
    this.zs = cuts([...sealed, HELPER].flatMap((b) => [b.minZ, b.maxZ]), HALL.minZ, HALL.maxZ);

    const cols = this.xs.length - 1;
    const rows = this.zs.length - 1;
    const OPEN = -2;
    this.cells = Array.from({ length: cols * rows }, (_, i) => {
      const [x, z] = this.middle(i % cols, Math.floor(i / cols));
      return sealed.some((b) => inside(b, x, z)) ? -1 : OPEN;
    });
    let count = 0;
    for (let i = 0; i < this.cells.length; i++) {
      if (this.cells[i] !== OPEN) continue;
      const queue = [i];
      this.cells[i] = count;
      for (let c = queue.pop(); c !== undefined; c = queue.pop()) {
        const col = c % cols;
        const next = [col > 0 ? c - 1 : -1, col < cols - 1 ? c + 1 : -1, c - cols, c + cols];
        for (const n of next) {
          if (n < 0 || n >= this.cells.length || this.cells[n] !== OPEN) continue;
          this.cells[n] = count;
          queue.push(n);
        }
      }
      count += 1;
    }
    this.count = count;

    // The stretched bits are floor, not wall: give each to the room beside it
    const bits = this.cells.flatMap((region, i) => {
      const [x, z] = this.middle(i % cols, Math.floor(i / cols));
      return region < 0 && !solid.some((b) => inside(b, x, z)) ? [i] : [];
    });
    for (let pass = 0; pass < 3; pass++) {
      for (const i of bits) {
        if (this.cells[i] >= 0) continue;
        const col = i % cols;
        const beside = [col > 0 ? i - 1 : -1, col < cols - 1 ? i + 1 : -1, i - cols, i + cols];
        this.cells[i] = this.cells[beside.find((n) => (this.cells[n] ?? -1) >= 0) ?? -1] ?? -1;
      }
    }
  }

  private middle(col: number, row: number): [number, number] {
    return [(this.xs[col] + this.xs[col + 1]) / 2, (this.zs[row] + this.zs[row + 1]) / 2];
  }

  regionAt(x: number, z: number): number {
    if (!inside(HALL, x, z)) return -1;
    const find = (cuts: number[], v: number) =>
      Math.max(0, Math.min(cuts.length - 2, cuts.findIndex((c) => c > v) - 1));
    const col = x >= HALL.maxX ? this.xs.length - 2 : find(this.xs, x);
    const row = z >= HALL.maxZ ? this.zs.length - 2 : find(this.zs, z);
    return this.cells[row * (this.xs.length - 1) + col];
  }

  /** Clear area of a region and the largest rectangle in it, leaving out `except` */
  measure(region: number, except: Rect | null): { area: number; largest: Rect | null } {
    const cols = this.xs.length - 1;
    const rows = this.zs.length - 1;
    const has = (col: number, row: number) =>
      this.cells[row * cols + col] === region && !(except && inside(except, ...this.middle(col, row)));
    let area = 0;
    let best = 0;
    let largest: Rect | null = null;
    for (let c0 = 0; c0 < cols; c0++) {
      const open = Array.from({ length: rows }, () => true);
      for (let c1 = c0; c1 < cols; c1++) {
        let top = 0;
        for (let row = 0; row < rows; row++) {
          open[row] = open[row] && has(c1, row);
          if (!open[row]) {
            top = row + 1;
            continue;
          }
          if (c0 === c1) area += (this.xs[c0 + 1] - this.xs[c0]) * (this.zs[row + 1] - this.zs[row]);
          const rect = { minX: this.xs[c0], maxX: this.xs[c1 + 1], minZ: this.zs[top], maxZ: this.zs[row + 1] };
          const size = (rect.maxX - rect.minX) * (rect.maxZ - rect.minZ);
          if (size > best) {
            best = size;
            largest = rect;
          }
        }
      }
    }
    return { area, largest };
  }
}

/** The region most of the points are in */
function mostCommonRegion(map: RegionMap, points: readonly (readonly [number, number])[]): number {
  const votes = new Map<number, number>();
  for (const [x, z] of points) {
    const region = map.regionAt(x, z);
    if (region >= 0) votes.set(region, (votes.get(region) ?? 0) + 1);
  }
  return [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1;
}

/** Just inside a window of the left wall: a bedroom is the space its window belongs to */
function besideWindow(id: string): [number, number][] {
  const win = FRAMING_PLAN.windows.find((w) => w.id === id)!;
  return Array.from({ length: 9 }, (_, i) => [0.1, win.start[1] + ((i + 0.5) / 9) * win.width]);
}

const ROOM_POINTS: readonly (readonly [RoomId, readonly (readonly [number, number])[]])[] = [
  // In front of the fixed TV wall
  ['living', [[3.3, 2.7], [3.685, 2.7], [4.1, 2.7]]],
  ['master', besideWindow('W1')],
  ['single', besideWindow('W2')],
  ['helper', [[(HELPER.minX + HELPER.maxX) / 2, (HELPER.minZ + HELPER.maxZ) / 2]]],
];

const sqft = (sqm: number) => Math.round(sqm * SQFT_PER_SQM * 10) / 10;

/** Move the camera spots of a room along with it */
function roomWithBounds(room: RoomZone, bounds: Rect, area: number): RoomZone {
  const old = room.bounds;
  const dx = (bounds.minX + bounds.maxX - old.minX - old.maxX) / 2;
  const dz = (bounds.minZ + bounds.maxZ - old.minZ - old.maxZ) / 2;
  const [sx, sy, sz] = room.fpSpawn.position;
  const { position: p, target: t } = room.orbitFocus;
  const clear = 0.3;
  const spawnFits = inside(
    { minX: bounds.minX + clear, maxX: bounds.maxX - clear, minZ: bounds.minZ + clear, maxZ: bounds.maxZ - clear },
    sx,
    sz
  );
  return {
    ...room,
    bounds,
    areaSqm: Math.round(area * 100) / 100,
    areaSqft: sqft(area),
    fpSpawn: spawnFits
      ? room.fpSpawn
      : { ...room.fpSpawn, position: [(bounds.minX + bounds.maxX) / 2, sy, (bounds.minZ + bounds.maxZ) / 2] },
    orbitFocus: { position: [p[0] + dx, p[1], p[2] + dz], target: [t[0] + dx, t[1], t[2] + dz] },
  };
}

function build(interior: InteriorLayout): LivePlan {
  const { partitions, fixedDoors } = interior;
  const map = new RegionMap(partitions);

  const hostOf = new Map<number, RoomId>();
  const regionOf = new Map<RoomId, number>();
  for (const [id, points] of ROOM_POINTS) {
    const region = mostCommonRegion(map, points);
    regionOf.set(id, region);
    if (region >= 0 && !hostOf.has(region)) hostOf.set(region, id);
  }
  // The helper's corner is an open part of the living room until somebody walls it in
  const helperOpen = hostOf.get(regionOf.get('helper')!) !== 'helper';

  const rooms = FRAMING_PLAN.rooms.map((room): RoomZone => {
    const region = regionOf.get(room.id);
    if (region === undefined) return room;
    if (room.id === 'helper' && helperOpen) return room;
    const host = hostOf.get(region);
    if (region < 0 || !host) return { ...room, mergedWith: 'living' };
    if (host !== room.id) return { ...room, mergedWith: host };
    const helperInside = helperOpen && region === regionOf.get('helper');
    const { area, largest } = map.measure(region, helperInside ? HELPER : null);
    if (!largest) return room;
    const named = room.id === 'helper' ? { ...room, nameZh: '工人姐姐房', nameEn: "Helper's Room" } : room;
    return roomWithBounds(named, largest, area);
  });

  const extraZones: ExtraZone[] = [];
  for (let region = 0; region < map.count; region++) {
    if (hostOf.has(region)) continue;
    const { area, largest } = map.measure(region, null);
    if (!largest || area < MIN_ZONE_SQM) continue;
    const number = extraZones.length + 1;
    extraZones.push({
      id: `extra-${number}`,
      nameZh: `新房間 ${number}`,
      bounds: largest,
      areaSqm: Math.round(area * 100) / 100,
      areaSqft: sqft(area),
    });
  }

  const wet = FRAMING_PLAN.rooms.filter((r) => r.id === 'kitchen' || r.id === 'bath');
  const colliders = partitions.flatMap(partitionColliders);
  return {
    ...FRAMING_PLAN,
    walls: [...FRAMING_PLAN.walls, ...partitions.map(partitionSegment)],
    doors: [
      ...FRAMING_PLAN.doors.map((d) => (d.leaf ? { ...d, leaf: fixedDoors[d.id] ?? d.leaf } : d)),
      ...partitions.map(partitionDoor).filter((d): d is DoorOpening => d !== null),
    ],
    rooms,
    extraZones,
    staticColliders: [...FRAMING_PLAN.staticColliders, ...colliders],
    fpWalkColliders: [...FRAMING_PLAN.fpWalkColliders, ...colliders],
    roomAt: (x, z) => {
      const wetRoom = wet.find((r) => inside(r.bounds, x, z));
      if (wetRoom) return wetRoom.id;
      if (helperOpen && inside(HELPER, x, z)) return 'helper';
      return hostOf.get(map.regionAt(x, z)) ?? 'living';
    },
  };
}

const cache = new WeakMap<InteriorLayout, LivePlan>();

/** The whole plan for a set of partitions. Worked out once per set. */
export function planFor(interior: InteriorLayout): LivePlan {
  let plan = cache.get(interior);
  if (!plan) {
    plan = build(interior);
    cache.set(interior, plan);
  }
  return plan;
}
