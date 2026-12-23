import { FRAMING_PLAN } from './plan';
import type { FurnitureInstance } from '../types/model';

/** Bathroom south wall between the master bedroom door and the entry, 1,660 mm wide */
const WALL = { minX: 2.855, maxX: 4.515 };
const CENTRE_X = (WALL.minX + WALL.maxX) / 2;
const GLASS_W = 0.35;
/** Where the wall collision puts the back of a piece that is pushed against this wall */
const BACK_Z = 2.092;
const OVERHEAD_H = 0.58;

const piece = (
  id: string,
  catalogId: string,
  x: number,
  y: number,
  depth: number,
  colorHex: string
): FurnitureInstance => ({
  instanceId: `inst-tv-${id}`,
  catalogId,
  roomId: 'living',
  position: [x, y, BACK_Z + depth / 2],
  rotationY: 0,
  colorHex,
});

/**
 * The cabinets around the TV console. They were fixed joinery up to layout version 3, so
 * `parseLayout` adds them to older layouts.
 */
export const TV_WALL_FURNITURE: readonly FurnitureInstance[] = [
  piece('overhead', 'tv-overhead-cabinet', CENTRE_X, FRAMING_PLAN.netCeilingHeightM - OVERHEAD_H, 0.32, '#F4EFE8'),
  piece('glass-left', 'tv-glass-display-left', WALL.minX + GLASS_W / 2, 0, 0.32, '#F4EFE8'),
  piece('glass-right', 'tv-glass-display-right', WALL.maxX - GLASS_W / 2, 0, 0.32, '#F4EFE8'),
  piece('slat-panel', 'tv-slat-panel', CENTRE_X, 0, 0.022, '#DFC39D'),
];
