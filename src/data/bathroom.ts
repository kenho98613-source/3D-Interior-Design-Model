import { FRAMING_PLAN } from './plan';

/**
 * Bathroom fittings as Ken designed them, in place of the ones on the official plan. The walls, the
 * door opening and window W4 stay as built. All in metres.
 */

/** Finished faces of the tiled walls */
export const BATH = { minX: 2.969, maxX: 4.421, minZ: 0.012, maxZ: 1.988 } as const;

/** The basin unit fills the south wall; the third of it nearest the door is only 100 mm deep */
const vanityLength = BATH.maxX - BATH.minX;
export const VANITY = {
  minX: BATH.minX,
  /** Where the deep part ends and the shallow part begins */
  stepX: BATH.maxX - vanityLength / 3,
  maxX: BATH.maxX,
  backZ: BATH.maxZ,
  depth: 0.4,
  shallowDepth: 0.1,
  /** Rounded front corners, so nobody knocks into them: at the door, and where the deep part ends */
  doorCornerR: 0.08,
  stepCornerR: 0.06,
  /** Underside of the cabinet, clear of the floor */
  bottomY: 0.34,
  slabT: 0.03,
  topY: 0.74,
  /** Off centre, so that whoever stands at the basin is clear of the toilet */
  basinX: 3.65,
} as const;

/** Mirror cabinet over the deep part of the basin unit only; the wall nearest the door stays bare */
export const MIRROR_CABINET = {
  minX: VANITY.minX,
  maxX: VANITY.stepX,
  depth: 0.1,
  /** Clear of the tap */
  bottomY: 1.08,
  topY: 2.1,
} as const;

/** Between the north wall and the glass screen, from the west wall to the east wall */
export const SHOWER = {
  /** Leaves 600 mm clear between the north wall and the glass */
  screenZ: 0.64,
  /** Raised floor, and the water stop along its edge that the glass stands on */
  floorY: 0.1,
  curbTopY: 0.15,
  glassTopY: 2.1,
  /** The fixed panel stands beside the toilet; the sliding one covers the rest, up to the east wall */
  fixedToX: 3.7,
} as const;

/** Close-coupled toilet with its back to the west wall, facing east, between the shower and the basin unit */
export const TOILET = { z: 1.05, depth: 0.6 } as const;

/** Tiles on the east wall stop at the frame of the bathroom door */
const door = FRAMING_PLAN.doors.find((d) => d.id === 'DOOR_BATH')!;
export const BATH_DOOR = {
  minZ: Math.min(door.start[1], door.end[1]) - 0.02,
  maxZ: Math.max(door.start[1], door.end[1]) + 0.02,
  topY: door.height + 0.005,
} as const;
