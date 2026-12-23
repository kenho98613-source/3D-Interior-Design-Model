import type {
  FurnitureCatalogItem,
  FurnitureDimensions,
  ItemOption,
} from '../types/model';

/**
 * Cabinets with a table that folds or slides away, long and short shelves for the wall,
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
export const SHELF_CABINET_TAG = '層板';
export const DESK_UNIT_TAG = '書台櫃';

/** Heights that both the 3D models and the shelf spacing shown to the user depend on, in metres */
export const JOINERY = {
  board: 0.018,
  /** Thicker, because hidden brackets go inside it */
  wallBoard: 0.03,
  /** Kick board under a tall cabinet */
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
  | 'elevation'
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

const LONG = [0.4, 3.6] as const;
const SHORT = [0.2, 1.2] as const;
const FIXING = '承重視乎牆身，鑽牆位置及五金要由師傅確認。';

/** Shelves without a cabinet: the lowest and highest board mark the height of the piece */
const boards: ItemOption = {
  kind: 'count',
  id: 'shelves',
  labelZh: '層板層數',
  unitZh: '層',
  min: 2,
  max: 6,
  default: 3,
  noteZh: ({ height }, n) =>
    `層與層之間淨高約 ${Math.round(((height - n * JOINERY.wallBoard) / (n - 1)) * 1000)} mm`,
};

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

  // --- SHELVES ---
  define({
    id: 'wall-shelf-single',
    nameZh: '長條掛牆層板',
    nameEn: 'Long Floating Shelf',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.5, depth: 0.22, height: 0.036 },
    mount: 'wall',
    elevation: 1.5,
    sizeLimits: { width: LONG, depth: [0.1, 0.4], height: [0.018, 0.08] },
    swatches: WOODS,
    generatorKey: 'wall_shelf_single',
    descriptionZh: `一塊長條層板，暗藏托架，牆上見不到五金。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '長條', '暗藏托架'],
  }),
  define({
    id: 'wall-shelf-led',
    nameZh: '長條掛牆層板（3000K 底燈）',
    nameEn: 'Long Floating Shelf with Light',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.8, depth: 0.24, height: 0.05 },
    mount: 'wall',
    elevation: 1.45,
    sizeLimits: { width: LONG, depth: [0.15, 0.4], height: [0.036, 0.08] },
    swatches: WOODS,
    generatorKey: 'wall_shelf_led',
    descriptionZh: `層板底嵌入 3000K 燈帶，適合梳化背後、書台或飯桌上方。要預留暗藏電線。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '長條', '3000K燈光'],
  }),
  define({
    id: 'wall-shelf-multi',
    nameZh: '多層長條掛牆層板',
    nameEn: 'Stacked Long Floating Shelves',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.5, depth: 0.22, height: 0.75 },
    mount: 'wall',
    elevation: 1.2,
    sizeLimits: { width: LONG, depth: [0.1, 0.4], height: [0.25, 2] },
    options: [boards],
    swatches: WOODS,
    generatorKey: 'wall_shelf_multi',
    descriptionZh: `幾塊長條層板上下平均排開，層數可選；拉高度會改變層與層之間的距離。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '長條', '多層'],
  }),
  define({
    id: 'wall-shelf-bracket',
    nameZh: '鐵架長條掛牆層板',
    nameEn: 'Long Wall Shelves on Steel Rails',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.6, depth: 0.25, height: 0.8 },
    mount: 'wall',
    elevation: 1.2,
    sizeLimits: { width: LONG, depth: [0.15, 0.4], height: [0.25, 2] },
    options: [boards],
    swatches: WOODS,
    generatorKey: 'wall_shelf_bracket',
    descriptionZh: `深啡色鐵架配木層板，可襯鐵木通透層架。鐵架最多相隔 800 mm，會跟闊度自動增加。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '長條', '鐵木', '多層'],
  }),
  define({
    id: 'wall-cabinet-open',
    nameZh: '長條掛牆開放層板櫃',
    nameEn: 'Long Open Wall Cabinet',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.8, depth: 0.28, height: 0.36 },
    mount: 'wall',
    elevation: 1.4,
    sizeLimits: { width: LONG, depth: [0.18, 0.45], height: [0.2, 1.2] },
    options: [shelves(0, 4, 0, (b) => b.height - JOINERY.board * 2)],
    swatches: WOODS,
    generatorKey: 'wall_cabinet_open',
    descriptionZh: `長條形開放櫃，每 800 mm 內有企板，櫃內可以再加層板。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '長條', '開放'],
  }),
  define({
    id: 'wall-cabinet-doors',
    nameZh: '長條掛牆層板櫃（兩邊有門）',
    nameEn: 'Long Wall Cabinet with Doors',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 2, depth: 0.32, height: 0.4 },
    mount: 'wall',
    elevation: 1.4,
    sizeLimits: { width: [1, 3.6], depth: [0.2, 0.45], height: [0.28, 1.2] },
    options: [shelves(0, 4, 0, (b) => b.height - JOINERY.board * 2)],
    swatches: PAINTS,
    generatorKey: 'wall_cabinet_doors',
    descriptionZh: `兩邊有門收雜物，中間橡木開放格放擺設，櫃底連 3000K 燈。層數指中間開放格的層板。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '長條', '有門', '3000K燈光'],
  }),
  define({
    id: 'wall-shelf-short',
    nameZh: '短身掛牆層板',
    nameEn: 'Short Floating Shelf',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 0.6, depth: 0.2, height: 0.03 },
    mount: 'wall',
    elevation: 1.5,
    sizeLimits: { width: SHORT, depth: [0.1, 0.35], height: [0.018, 0.06] },
    swatches: WOODS,
    generatorKey: 'wall_shelf_single',
    descriptionZh: `一塊短層板，適合床頭、門側或窄牆，最短 200 mm。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '短身', '暗藏托架'],
  }),
  define({
    id: 'wall-shelf-short-multi',
    nameZh: '多層短身掛牆層板',
    nameEn: 'Stacked Short Floating Shelves',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 0.6, depth: 0.2, height: 0.75 },
    mount: 'wall',
    elevation: 1.2,
    sizeLimits: { width: SHORT, depth: [0.1, 0.35], height: [0.25, 2] },
    options: [boards],
    swatches: WOODS,
    generatorKey: 'wall_shelf_multi',
    descriptionZh: `幾塊短層板上下排開，善用窄牆的高度，層數可選。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '短身', '多層'],
  }),
  define({
    id: 'wall-shelf-staggered',
    nameZh: '錯落短身掛牆層板',
    nameEn: 'Staggered Short Shelves',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 1.1, depth: 0.2, height: 0.75 },
    mount: 'wall',
    elevation: 1.2,
    sizeLimits: { width: [0.5, 1.8], depth: [0.1, 0.35], height: [0.25, 2] },
    options: [boards],
    swatches: WOODS,
    generatorKey: 'wall_shelf_staggered',
    descriptionZh: `短層板一左一右錯開，層數可選，適合做擺設牆。闊度指左右兩端的總闊度。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '短身', '錯落', '多層'],
  }),
  define({
    id: 'wall-cabinet-short',
    nameZh: '短身掛牆層板櫃',
    nameEn: 'Short Open Wall Cabinet',
    category: 'cabinet',
    roomHint: 'living',
    dimensions: { width: 0.5, depth: 0.25, height: 0.5 },
    mount: 'wall',
    elevation: 1.3,
    sizeLimits: { width: SHORT, depth: [0.15, 0.4], height: [0.2, 1.5] },
    options: [shelves(0, 5, 1, (b) => b.height - JOINERY.board * 2)],
    swatches: WOODS,
    generatorKey: 'wall_cabinet_open',
    descriptionZh: `細細個的開放格仔櫃，拉高就變窄身直櫃，層數可選。${FIXING}`,
    tags: [SHELF_CABINET_TAG, '掛牆', '短身', '開放'],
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
