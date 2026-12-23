import type { FurnitureCatalogItem, FurnitureCategory, FurnitureInstance } from '../types/model';
import { dimensionsOf } from './placement';

/**
 * Cabinets click onto each other's sides while they are dragged. The position grid is 50 mm, so
 * without this a run of cabinets such as the TV wall could never be closed up again.
 */

const REACH_M = 0.04;
const CABINETS: ReadonlySet<FurnitureCategory> = new Set([
  'cabinet',
  'tv_console',
  'tv',
  'wardrobe',
  'desk',
  'dining',
]);

interface Box {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
}

/** Footprint of a cabinet that stands square to the walls, or null for anything else. */
function squareBox(inst: FurnitureInstance, item: FurnitureCatalogItem | undefined): Box | null {
  if (!item || !CABINETS.has(item.category)) return null;
  const quarter = inst.rotationY / (Math.PI / 2);
  if (Math.abs(quarter - Math.round(quarter)) > 0.01) return null;
  const { width, depth } = dimensionsOf(item, inst);
  const scale = (inst.scale ?? 1) / 2;
  const turned = Math.round(quarter) % 2 !== 0;
  return {
    x: inst.position[0],
    z: inst.position[2],
    halfX: (turned ? depth : width) * scale,
    halfZ: (turned ? width : depth) * scale,
  };
}

/** Closest centre that lines up one of our two edges with one of the other's, within reach. */
function alignAxis(centre: number, half: number, others: readonly [centre: number, half: number][]) {
  let best: number | null = null;
  for (const [c, h] of others) {
    for (const candidate of [c - h - half, c + h + half, c - h + half, c + h - half]) {
      const off = Math.abs(candidate - centre);
      if (off <= REACH_M && (best === null || off < Math.abs(best - centre))) best = candidate;
    }
  }
  return best;
}

/** The wished centre, moved so that the piece lines up with cabinets next to, above or below it. */
export function alignToCabinets(
  inst: FurnitureInstance,
  item: FurnitureCatalogItem,
  wished: { x: number; z: number },
  furniture: readonly FurnitureInstance[],
  catalog: readonly FurnitureCatalogItem[]
): { x: number | null; z: number | null } {
  const box = squareBox({ ...inst, position: [wished.x, 0, wished.z] }, item);
  if (!box) return { x: null, z: null };
  const near = furniture
    .filter((f) => f.instanceId !== inst.instanceId)
    .map((f) => squareBox(f, catalog.find((c) => c.id === f.catalogId)))
    .filter(
      (b): b is Box =>
        b !== null &&
        Math.abs(b.x - box.x) <= b.halfX + box.halfX + REACH_M &&
        Math.abs(b.z - box.z) <= b.halfZ + box.halfZ + REACH_M
    );
  return {
    x: alignAxis(box.x, box.halfX, near.map((b) => [b.x, b.halfX])),
    z: alignAxis(box.z, box.halfZ, near.map((b) => [b.z, b.halfZ])),
  };
}
