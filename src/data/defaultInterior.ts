import type { InteriorLayout } from '../types/model';
import { FRAMING_PLAN } from './plan';

/** Partitions and doors a new visitor sees, and what "reset walls" goes back to. */
export const INITIAL_INTERIOR: InteriorLayout = {
  partitions: [
    {
      id: 'part_master_south',
      label: '主人房間隔牆',
      kind: 'solid',
      start: [0, 2.045],
      end: [2.875, 2.045],
      door: { offset: 2.08, width: 0.76, style: 'cream-sliding', hinge: 'start', side: -1 },
    },
    {
      id: 'part_single_east_glass',
      label: '單人房玻璃間隔',
      kind: 'glass',
      start: [2.1, 2.085],
      end: [2.1, 4.525],
      door: { offset: 0.115, width: 0.9, style: 'glass-folding', hinge: 'end', side: 1 },
    },
  ],
  fixedDoors: Object.fromEntries(
    FRAMING_PLAN.doors.flatMap((d) => (d.leaf ? [[d.id, d.leaf]] : []))
  ),
};
