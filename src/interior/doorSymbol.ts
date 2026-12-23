import { doorStyleOf } from '../data/doorStyles';
import type { DoorOpening, Vec2Tuple } from '../types/model';
import { doorFrame } from './geometry';

export interface DoorSymbol {
  /** Outlines of the leaves where they stand when open, in plan coordinates */
  readonly leaves: readonly (readonly Vec2Tuple[])[];
  /** Path of the free edge of a hinged leaf, from open to closed; empty for other doors */
  readonly arc: readonly Vec2Tuple[];
  /** Rail of a sliding or folding door; empty for other doors */
  readonly track: readonly Vec2Tuple[];
}

const LEAF_M = 0.04;
/** Middle of a sliding leaf to the face of the wall */
export const RAIL_GAP_M = 0.022;
const EMPTY: DoorSymbol = { leaves: [], arc: [], track: [] };

/**
 * Plan symbol of a door, the same for the 2D view, the mini-map and the exported drawing.
 * `thickness` is that of the wall. The main door has no leaf settings and is drawn separately.
 */
export function doorSymbol(door: DoorOpening, thickness: number): DoorSymbol {
  if (!door.leaf) return EMPTY;
  const { hinge, side, style } = door.leaf;
  const { motion } = doorStyleOf(style);
  const { centre, along, normal } = doorFrame(door);
  const w = door.width;
  const dir = hinge === 'start' ? -1 : 1;

  /** `u` runs along the wall towards the hinge, `v` away from the wall on the leaf's side */
  const at = (u: number, v: number): Vec2Tuple => [
    centre[0] + along[0] * u * dir + normal[0] * v * side,
    centre[1] + along[1] * u * dir + normal[1] * v * side,
  ];
  const box = (u0: number, u1: number, v0: number, v1: number) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];

  const face = thickness / 2;
  const rail = face + RAIL_GAP_M;
  switch (motion) {
    case 'hinged': {
      const arc = Array.from({ length: 17 }, (_, i) => {
        const a = (i / 16) * (Math.PI / 2);
        return at(w / 2 - Math.sin(a) * w, face + Math.cos(a) * w);
      });
      return { leaves: [box(w / 2 - LEAF_M, w / 2, face, face + w)], arc, track: [] };
    }
    case 'sliding':
      return {
        leaves: [box(w / 2 - 0.02, w * 1.5, rail - LEAF_M / 2, rail + LEAF_M / 2)],
        arc: [],
        track: [at(-w / 2, rail), at(w * 1.5, rail)],
      };
    case 'folding':
      return {
        leaves: [box(w / 2, w, rail - LEAF_M / 2, rail + LEAF_M / 2)],
        arc: [],
        track: [at(-w / 2, 0), at(w / 2, 0)],
      };
    case 'none':
      return EMPTY;
  }
}
