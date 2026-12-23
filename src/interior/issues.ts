import { doorStyleOf } from '../data/doorStyles';
import { FRAMING_PLAN } from '../data/plan';
import { dimensionsOf, halfExtents } from '../furniture/placement';
import type {
  DoorOpening,
  FurnitureCatalogItem,
  FurnitureInstance,
  InteriorLayout,
  PartitionWall,
} from '../types/model';
import { endGaps } from './edit';
import { doorFrame, overlaps, partitionRect, runRect, solidRuns, spanOf, wallRect, type Rect } from './geometry';
import { planFor } from './livePlan';

/** Problems with where a wall or door stands. They are shown, never fixed behind the user's back. */

export interface Footprint {
  readonly name: string;
  readonly rect: Rect;
  readonly bottom: number;
}

export function footprintsOf(
  furniture: readonly FurnitureInstance[],
  items: readonly FurnitureCatalogItem[]
): Footprint[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  return furniture.flatMap((inst) => {
    const item = byId.get(inst.catalogId);
    if (!item || item.category === 'rug') return [];
    const { width, depth } = dimensionsOf(item, inst);
    const half = halfExtents(width, depth, inst.rotationY);
    const [x, y, z] = inst.position;
    const s = inst.scale ?? 1;
    return [
      {
        name: item.nameZh,
        rect: { minX: x - half.x * s, maxX: x + half.x * s, minZ: z - half.z * s, maxZ: z + half.z * s },
        bottom: y,
      },
    ];
  });
}

const TOLERANCE_M = 0.02;
const mm = (m: number) => Math.round(m * 1000).toLocaleString('en-US');

const boundsOf = (points: readonly (readonly [number, number])[]): Rect => ({
  minX: Math.min(...points.map((p) => p[0])),
  maxX: Math.max(...points.map((p) => p[0])),
  minZ: Math.min(...points.map((p) => p[1])),
  maxZ: Math.max(...points.map((p) => p[1])),
});

/** A box beside a door: `u` along the wall from the middle of the opening, `v` out of side 1 */
function besideDoor(door: DoorOpening, u0: number, u1: number, v0: number, v1: number): Rect {
  const { centre: c, along: a, normal: n } = doorFrame(door);
  return boundsOf(
    [[u0, v0], [u1, v1]].map(([u, v]): [number, number] => [c[0] + a[0] * u + n[0] * v, c[1] + a[1] * u + n[1] * v])
  );
}

const names = (hits: readonly Footprint[]) => [...new Set(hits.map((f) => `「${f.name}」`))].join('、');

/** West/east for walls that run across the plan, north/south for the others */
export const endNames = (axis: 'x' | 'z'): { start: string; end: string } =>
  axis === 'x' ? { start: '左邊', end: '右邊' } : { start: '上邊', end: '下邊' };

export function wallIssues(
  interior: InteriorLayout,
  wall: PartitionWall,
  footprints: readonly Footprint[],
  tvWall: Rect
): string[] {
  const plan = planFor(interior);
  const issues: string[] = [];
  const pieces = solidRuns(wall).map((run) => runRect(wall, run));
  const hits = footprints.filter((f) => pieces.some((p) => overlaps(p, f.rect, TOLERANCE_M)));
  if (hits.length > 0) issues.push(`牆身穿過${names(hits)}，要移開傢俬。`);
  if (pieces.some((p) => overlaps(p, tvWall, TOLERANCE_M))) issues.push('牆身穿過電視牆的訂造櫃。');

  const { axis, from } = spanOf(wall);
  const outer = partitionRect(wall);
  for (const win of FRAMING_PLAN.windows) {
    const vertical = win.start[0] === win.end[0];
    // Only the ends that touch the wall the window is in
    const touches = vertical ? axis === 'x' && from <= win.start[0] + 0.05 : axis === 'z' && from <= win.start[1] + 0.05;
    const [low, high] = vertical ? [win.start[1], win.end[1]] : [win.start[0], win.end[0]];
    const [near, far] = vertical ? [outer.minZ, outer.maxZ] : [outer.minX, outer.maxX];
    if (win.id !== 'W4' && win.id !== 'W5' && touches && Math.min(far, high) - Math.max(near, low) > TOLERANCE_M) {
      issues.push(`牆尾頂住 ${win.id} 窗口，實際上做唔到收口。`);
    }
  }

  for (const door of plan.doors) {
    if (door.wallId === wall.id) continue;
    const way = besideDoor(door, -door.width / 2, door.width / 2, -0.35, 0.35);
    if (pieces.some((p) => overlaps(p, way, 0.06))) issues.push(`牆身擋住${shortDoorName(door)}。`);
  }

  const gaps = endGaps(interior, wall);
  const end = endNames(axis);
  for (const side of ['start', 'end'] as const) {
    if (gaps[side] > 0.004) issues.push(`${end[side]}未貼牆，仲有 ${mm(gaps[side])} mm。`);
  }
  return issues;
}

export function shortDoorName(door: DoorOpening): string {
  switch (door.id) {
    case 'DOOR_MAIN':
      return '單位大門';
    case 'DOOR_KITCHEN':
      return '廚房門';
    case 'DOOR_BATH':
      return '浴室門';
    default:
      return door.label;
  }
}

export function doorIssues(
  interior: InteriorLayout,
  door: DoorOpening,
  footprints: readonly Footprint[],
  tvWall: Rect
): string[] {
  const { leaf } = door;
  const plan = planFor(interior);
  const wall = plan.walls.find((w) => w.id === door.wallId);
  if (!leaf || !wall) return [];
  const { motion } = doorStyleOf(leaf.style);
  const issues: string[] = [];
  const w = door.width;
  const face = wall.thickness / 2;
  const dir = leaf.hinge === 'start' ? -1 : 1;

  if (motion === 'sliding' || motion === 'folding') {
    const need = motion === 'sliding' ? w : w / 2;
    const [a, b] = wall.start[0] === wall.end[0] ? [1, 1] : [0, 0];
    const low = Math.min(wall.start[a], wall.end[a]);
    const high = Math.max(wall.start[b], wall.end[b]);
    const beside =
      leaf.hinge === 'start'
        ? Math.min(door.start[a], door.end[a]) - low
        : high - Math.max(door.start[b], door.end[b]);
    if (beside < need - 0.03) {
      issues.push(`打開時要 ${mm(need)} mm 牆身停門，呢邊只有 ${mm(Math.max(0, beside))} mm。`);
    }
  }
  if (motion === 'none') return issues;

  // Where the leaf travels: the swing of a hinged door, the parking strip of a sliding one
  const [v0, v1] = motion === 'hinged' ? [face, face + w] : [face, face + 0.05];
  const [u0, u1] =
    motion === 'hinged'
      ? [-w / 2, w / 2]
      : [dir * (w / 2), dir * (motion === 'sliding' ? w * 1.5 : w)];
  const travel = besideDoor(door, u0, u1, v0 * leaf.side, v1 * leaf.side);
  const hits = footprints.filter((f) => f.bottom < door.height && overlaps(travel, f.rect, TOLERANCE_M));
  if (hits.length > 0) issues.push(`開門時會撞到${names(hits)}。`);
  const blocks = plan.walls
    .filter((other) => other.id !== wall.id)
    .map((other) => wallRect(other));
  if (motion === 'hinged' && (blocks.some((b) => overlaps(travel, b, 0.05)) || overlaps(travel, tvWall, TOLERANCE_M))) {
    issues.push('開門時會撞到旁邊的牆身，打唔開九十度。');
  }
  return issues;
}
