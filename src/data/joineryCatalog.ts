import type {
  FurnitureCatalogItem,
  FurnitureDimensions,
  ItemOption,
  SizeLimits,
} from '../types/model';

/**
 * Cabinets with a table that folds or slides away, shelf cabinets with a chosen number of shelves,
 * and desks with cabinets above. Not quoted yet: a price of [0, 0] shows as not set.
 */

const CREAM = { id: 'cream', nameZh: '奶油白', hex: '#F4EFE8', roughness: 0.38 };
const GREIGE = { id: 'greige', nameZh: '淺暖灰白', hex: '#E3DCD2', roughness: 0.4 };
const OAK = { id: 'oak', nameZh: '淺橡木', hex: '#DFC39D', roughness: 0.54 };
const SAGE = { id: 'sage', nameZh: '奶綠', hex: '#CBD3BF', roughness: 0.38 };
const WALNUT = { id: 'walnut', nameZh: '暖胡桃', hex: '#A98360', roughness: 0.55 };

const PAINTS = [CREAM, GREIGE, OAK, SAGE];
const WOODS = [OAK, WALNUT, CREAM, GREIGE, SAGE];

/** The catalog has one filter for each of these tags. */
export const TABLE_CABINET_TAG = '飯桌櫃';
export const SHELF_CABINET_TAG = '層板櫃';
export const DESK_UNIT_TAG = '書台櫃';

/** Heights that both the 3D models and the shelf spacing shown to the user depend on, in metres */
export const JOINERY = {
  board: 0.018,
  /** Underside of the lowest compartment of a shelf cabinet */
  shelfPlinth: 0.07,
  /** Top of the doors below the open shelves */
  shelfDoors: 0.78,
  desk: 0.75,
  /** Lowest shelf above a desk, high enough for a monitor */
  deskClear: 0.5,
  /** Cabinet against the ceiling above a desk */
  deskTopCabinet: 0.5,
} as const;

/** Clear height of each compartment when `n` shelves split `space` evenly */
export const compartmentHeight = (space: number, n: number) =>
  (space - n * JOINERY.board) / (n + 1);

/** `space`: height inside the frame that the shelves split up */
const shelves = (
  min: number,
  max: number,
  initial: number,
  space: (body: FurnitureDimensions) => number
): ItemOption => ({
  kind: 'count',
  id: 'shelves',
  labelZh: '層板層數',
  unitZh: '層',
  min,
  max,
  default: initial,
  noteZh: (body, n) => {
    const clear = Math.round(compartmentHeight(space(body), n) * 1000);
    const use = clear < 180 ? '，偏窄，只適合細件物品' : clear >= 320 ? '，放得落 A4 文件夾' : '';
    return `分成 ${n + 1} 格，每格淨高約 ${clear} mm${use}`;
  },
});

const table = (choices: { labelZh: string; reach?: number }[]): ItemOption => ({
  kind: 'choice',
  id: 'table',
  labelZh: '枱面',
  default: 0,
  choices,
});

type Draft = Pick<
  FurnitureCatalogItem,
  | 'id'
  | 'nameZh'
  | 'nameEn'
  | 'category'
  | 'roomHint'
  | 'dimensions'
  | 'mount'
  | 'sizeLimits'
  | 'options'
  | 'swatches'
  | 'generatorKey'
  | 'descriptionZh'
  | 'tags'
>;

const define = (draft: Draft): FurnitureCatalogItem => ({
  ...draft,
  pluginId: 'plugin-joinery',
  defaultColor: draft.swatches[0].hex,
  estimatedPriceHKD: [0, 0],
  sourceType: 'procedural',
});

const PULL_TABLE = table([
  { labelZh: '收起' },
  { labelZh: '2 人', reach: 0.6 },
  { labelZh: '4 人', reach: 1.2 },
]);
const DOUBLE_LEAF = table([
  { labelZh: '收起' },
  { labelZh: '2 人', reach: 0.6 },
  { labelZh: '4 人', reach: 1.2 },
]);

const SHELF_LIMITS: SizeLimits = { width: [0.4, 2.4], depth: [0.2, 0.5] };

export const JOINERY_CATALOG_ITEMS: FurnitureCatalogItem[] = [
  // --- CABINETS WITH A TABLE ---
  define({
    id: 'table-cabinet-fold-tall',
    nameZh: '到頂翻板飯桌櫃',
    nameEn: 'Full-Height Cabinet with Fold-Down Table',
    category: 'dining',
    roomHint: 'living',
    dimensions: { width: 0.9, depth: 0.36, height: 2.52 },
    mount: 'floor-to-ceiling',
    sizeLimits: { width: [0.7, 1.2], depth: [0.3, 0.5] },
    options: [table([{ labelZh: '收起' }, { labelZh: '打開 4 人', reach: 1.2 }])],
    swatches: PAINTS,
    generatorKey: 'table_fold_tall',
    descriptionZh: '收起時枱板貼平櫃身，完全唔佔地方；放低就係 1,200 mm 長飯桌，枱腳隨枱板翻出。枱板後面有餐具層架連 3000K 燈，上下都係儲物櫃。',
    tags: [TABLE_CABINET_TAG, '到天花', '翻板', '餐邊櫃', '3000K燈光'],
  }),
  define({
    id: 'table-cabinet-pull-tall',
    nameZh: '到頂餐邊櫃連伸縮拉出飯桌',
    nameEn: 'Full-Height Sideboard with Pull-Out Table',
    category: 'dining',
    roomHint: 'living',
    dimensions: { width: 1.4, depth: 0.45, height: 2.52 },
    mount: 'floor-to-ceiling',
    sizeLimits: { width: [1.2, 2.2], depth: [0.45, 0.6] },
    options: [PULL_TABLE],
    swatches: PAINTS,
    generatorKey: 'table_pull_tall',
    descriptionZh: '飯桌由櫃身拉出，可停在 2 人或 4 人長度，枱尾落地板連滾輪承重。枱面上有開放位放咖啡機及水壺，旁邊係櫃桶，上面儲物櫃到天花。',
    tags: [TABLE_CABINET_TAG, '到天花', '伸縮', '餐邊櫃', '3000K燈光'],
  }),
  define({
    id: 'table-cabinet-slim-tall',
    nameZh: '到頂薄身櫃連雙摺飯桌',
    nameEn: 'Slim Full-Height Cabinet with Double Drop-Leaf Table',
    category: 'dining',
    roomHint: 'living',
    dimensions: { width: 0.8, depth: 0.28, height: 2.52 },
    mount: 'floor-to-ceiling',
    sizeLimits: { width: [0.7, 1.2], depth: [0.25, 0.4] },
    options: [DOUBLE_LEAF],
    swatches: PAINTS,
    generatorKey: 'table_slim_tall',
    descriptionZh: '深度只需 280 mm。兩塊枱板摺埋垂直掛在櫃前，揭一塊坐 2 人，兩塊全開坐 4 人。上層有擺設格及到頂儲物櫃；收起時枱板會遮住下層櫃門。',
    tags: [TABLE_CABINET_TAG, '到天花', '雙摺', '薄身', '省位'],
  }),
  define({
    id: 'table-cabinet-pull-low',
    nameZh: '半身餐邊櫃連伸縮拉出飯桌',
    nameEn: 'Low Sideboard with Pull-Out Table',
    category: 'dining',
    roomHint: 'living',
    dimensions: { width: 1.4, depth: 0.45, height: 0.95 },
    sizeLimits: { width: [1.2, 2.2], depth: [0.45, 0.6], height: [0.92, 1.1] },
    options: [PULL_TABLE],
    swatches: PAINTS,
    generatorKey: 'table_pull_low',
    descriptionZh: '貼地半身櫃，不擋光。飯桌由櫃身拉出，可停在 2 人或 4 人長度；櫃面照樣可以放電器及擺設，另有櫃桶及有門收納。',
    tags: [TABLE_CABINET_TAG, '半身', '伸縮', '餐邊櫃'],
  }),
  define({
    id: 'table-cabinet-slim-low',
    nameZh: '半身薄身櫃連雙摺飯桌',
    nameEn: 'Slim Low Cabinet with Double Drop-Leaf Table',
    category: 'dining',
    roomHint: 'living',
    dimensions: { width: 0.8, depth: 0.28, height: 0.95 },
    sizeLimits: { width: [0.7, 1.2], depth: [0.25, 0.4], height: [0.92, 1.1] },
    options: [DOUBLE_LEAF],
    swatches: PAINTS,
    generatorKey: 'table_slim_low',
    descriptionZh: '最慳位的貼地半身款，深度 280 mm。枱板摺埋掛在櫃前，揭一塊坐 2 人，兩塊全開坐 4 人，櫃面有一排櫃桶放餐具。',
    tags: [TABLE_CABINET_TAG, '半身', '雙摺', '薄身', '省位'],
  }),
  define({
    id: 'table-cabinet-butterfly',
    nameZh: '半身蝴蝶摺枱儲物車（連滾輪）',
    nameEn: 'Rolling Butterfly Table with Storage',
    category: 'dining',
    roomHint: 'living',
    dimensions: { width: 0.85, depth: 0.32, height: 0.75 },
    sizeLimits: { width: [0.7, 1.2], depth: [0.28, 0.42] },
    options: [
      table([
        { labelZh: '收起' },
        { labelZh: '單邊', reach: 0.6 },
        { labelZh: '雙邊', reach: 1.2 },
      ]),
    ],
    swatches: WOODS,
    generatorKey: 'table_butterfly',
    descriptionZh: '有滾輪可以推走。單邊揭起坐 2 至 3 人，兩邊揭起坐 4 至 6 人；雙邊打開時儲物車企中間，兩邊都坐到人。櫃桶在車身兩端，打開枱面都用到。',
    tags: [TABLE_CABINET_TAG, '半身', '蝴蝶枱', '可移動', '櫃桶'],
  }),

  // --- SHELF CABINETS ---
  define({
    id: 'shelf-cabinet-tall',
    nameZh: '到頂開放式層板櫃',
    nameEn: 'Full-Height Open Shelving',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 0.9, depth: 0.32, height: 2.52 },
    mount: 'floor-to-ceiling',
    sizeLimits: SHELF_LIMITS,
    options: [shelves(2, 10, 6, (b) => b.height - JOINERY.shelfPlinth - JOINERY.board * 2)],
    swatches: WOODS,
    generatorKey: 'shelf_open',
    descriptionZh: '由地到天花的書架及擺設架。每跨闊過 800 mm 會自動加中間企板，防止層板下墜。',
    tags: [SHELF_CABINET_TAG, '到天花', '開放', '書櫃'],
  }),
  define({
    id: 'shelf-cabinet-low',
    nameZh: '半身開放式層板櫃',
    nameEn: 'Low Open Shelving',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.2, depth: 0.32, height: 0.95 },
    sizeLimits: { ...SHELF_LIMITS, height: [0.6, 1.5] },
    options: [shelves(1, 5, 2, (b) => b.height - JOINERY.shelfPlinth - JOINERY.board * 2)],
    swatches: WOODS,
    generatorKey: 'shelf_open',
    descriptionZh: '貼地半身層板櫃，櫃面可放擺設，亦適合放窗下或作矮身間隔。',
    tags: [SHELF_CABINET_TAG, '半身', '開放', '書櫃'],
  }),
  define({
    id: 'shelf-cabinet-doors',
    nameZh: '下門上層板櫃',
    nameEn: 'Shelving over Closed Cabinet',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.0, depth: 0.36, height: 2.1 },
    sizeLimits: { width: [0.6, 2.4], depth: [0.28, 0.5], height: [1.5, 2.5] },
    options: [shelves(1, 7, 3, (b) => b.height - JOINERY.shelfDoors - JOINERY.board * 2)],
    swatches: PAINTS,
    generatorKey: 'shelf_doors',
    descriptionZh: '下面有門櫃收起雜物，上面橡木層板連 3000K 燈放書及擺設。層數指上半部的開放層板。',
    tags: [SHELF_CABINET_TAG, '有門', '擺設', '3000K燈光'],
  }),
  define({
    id: 'shelf-cabinet-glass',
    nameZh: '玻璃門層板櫃',
    nameEn: 'Glass Door Shelf Cabinet',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 0.8, depth: 0.36, height: 1.9 },
    sizeLimits: { width: [0.4, 1.8], depth: [0.28, 0.5], height: [0.9, 2.5] },
    options: [shelves(1, 8, 4, (b) => b.height - JOINERY.shelfPlinth - JOINERY.board * 2)],
    swatches: PAINTS,
    generatorKey: 'shelf_glass',
    descriptionZh: '清玻璃門防塵，內籠橡木層板連兩側 3000K 燈帶，適合放杯碟、模型或公仔。',
    tags: [SHELF_CABINET_TAG, '玻璃門', '防塵', '3000K燈光'],
  }),
  define({
    id: 'shelf-cabinet-metal',
    nameZh: '鐵木通透層架',
    nameEn: 'Steel and Wood Open Rack',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.0, depth: 0.34, height: 1.8 },
    sizeLimits: { width: [0.5, 2.0], depth: [0.25, 0.5], height: [0.8, 2.4] },
    options: [shelves(1, 8, 3, (b) => b.height - 0.1 - JOINERY.board * 2)],
    swatches: WOODS,
    generatorKey: 'shelf_metal',
    descriptionZh: '深啡鐵架配木層板，前後通透，睇落最輕身，可作客飯廳間隔。層數指頂板與底板之間的層板。',
    tags: [SHELF_CABINET_TAG, '鐵木', '通透', '間隔'],
  }),
  define({
    id: 'shelf-cabinet-ceiling',
    nameZh: '貼天花吊層板櫃',
    nameEn: 'Ceiling-Hung Shelf Cabinet',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.2, depth: 0.3, height: 0.8 },
    mount: 'ceiling',
    sizeLimits: { width: [0.4, 2.4], depth: [0.2, 0.45], height: [0.35, 1.5] },
    options: [shelves(0, 4, 1, (b) => b.height - JOINERY.board * 2)],
    swatches: WOODS,
    generatorKey: 'ceiling_shelf',
    descriptionZh: '頂部緊貼天花，下面留空，可以裝在飯桌、梳化或書台上方，櫃底連 3000K 燈。',
    tags: [SHELF_CABINET_TAG, '貼天花', '開放', '3000K燈光'],
  }),

  // --- DESKS WITH CABINETS ABOVE ---
  define({
    id: 'desk-unit-bridge',
    nameZh: '到頂頂櫃連書台（洞洞板）',
    nameEn: 'Desk with Ceiling Cabinet and Pegboard',
    category: 'desk',
    roomHint: 'single',
    dimensions: { width: 1.2, depth: 0.6, height: 2.52 },
    mount: 'floor-to-ceiling',
    sizeLimits: { width: [0.9, 2.2], depth: [0.5, 0.75] },
    swatches: PAINTS,
    generatorKey: 'desk_bridge',
    descriptionZh: '頂櫃深 350 mm，坐低唔會撞頭；櫃底有 3000K 工作燈，中間洞洞板掛文具及耳機，枱底有薄櫃桶。',
    tags: [DESK_UNIT_TAG, '到天花', '頂櫃', '洞洞板', '3000K燈光'],
  }),
  define({
    id: 'desk-unit-shelves',
    nameZh: '到頂頂櫃連層板書台',
    nameEn: 'Desk with Shelves and Ceiling Cabinet',
    category: 'desk',
    roomHint: 'single',
    dimensions: { width: 1.2, depth: 0.6, height: 2.52 },
    mount: 'floor-to-ceiling',
    sizeLimits: { width: [0.9, 2.2], depth: [0.5, 0.75] },
    options: [
      shelves(
        0,
        3,
        1,
        (b) => b.height - JOINERY.desk - JOINERY.deskClear - JOINERY.deskTopCabinet - JOINERY.board
      ),
    ],
    swatches: PAINTS,
    generatorKey: 'desk_shelves',
    descriptionZh: '書台上方先係開放書架，再上係到天花的有門頂櫃。書架底離枱面 500 mm，買螢幕前請核對連腳架的高度。',
    tags: [DESK_UNIT_TAG, '到天花', '頂櫃', '書架', '3000K燈光'],
  }),
  define({
    id: 'desk-unit-tower',
    nameZh: '到頂側高櫃連書台及頂櫃',
    nameEn: 'Desk with Tall Side Cabinet and Bridge',
    category: 'desk',
    roomHint: 'single',
    dimensions: { width: 1.65, depth: 0.6, height: 2.52 },
    mount: 'floor-to-ceiling',
    sizeLimits: { width: [1.4, 2.6], depth: [0.5, 0.7] },
    options: [shelves(1, 5, 3, (b) => b.height - JOINERY.shelfDoors - JOINERY.board * 2)],
    swatches: PAINTS,
    generatorKey: 'desk_tower',
    descriptionZh: '一邊係 450 mm 闊到頂高櫃，下門上層板，頂櫃橫過書台連成一體，收納量最大。層數指高櫃的開放層板。',
    tags: [DESK_UNIT_TAG, '到天花', '頂櫃', '高櫃', '3000K燈光'],
  }),
  define({
    id: 'desk-unit-fold',
    nameZh: '到頂薄身櫃連翻板書台',
    nameEn: 'Slim Full-Height Cabinet with Fold-Down Desk',
    category: 'desk',
    roomHint: 'single',
    dimensions: { width: 0.9, depth: 0.32, height: 2.52 },
    mount: 'floor-to-ceiling',
    sizeLimits: { width: [0.7, 1.3], depth: [0.28, 0.45] },
    options: [table([{ labelZh: '收起' }, { labelZh: '打開', reach: 0.55 }])],
    swatches: PAINTS,
    generatorKey: 'desk_fold',
    descriptionZh: '房細首選，櫃身只深 320 mm。枱板放低做書台，收起即係平面櫃門，入面格仔放電腦及文具，兩邊鋼撐臂承重。',
    tags: [DESK_UNIT_TAG, '到天花', '頂櫃', '翻板', '省位'],
  }),
  define({
    id: 'desk-unit-hutch',
    nameZh: '書台連半身書架櫃',
    nameEn: 'Desk with Hutch',
    category: 'desk',
    roomHint: 'single',
    dimensions: { width: 1.2, depth: 0.58, height: 1.75 },
    sizeLimits: { width: [0.9, 2.0], depth: [0.45, 0.75], height: [1.6, 2.2] },
    options: [shelves(0, 3, 1, (b) => b.height - JOINERY.desk - JOINERY.deskClear - JOINERY.board * 2)],
    swatches: PAINTS,
    generatorKey: 'desk_hutch',
    descriptionZh: '唔到天花的款式，較輕身，日後搬位都方便。上架一半有門、一半開放，枱底有櫃桶。',
    tags: [DESK_UNIT_TAG, '半身', '頂櫃', '書架'],
  }),
];
