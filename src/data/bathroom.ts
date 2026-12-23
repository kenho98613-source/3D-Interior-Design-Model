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
} as const;

/** Between the north wall and the glass screen, from the west wall to the east wall */
export const SHOWER = {
  screenZ: 0.72,
  glassH: 2.05,
  /** The sliding panel covers the west part, the fixed one stands beside the toilet */
  fixedFromX: 3.7,
} as const;

/** Close-coupled toilet with its back to the east wall, facing west */
export const TOILET = { z: 0.945, depth: 0.6 } as const;

/** Tiles on the east wall stop at the frame of the bathroom door */
const door = FRAMING_PLAN.doors.find((d) => d.id === 'DOOR_BATH')!;
export const BATH_DOOR = {
  minZ: Math.min(door.start[1], door.end[1]) - 0.02,
  maxZ: Math.max(door.start[1], door.end[1]) + 0.02,
  topY: door.height + 0.005,
} as const;
