import type { FurnitureCatalogItem, FurnitureInstance } from '../types/model';
import { dimensionsOf, halfExtents } from './placement';

/** Between the hob run and the sink run */
const CORNER = { minX: 5.58, maxX: 6.165, minZ: -1.375, maxZ: -0.79 } as const;
/** Smaller overlaps are a piece standing beside the corner */
const MIN_OVERLAP_M = 0.1;

/** True while a fridge stands in the north-east corner of the kitchen, where the cabinets would be */
export function fridgeInKitchenCorner(
  furniture: readonly FurnitureInstance[],
  items: readonly FurnitureCatalogItem[]
): boolean {
  return furniture.some((inst) => {
    const [x, , z] = inst.position;
    if (z > 0 || x < 4) return false;
    const item = items.find((i) => i.id === inst.catalogId);
    if (item?.category !== 'appliance') return false;
    const { width, depth } = dimensionsOf(item, inst);
    const half = halfExtents(width, depth, inst.rotationY);
    const s = inst.scale ?? 1;
    const overlapX = Math.min(x + half.x * s, CORNER.maxX) - Math.max(x - half.x * s, CORNER.minX);
    const overlapZ = Math.min(z + half.z * s, CORNER.maxZ) - Math.max(z - half.z * s, CORNER.minZ);
    return overlapX > MIN_OVERLAP_M && overlapZ > MIN_OVERLAP_M;
  });
}
