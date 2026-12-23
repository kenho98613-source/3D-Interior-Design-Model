import type { FurnitureInstance } from '../types/model';
import { FRAMING_PLAN } from './plan';
import { FLOATING_TV_BASE_Y } from '../furniture/placement';

const CEILING = FRAMING_PLAN.netCeilingHeightM;
const FACING_NORTH = Math.PI;
const FACING_EAST = Math.PI / 2;
const FACING_WEST = -Math.PI / 2;

/** The layout a new visitor sees, and what "reset" goes back to. */
export const INITIAL_FURNITURE: FurnitureInstance[] = [
  // Living Room (X: 2.10..5.065, Z: 2.085..4.525)
  {
    instanceId: 'inst-sofa-main',
    catalogId: 'sofa-cream-l-left',
    roomId: 'living',
    position: [3.45, 0, 3.7],
    rotationY: FACING_NORTH,
    colorHex: '#EAE2D8',
  },
  {
    instanceId: 'inst-rug-living',
    catalogId: 'rug-woven-oatmeal',
    roomId: 'living',
    position: [3.55, 0, 3.28],
    rotationY: 0,
    colorHex: '#E5DDD1',
  },
  {
    instanceId: 'inst-coffee-table',
    catalogId: 'table-pedestal-greige',
    roomId: 'living',
    position: [3.55, 0, 3.16],
    rotationY: 0,
    colorHex: '#C6B9A2',
  },
  {
    instanceId: 'inst-tv-console',
    catalogId: 'tv-floating-rounded',
    roomId: 'living',
    position: [3.685, FLOATING_TV_BASE_Y, 2.255],
    rotationY: 0,
    colorHex: '#F4EFE8',
  },
  {
    instanceId: 'inst-floor-lamp',
    catalogId: 'lamp-arc-cream',
    roomId: 'living',
    position: [2.335, 0, 4.28],
    rotationY: 0,
    colorHex: '#F6EFE4',
  },
  {
    instanceId: 'inst-olive-plant',
    catalogId: 'plant-olive-pot',
    roomId: 'living',
    position: [4.46, 0, 4.28],
    rotationY: 0,
    colorHex: '#7C8E6B',
  },

  // Master Bedroom (X: 0..2.875, Z: 0..2.005): tatami platform against the single bedroom wall,
  // desk against the bathroom wall, low vanity between them
  {
    instanceId: 'inst-master-tatami',
    catalogId: 'tatami-platform-bed',
    roomId: 'master',
    position: [0.945, 0, 0.99],
    rotationY: FACING_EAST,
    colorHex: '#DFC39D',
  },
  {
    instanceId: 'inst-master-steps',
    catalogId: 'tatami-drawer-steps',
    roomId: 'master',
    position: [2.092, 0, 1.68],
    rotationY: FACING_EAST,
    colorHex: '#DFC39D',
  },
  {
    instanceId: 'inst-master-ceiling-wardrobe',
    catalogId: 'ceiling-wardrobe-3door',
    roomId: 'master',
    position: [0.85, CEILING - 1.4, 0.27],
    rotationY: 0,
    colorHex: '#F4EFE8',
  },
  {
    instanceId: 'inst-master-vanity-divider',
    catalogId: 'vanity-divider-cabinet',
    roomId: 'master',
    position: [2.0, 0, 0.32],
    rotationY: FACING_EAST,
    colorHex: '#F4EFE8',
  },
  {
    instanceId: 'inst-master-desk',
    catalogId: 'desk-pc-workstation',
    roomId: 'master',
    position: [2.633, 0, 0.72],
    rotationY: FACING_WEST,
    colorHex: '#DFC39D',
    size: { depth: 0.45 },
  },
  {
    instanceId: 'inst-master-desk-cabinet',
    catalogId: 'ceiling-cabinet-desk',
    roomId: 'master',
    position: [2.683, CEILING - 1.0, 0.72],
    rotationY: FACING_WEST,
    colorHex: '#F4EFE8',
  },
  {
    instanceId: 'inst-master-chair',
    catalogId: 'chair-ergo-cream',
    roomId: 'master',
    position: [2.16, 0, 0.92],
    rotationY: FACING_EAST,
    colorHex: '#EAE5DE',
  },

  // Single Bedroom (X: 0..2.10, Z: 2.085..4.525)
  {
    instanceId: 'inst-single-bed',
    catalogId: 'bed-single-storage',
    roomId: 'single',
    position: [1.02, 0, 3.98],
    rotationY: FACING_EAST,
    colorHex: '#ECE5DA',
  },
  {
    instanceId: 'inst-single-ceiling-wardrobe',
    catalogId: 'ceiling-wardrobe-reeded',
    roomId: 'single',
    position: [1.44, CEILING - 1.4, 4.28],
    rotationY: FACING_NORTH,
    colorHex: '#F4EFE8',
    size: { depth: 0.45 },
  },
  {
    instanceId: 'inst-single-desk',
    catalogId: 'desk-pc-workstation',
    roomId: 'single',
    position: [0.65, 0, 2.385],
    rotationY: 0,
    colorHex: '#DFC39D',
  },
  {
    instanceId: 'inst-single-chair',
    catalogId: 'chair-ergo-cream',
    roomId: 'single',
    position: [0.65, 0, 2.88],
    rotationY: FACING_NORTH,
    colorHex: '#EAE5DE',
  },
  {
    instanceId: 'inst-single-nightstand',
    catalogId: 'nightstand-rounded-oak',
    roomId: 'single',
    position: [1.74, 0, 3.26],
    rotationY: FACING_WEST,
    colorHex: '#F3EDE4',
  },

  // Entry and helper's corner (X: 5.065..6.165, Z: 2.38..4.525): shoe cabinet under the bed's north
  // end facing the door, wardrobe under the bed facing the living room
  {
    instanceId: 'inst-helper-loft',
    catalogId: 'helper-loft-bed-unit',
    roomId: 'helper',
    position: [5.622, 0, 3.525],
    rotationY: FACING_NORTH,
    colorHex: '#F4EFE8',
  },
  {
    instanceId: 'inst-entry-shoe-niche',
    catalogId: 'entry-shoe-niche-cabinet',
    roomId: 'helper',
    position: [5.622, 0, 2.565],
    rotationY: FACING_NORTH,
    colorHex: '#F4EFE8',
  },
  {
    instanceId: 'inst-helper-wardrobe',
    catalogId: 'under-loft-wardrobe-3door',
    roomId: 'helper',
    position: [5.45, 0, 3.37],
    rotationY: FACING_WEST,
    colorHex: '#F4EFE8',
  },

  // Kitchen (X: 4.49..6.165, Z: -1.375..0.69)
  {
    instanceId: 'inst-kitchen-fridge',
    catalogId: 'fridge-slim-2door',
    roomId: 'kitchen',
    position: [5.865, 0, -1.08],
    rotationY: FACING_WEST,
    colorHex: '#F4EFE8',
  },
];
