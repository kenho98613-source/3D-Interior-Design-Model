import { bodyDimensionsOf, sizedItem } from '../furniture/placement';
import type {
  FramingPlanSpec,
  FurnitureCatalogItem,
  FurnitureCategory,
  FurnitureInstance,
  RoomId,
} from '../types/model';

const CATEGORY_LABEL_ZH: Record<FurnitureCategory, string> = {
  sofa: '梳化',
  table: '枱',
  tv: '電視',
  rug: '地毯',
  bed: '睡床',
  wardrobe: '衣櫃／吊櫃',
  desk: '電腦台／書枱',
  vanity: '梳妝台',
  chair: '座椅／梳妝凳',
  dining: '餐枱',
  helper: '工人區',
  cabinet: '玄關櫃／展示櫃',
  lighting: '燈飾',
  decor: '裝飾／綠植',
  coffee_table: '茶几',
  tv_console: '電視櫃',
  desk_chair: '書枱／座椅／床頭几',
  appliance: '雪櫃／電器',
};

const UNPRICED = '未定價';

export interface BomLine {
  /** 1-based number shared by the BOM file and the floor plan markers */
  no: number;
  roomId: RoomId;
  catalogId: string;
  /** Undefined when an imported layout refers to a catalog item that is not loaded */
  item: FurnitureCatalogItem | undefined;
  colorHex: string;
  instances: FurnitureInstance[];
  /** Real size in mm with any table closed, including the instance scale */
  sizeMm: { width: number; depth: number; height: number } | null;
  /** [low, high] unit price in HKD, or null when no price has been set */
  unitPriceHKD: readonly [number, number] | null;
}

/** Groups identical pieces (same room, model, colour and size) into numbered lines, ordered by room. */
export function buildBomLines(
  furniture: readonly FurnitureInstance[],
  catalogItems: readonly FurnitureCatalogItem[],
  plan: FramingPlanSpec
): BomLine[] {
  const catalogById = new Map(catalogItems.map((c) => [c.id, c]));
  const groups = new Map<string, FurnitureInstance[]>();
  /** Catalog item at the real size of a placed piece */
  const sized = (inst: FurnitureInstance) => {
    const item = catalogById.get(inst.catalogId);
    return item && sizedItem(item, inst);
  };
  for (const inst of furniture) {
    const item = sized(inst);
    const dims = item?.dimensions;
    const key = [
      inst.roomId,
      inst.catalogId,
      inst.colorHex.toLowerCase(),
      inst.scale ?? 1,
      ...(dims ? [dims.width, dims.depth, dims.height] : []),
      ...Object.values(item?.optionValues ?? {}),
      ...(item?.mount === 'wall' ? [Math.round(inst.position[1] * 1000)] : []),
    ].join('|');
    const group = groups.get(key);
    if (group) group.push(inst);
    else groups.set(key, [inst]);
  }

  const roomOrder = (id: RoomId) => plan.rooms.findIndex((r) => r.id === id);
  return [...groups.values()]
    .sort((a, b) => roomOrder(a[0].roomId) - roomOrder(b[0].roomId))
    .map((instances, index) => {
      const { roomId, catalogId, colorHex, scale = 1 } = instances[0];
      const item = sized(instances[0]);
      const body = item && bodyDimensionsOf(catalogById.get(catalogId)!, instances[0]);
      const toMm = (m: number) => Math.round(m * scale * 1000);
      return {
        no: index + 1,
        roomId,
        catalogId,
        item,
        colorHex,
        instances,
        sizeMm: body
          ? {
              width: toMm(body.width),
              depth: toMm(body.depth),
              height: toMm(body.height),
            }
          : null,
        // Custom items are registered with [0, 0], which means "no price yet", not free.
        unitPriceHKD: item && item.estimatedPriceHKD[1] > 0 ? item.estimatedPriceHKD : null,
      };
    });
}

/** The height on the wall and the chosen options in words, such as 「層板層數：5 層」 */
function optionNote(item: FurnitureCatalogItem, inst: FurnitureInstance): string {
  const height =
    item.mount === 'wall' ? [`櫃底離地：${Math.round(inst.position[1] * 1000)} mm`] : [];
  const chosen = (item.options ?? []).map((option) => {
      const value = item.optionValues?.[option.id] ?? option.default;
      const words =
        option.kind === 'count' ? `${value} ${option.unitZh}` : option.choices[value].labelZh;
      return `${option.labelZh}：${words}`;
    });
  return [...height, ...chosen].join('；');
}

function csvCell(value: string | number): string {
  if (typeof value === 'number') return String(value);
  // Names are typed by the user: stop Excel from running one as a formula.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV with a UTF-8 byte order mark and CRLF rows, so Excel opens the Chinese text correctly. */
export function buildBomCsv(lines: readonly BomLine[], plan: FramingPlanSpec): string {
  const roomName = (id: RoomId) => plan.rooms.find((r) => r.id === id)?.nameZh ?? id;
  const rows: (string | number)[][] = [
    [
      '項次', '所屬房間', '名稱', '英文名稱', '類別', '顏色',
      '闊 (mm)', '深 (mm)', '高 (mm)', '數量',
      '參考單價下限 (HK$)', '參考單價上限 (HK$)', '小計下限 (HK$)', '小計上限 (HK$)',
      '型號編號', '備註',
    ],
  ];

  let quantity = 0;
  let unpricedQuantity = 0;
  let totalLow = 0;
  let totalHigh = 0;

  for (const line of lines) {
    const qty = line.instances.length;
    const price = line.unitPriceHKD;
    quantity += qty;
    if (price) {
      totalLow += price[0] * qty;
      totalHigh += price[1] * qty;
    } else {
      unpricedQuantity += qty;
    }
    const swatch = line.item?.swatches.find(
      (s) => s.hex.toLowerCase() === line.colorHex.toLowerCase()
    );
    rows.push([
      line.no,
      roomName(line.roomId),
      line.item?.nameZh ?? '（未能識別的傢俬）',
      line.item?.nameEn ?? '',
      line.item ? CATEGORY_LABEL_ZH[line.item.category] : '',
      swatch ? `${swatch.nameZh} ${line.colorHex}` : line.colorHex,
      line.sizeMm?.width ?? '',
      line.sizeMm?.depth ?? '',
      line.sizeMm?.height ?? '',
      qty,
      price ? price[0] : UNPRICED,
      price ? price[1] : UNPRICED,
      price ? price[0] * qty : UNPRICED,
      price ? price[1] * qty : UNPRICED,
      line.catalogId,
      line.item ? optionNote(line.item, line.instances[0]) : '佈局檔案引用的型號不在目前 Catalog 內，畫面亦不會顯示',
    ]);
  }

  rows.push([
    '合計', '', '', '', '', '', '', '', '', quantity, '', '', totalLow, totalHigh, '',
    unpricedQuantity > 0 ? `未計入 ${unpricedQuantity} 件未定價傢俬` : '',
  ]);
  rows.push([]);
  rows.push(['備註：價錢為 Catalog 參考價範圍，並非正式報價。']);
  rows.push(['備註：本清單只包括可移動擺放的傢俬，不包括廚櫃、嵌入式廚房電器、潔具及間隔牆／趟門工程。']);

  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
