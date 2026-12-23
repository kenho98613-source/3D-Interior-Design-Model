import { FRAMING_PLAN, SURVEY } from '../data/plan';
import { nearestWallSpot } from './wallMount';
import type {
  FurnitureCatalogItem,
  FurnitureDimensions,
  FramingPlanSpec,
  FurnitureInstance,
  ItemOption,
  SizeLimits,
} from '../types/model';

/**
 * The one place that decides how big a piece is and where it may stand: user-changed sizes,
 * pieces that follow the ceiling, and collisions with the locked Framing Plan.
 */

type Axis = keyof FurnitureDimensions;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const WARDROBE_LIMITS: SizeLimits = { width: [0.4, 3], depth: [0.3, 0.8] };

/** Y of the floating TV console that sits inside the built-in TV wall */
export const FLOATING_TV_BASE_Y = 0.28;

/** Which sizes the user may change, or null when the piece has a fixed size. */
export function sizeLimitsOf(item: FurnitureCatalogItem): SizeLimits | null {
  if (item.sourceType === 'glb') return null;
  if (item.sizeLimits) return item.sizeLimits;
  if (item.category !== 'wardrobe') return null;
  return item.mount ? WARDROBE_LIMITS : { ...WARDROBE_LIMITS, height: [0.3, 2.5] };
}

/** Whether the piece hangs with free floor under it */
export const isHung = (item: Pick<FurnitureCatalogItem, 'mount'>): boolean =>
  item.mount === 'ceiling' || item.mount === 'wall';

/** Highest the underside of a wall-hung piece can be */
export function maxElevation(item: FurnitureCatalogItem, inst: Pose): number {
  const { width, depth, height } = dimensionsOf(item, inst);
  const [x, , z] = inst.position;
  return Math.max(0, ceilingHeightOver(x, z, width, depth, inst.rotationY) - height);
}

/** Half extents of the axis-aligned box around a rotated footprint. */
export function halfExtents(width: number, depth: number, rotationY: number) {
  const absCos = Math.abs(Math.cos(rotationY));
  const absSin = Math.abs(Math.sin(rotationY));
  return {
    x: (absCos * width + absSin * depth) * 0.5,
    z: (absSin * width + absCos * depth) * 0.5,
  };
}

/** Clear height above a footprint: the ceiling, or the underside of a drop beam that crosses it. */
export function ceilingHeightOver(
  x: number,
  z: number,
  width: number,
  depth: number,
  rotationY: number
): number {
  const { netCeilingHeightM } = FRAMING_PLAN;
  if (SURVEY.beamDropM <= 0) return netCeilingHeightM;
  const half = halfExtents(width, depth, rotationY);
  const underBeam = SURVEY.beams.some(
    (b) => b.minX < x + half.x && b.maxX > x - half.x && b.minZ < z + half.z && b.maxZ > z - half.z
  );
  return underBeam ? netCeilingHeightM - SURVEY.beamDropM : netCeilingHeightM;
}

type Pose = Pick<FurnitureInstance, 'position' | 'rotationY' | 'size' | 'options'>;

/** Lowest and highest value an option can have */
export const optionRange = (option: ItemOption): readonly [number, number] =>
  option.kind === 'count' ? [option.min, option.max] : [0, option.choices.length - 1];

/** The value of an option on a placed piece. */
export function optionValueOf(option: ItemOption, inst: Pick<FurnitureInstance, 'options'>): number {
  const custom = inst.options?.[option.id];
  return custom === undefined ? option.default : clamp(Math.round(custom), ...optionRange(option));
}

/** How far an opened table stands out in front of its cabinet. */
export function reachOf(item: FurnitureCatalogItem, inst: Pick<FurnitureInstance, 'options'>): number {
  return (item.options ?? []).reduce(
    (sum, option) =>
      option.kind === 'choice' ? sum + (option.choices[optionValueOf(option, inst)].reach ?? 0) : sum,
    0
  );
}

/** Real size of a placed piece on the floor, with its table opened out, before `scale`. */
export function dimensionsOf(item: FurnitureCatalogItem, inst: Pose): FurnitureDimensions {
  const body = bodyDimensionsOf(item, inst);
  const reach = reachOf(item, inst);
  return reach > 0 ? { ...body, depth: body.depth + reach } : body;
}

/** Real size of the piece itself: what a joiner builds, and what the size sliders change. */
export function bodyDimensionsOf(item: FurnitureCatalogItem, inst: Pose): FurnitureDimensions {
  const limits = sizeLimitsOf(item);
  const pick = (axis: Axis) => {
    const range = limits?.[axis];
    const custom = inst.size?.[axis];
    return range && custom !== undefined ? clamp(custom, range[0], range[1]) : item.dimensions[axis];
  };
  const width = pick('width');
  const depth = pick('depth');
  const height =
    item.mount === 'floor-to-ceiling'
      ? ceilingOverBody(item, inst, width, depth)
      : pick('height');
  return { width, depth, height };
}

/** Clear height over the cabinet alone: a table that opens under a beam does not lower it. */
function ceilingOverBody(item: FurnitureCatalogItem, inst: Pose, width: number, depth: number) {
  const back = reachOf(item, inst) / 2;
  return ceilingHeightOver(
    inst.position[0] - Math.sin(inst.rotationY) * back,
    inst.position[2] - Math.cos(inst.rotationY) * back,
    width,
    depth,
    inst.rotationY
  );
}

/** Room above a wall-hung piece in steps of 50 mm, so that its model is not rebuilt all the time */
export function headroomOf(item: FurnitureCatalogItem, inst: Pose): number | undefined {
  if (item.mount !== 'wall') return undefined;
  const room = maxElevation(item, inst) - inst.position[1];
  return clamp(Math.floor(room / 0.05 + 0.001) * 0.05, 0, 0.3);
}

/** The catalog item with its dimensions and options replaced by those of this piece. */
export function sizedItem(item: FurnitureCatalogItem, inst: Pose): FurnitureCatalogItem {
  const dimensions = dimensionsOf(item, inst);
  const same = (['width', 'depth', 'height'] as const).every(
    (axis) => dimensions[axis] === item.dimensions[axis]
  );
  if (!item.options && !item.mount) return same ? item : { ...item, dimensions };
  return {
    ...item,
    dimensions,
    reach: reachOf(item, inst),
    headroom: headroomOf(item, inst),
    optionValues: Object.fromEntries((item.options ?? []).map((o) => [o.id, optionValueOf(o, inst)])),
  };
}

interface Region {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const isInKitchen = (x: number, z: number) => {
  const { bounds } = FRAMING_PLAN.rooms.find((r) => r.id === 'kitchen')!;
  return x > bounds.minX && z < bounds.maxZ;
};

/** Nearest centre that keeps the footprint inside `r`; centred when it is too big to fit. */
function clampInside(x: number, z: number, half: { x: number; z: number }, r: Region, pad: number) {
  const axis = (v: number, h: number, min: number, max: number) =>
    max - min < 2 * (h + pad) ? (min + max) / 2 : clamp(v, min + pad + h, max - pad - h);
  return {
    x: axis(x, half.x, r.minX, r.maxX),
    z: axis(z, half.z, r.minZ, r.maxZ),
  };
}

/**
 * Clamp a furniture item's (x, z) position against the immutable Framing Plan
 * outer envelope, Concrete VBK wet zones, main entrance door clearance, and
 * structural walls so furniture can glide smoothly along walls without penetrating them.
 * A piece whose centre is dragged into the kitchen is kept inside the kitchen instead.
 */
export function clampFurniturePosition(
  targetX: number,
  targetZ: number,
  width: number,
  depth: number,
  rotationY: number,
  colliders: FramingPlanSpec['staticColliders'],
  isRug = false
): { x: number; z: number; blockedBy: string | null } {
  const half = halfExtents(width, depth, rotationY);
  const pad = Math.max(0.02, SURVEY.plasterM + 0.005);
  const { envelope } = FRAMING_PLAN;

  if (isInKitchen(targetX, targetZ)) {
    const { bounds } = FRAMING_PLAN.rooms.find((r) => r.id === 'kitchen')!;
    const inside = clampInside(targetX, targetZ, half, bounds, 0.015);
    const moved = inside.x !== targetX || inside.z !== targetZ;
    return { ...inside, blockedBy: moved ? '廚房牆身（不可改動）' : null };
  }

  const hall: Region = {
    minX: envelope.minX,
    maxX: envelope.maxX,
    minZ: envelope.hallMinZ,
    maxZ: envelope.hallMaxZ,
  };
  let { x, z } = clampInside(targetX, targetZ, half, hall, pad);
  let blockedBy: string | null = null;

  if (x !== targetX || z !== targetZ) {
    blockedBy = 'Framing Plan 外牆／主力結構牆（不可改動）';
  }

  for (let pass = 0; pass < 2; pass++) {
    for (const col of colliders) {
      if (isRug && col.category === 'door_swing_clearance') continue;
      if (col.category === 'structural_wall') continue; // Already handled by outer envelope clamp

      const overlapX = Math.min(x + half.x, col.maxX) - Math.max(x - half.x, col.minX);
      const overlapZ = Math.min(z + half.z, col.maxZ) - Math.max(z - half.z, col.minZ);

      if (overlapX > 0.001 && overlapZ > 0.001) {
        if (overlapX < overlapZ) {
          const centerColX = (col.minX + col.maxX) * 0.5;
          x += x < centerColX ? -(overlapX + 0.002) : overlapX + 0.002;
        } else {
          const centerColZ = (col.minZ + col.maxZ) * 0.5;
          z += z < centerColZ ? -(overlapZ + 0.002) : overlapZ + 0.002;
        }
        if (col.locked) {
          blockedBy = col.label ?? 'Framing Plan 結構鎖定區';
        }
      }
    }
    // Re-clamp outer envelope after push-out
    ({ x, z } = clampInside(x, z, half, hall, pad));
  }

  return { x, z, blockedBy };
}

/**
 * Apply a wished position to a piece: `plan` holds the walls as they stand now. Keep it out of the walls, and put it at the right height
 * (against the ceiling for hanging cabinets, inside the TV wall for the floating console).
 * A wall-hung piece goes flat against the nearest wall and turns to face away from it.
 */
export function settle(
  inst: FurnitureInstance,
  item: FurnitureCatalogItem,
  plan: FramingPlanSpec,
  x = inst.position[0],
  z = inst.position[2]
): { inst: FurnitureInstance; blockedBy: string | null } {
  const { width, depth, height } = dimensionsOf(item, inst);
  if (item.mount === 'wall') {
    const spot = nearestWallSpot(x, z, inst.position[1], { width, depth, height }, plan);
    if (spot) {
      const hung: FurnitureInstance = {
        ...inst,
        rotationY: spot.rotationY,
        position: [spot.x, inst.position[1], spot.z],
      };
      const y = clamp(inst.position[1], 0, maxElevation(item, hung));
      return { inst: { ...hung, position: [spot.x, y, spot.z] }, blockedBy: null };
    }
  }
  const clamped = clampFurniturePosition(
    x,
    z,
    width,
    depth,
    inst.rotationY,
    plan.staticColliders,
    item.category === 'rug'
  );
  const y =
    item.mount === 'ceiling'
      ? ceilingHeightOver(clamped.x, clamped.z, width, depth, inst.rotationY) - height
      : item.mount === 'floor-to-ceiling'
        ? 0
        : inst.position[1];
  return {
    inst: { ...inst, position: [clamped.x, y, clamped.z] },
    blockedBy: clamped.blockedBy,
  };
}

/**
 * Change one or more sizes. The back stays where it is, so a cabinet against a wall grows into
 * the room instead of through the wall.
 */
export function resized(
  inst: FurnitureInstance,
  item: FurnitureCatalogItem,
  plan: FramingPlanSpec,
  patch: Partial<FurnitureDimensions>
): FurnitureInstance {
  const limits = sizeLimitsOf(item);
  if (!limits) return inst;
  const size: { -readonly [axis in Axis]?: number } = { ...inst.size };
  for (const axis of ['width', 'depth', 'height'] as const) {
    const range = limits[axis];
    const value = patch[axis];
    if (range && value !== undefined && Number.isFinite(value)) {
      size[axis] = clamp(value, range[0], range[1]);
    }
  }
  if (item.mount === 'wall' && size.width !== undefined) {
    // Stop at the end of this wall instead of jumping to a longer one
    const [x, y, z] = inst.position;
    const room = nearestWallSpot(x, z, y, dimensionsOf(item, inst), plan)?.room;
    if (room !== undefined) size.width = Math.min(size.width, Math.floor(room * 1000) / 1000);
  }
  return grown(inst, { ...inst, size }, item, plan);
}

/** `next` is `inst` with another depth: put it where its back stays in the same place. */
function grown(
  inst: FurnitureInstance,
  next: FurnitureInstance,
  item: FurnitureCatalogItem,
  plan: FramingPlanSpec
): FurnitureInstance {
  const grow = (dimensionsOf(item, next).depth - dimensionsOf(item, inst).depth) / 2;
  return settle(
    next,
    item,
    plan,
    inst.position[0] + Math.sin(inst.rotationY) * grow,
    inst.position[2] + Math.cos(inst.rotationY) * grow
  ).inst;
}

/**
 * Change an option. A table that opens may push its cabinet back to stay clear of the wall in
 * front; null means there is not enough room for it even then.
 */
export function withOption(
  inst: FurnitureInstance,
  item: FurnitureCatalogItem,
  plan: FramingPlanSpec,
  optionId: string,
  value: number
): FurnitureInstance | null {
  const option = item.options?.find((o) => o.id === optionId);
  if (!option || !Number.isFinite(value)) return inst;
  const options = { ...inst.options, [optionId]: clamp(Math.round(value), ...optionRange(option)) };
  const next = grown(inst, { ...inst, options }, item, plan);
  if (reachOf(item, next) <= reachOf(item, inst)) return next;
  // A place that is really clear does not move again
  const again = settle(next, item, plan).inst.position;
  const clear =
    Math.abs(again[0] - next.position[0]) < 0.005 && Math.abs(again[2] - next.position[2]) < 0.005;
  return clear ? next : null;
}
