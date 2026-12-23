import type { DoorStyleId } from '../types/model';

export type DoorMotion = 'sliding' | 'folding' | 'hinged' | 'none';
export type DoorFinish = 'cream' | 'wood' | 'glass';

export interface DoorStyle {
  readonly id: DoorStyleId;
  readonly nameZh: string;
  readonly noteZh: string;
  readonly motion: DoorMotion;
  readonly finish: DoorFinish;
}

/** Doors that any opening can be switched to with one click */
export const DOOR_STYLES: readonly DoorStyle[] = [
  { id: 'cream-sliding', nameZh: '奶油吊趟門', noteZh: '唔佔開門位', motion: 'sliding', finish: 'cream' },
  { id: 'wood-sliding', nameZh: '橡木趟門', noteZh: '唔佔開門位', motion: 'sliding', finish: 'wood' },
  { id: 'glass-sliding', nameZh: '長虹玻璃趟門', noteZh: '透光', motion: 'sliding', finish: 'glass' },
  { id: 'glass-folding', nameZh: '玻璃折疊門', noteZh: '透光、收埋較窄', motion: 'folding', finish: 'glass' },
  { id: 'cream-hinged', nameZh: '奶油掩門', noteZh: '隔音較好', motion: 'hinged', finish: 'cream' },
  { id: 'wood-hinged', nameZh: '橡木掩門', noteZh: '隔音較好', motion: 'hinged', finish: 'wood' },
  { id: 'none', nameZh: '只留門洞', noteZh: '無門', motion: 'none', finish: 'cream' },
];

const BY_ID = new Map(DOOR_STYLES.map((s) => [s.id, s]));

export const doorStyleOf = (id: DoorStyleId): DoorStyle => BY_ID.get(id) ?? DOOR_STYLES[0];
