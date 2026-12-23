import type { FurnitureCatalogItem, SizeLimits } from '../types/model';

/**
 * Pieces added in the v4 round: fridges, cabinets that hang from the ceiling, the master bedroom
 * tatami suite and the entry / under-loft storage. Nobody has quoted for these yet, so their
 * price is [0, 0], which the app shows as "price not set".
 */

const NO_PRICE = [0, 0] as const;

const CREAM = { id: 'cream', nameZh: '奶油白', hex: '#F4EFE8', roughness: 0.38 };
const GREIGE = { id: 'greige', nameZh: '淺暖灰白', hex: '#E3DCD2', roughness: 0.4 };
const OAK = { id: 'oak', nameZh: '淺橡木', hex: '#DFC39D', roughness: 0.54 };
const BUTTER = { id: 'butter', nameZh: '牛油黃', hex: '#F1E2BC', roughness: 0.34 };
const SAGE = { id: 'sage', nameZh: '奶綠', hex: '#CBD3BF', roughness: 0.34 };

const CEILING_LIMITS: SizeLimits = {
  width: [0.5, 2.4],
  depth: [0.3, 0.65],
  height: [1.0, 1.5],
};

type Draft = Omit<
  FurnitureCatalogItem,
  'defaultColor' | 'estimatedPriceHKD' | 'sourceType' | 'swatches'
> & { swatches: FurnitureCatalogItem['swatches'] };

const define = (draft: Draft): FurnitureCatalogItem => ({
  ...draft,
  defaultColor: draft.swatches[0].hex,
  estimatedPriceHKD: NO_PRICE,
  sourceType: 'procedural',
});

export const BUILT_IN_CATALOG_ITEMS: FurnitureCatalogItem[] = [
  // --- FRIDGES ---
  define({
    id: 'fridge-slim-2door',
    pluginId: 'plugin-appliances',
    nameZh: '窄身雙門變頻雪櫃',
    nameEn: 'Slim 2-Door Inverter Fridge',
    category: 'appliance',
    roomHint: 'kitchen',
    dimensions: { width: 0.55, depth: 0.56, height: 1.75 },
    swatches: [CREAM, GREIGE],
    generatorKey: 'fridge_slim',
    descriptionZh: '550 mm 窄身雙門雪櫃，可放大門入口右邊；放回廚房轉角時，轉角櫃會自動讓位。尺寸為示意，買機前請對照型號。',
    tags: ['雪櫃', '冰箱', '廚房'],
  }),
  define({
    id: 'fridge-french-3door',
    pluginId: 'plugin-appliances',
    nameZh: '法式三門大雪櫃',
    nameEn: 'French 3-Door Fridge',
    category: 'appliance',
    roomHint: 'living',
    dimensions: { width: 0.7, depth: 0.7, height: 1.8 },
    swatches: [CREAM, GREIGE],
    generatorKey: 'fridge_french',
    descriptionZh: '上層對開門、下層大冰格抽屜。機身較闊，廚房轉角放不下，適合客飯廳。',
    tags: ['雪櫃', '冰箱', '大容量'],
  }),
  define({
    id: 'fridge-retro-mini',
    pluginId: 'plugin-appliances',
    nameZh: '復古迷你雪櫃',
    nameEn: 'Retro Mini Fridge',
    category: 'appliance',
    roomHint: 'living',
    dimensions: { width: 0.48, depth: 0.52, height: 0.85 },
    swatches: [BUTTER, CREAM, SAGE],
    generatorKey: 'fridge_retro_mini',
    descriptionZh: '圓角復古矮身雪櫃，可放飯廳做飲品櫃。',
    tags: ['雪櫃', '冰箱', '復古'],
  }),

  // --- CABINETS HUNG FROM THE CEILING ---
  define({
    id: 'ceiling-wardrobe-2door',
    pluginId: 'plugin-wardrobes',
    nameZh: '貼天花雙門凌空吊衣櫃',
    nameEn: 'Ceiling-Hung 2-Door Wardrobe',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.0, depth: 0.55, height: 1.3 },
    mount: 'ceiling',
    sizeLimits: CEILING_LIMITS,
    swatches: [CREAM, GREIGE, OAK],
    generatorKey: 'ceiling_wardrobe',
    descriptionZh: '頂部緊貼天花、底部全凌空的雙門吊衣櫃，內設掛衣通。',
    tags: ['貼天花', '凌空', '吊衣櫃'],
  }),
  define({
    id: 'ceiling-wardrobe-3door',
    pluginId: 'plugin-wardrobes',
    nameZh: '貼天花三門凌空吊衣櫃',
    nameEn: 'Ceiling-Hung 3-Door Wardrobe',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.5, depth: 0.5, height: 1.4 },
    mount: 'ceiling',
    sizeLimits: CEILING_LIMITS,
    swatches: [CREAM, GREIGE, OAK],
    generatorKey: 'ceiling_wardrobe',
    descriptionZh: '三門大容量吊衣櫃，適合裝在地台床上方，深度可即時調校。',
    tags: ['貼天花', '凌空', '吊衣櫃'],
  }),
  define({
    id: 'ceiling-wardrobe-slim',
    pluginId: 'plugin-wardrobes',
    nameZh: '貼天花省位薄身吊衣櫃',
    nameEn: 'Ceiling-Hung Slim Wardrobe',
    category: 'wardrobe',
    roomHint: 'single',
    dimensions: { width: 0.9, depth: 0.35, height: 1.2 },
    mount: 'ceiling',
    sizeLimits: CEILING_LIMITS,
    swatches: [CREAM, GREIGE, OAK],
    generatorKey: 'ceiling_wardrobe',
    descriptionZh: '350 mm 薄身省位款，衣物以正面掛或摺疊收納。',
    tags: ['貼天花', '省位', '吊衣櫃'],
  }),
  define({
    id: 'ceiling-wardrobe-reeded',
    pluginId: 'plugin-wardrobes',
    nameZh: '貼天花長虹玻璃吊衣櫃',
    nameEn: 'Ceiling-Hung Reeded Glass Wardrobe',
    category: 'wardrobe',
    roomHint: 'single',
    dimensions: { width: 1.2, depth: 0.5, height: 1.4 },
    mount: 'ceiling',
    sizeLimits: CEILING_LIMITS,
    swatches: [CREAM, OAK],
    generatorKey: 'ceiling_wardrobe_reeded',
    descriptionZh: '長虹玻璃門配淺橡木內籠及 3000K 櫃內燈，視覺較輕。',
    tags: ['貼天花', '長虹玻璃', '吊衣櫃'],
  }),
  define({
    id: 'ceiling-cabinet-desk',
    pluginId: 'plugin-wardrobes',
    nameZh: '電腦枱長方形貼天花吊櫃（3000K 底燈）',
    nameEn: 'Ceiling-Hung Desk Cabinet with Task Light',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.2, depth: 0.35, height: 1.0 },
    mount: 'ceiling',
    sizeLimits: CEILING_LIMITS,
    swatches: [CREAM, GREIGE, OAK],
    generatorKey: 'ceiling_cabinet_desk',
    descriptionZh: '裝在電腦枱正上方的長方形吊櫃，櫃底連 3000K 工作燈。',
    tags: ['貼天花', '電腦枱', '3000K燈光'],
  }),

  // --- MASTER BEDROOM TATAMI SUITE ---
  define({
    id: 'tatami-platform-bed',
    pluginId: 'cream-atelier-core',
    nameZh: '榻榻米儲物地台床（連兩級樓梯）',
    nameEn: 'Tatami Storage Platform Bed with Steps',
    category: 'bed',
    roomHint: 'master',
    dimensions: { width: 1.94, depth: 2.14, height: 0.6 },
    sizeLimits: { width: [1.6, 1.94], depth: [1.96, 2.21] },
    swatches: [OAK, CREAM],
    generatorKey: 'tatami_platform',
    descriptionZh: '420 mm 高儲物地台，床褥頂高 600 mm，低於 W1 窗台底（780 mm）。床褥位預設 1,370 × 1,830 mm（4 呎半 × 6 呎），拉動深度會改變床褥長度。床尾設兩級各 210 mm 的抽屜樓梯，第二級與榻榻米面齊平；其餘位置承托 L 形組合櫃。',
    tags: ['榻榻米', '地台床', '儲物', '樓梯'],
  }),
  define({
    id: 'tatami-drawer-steps',
    pluginId: 'cream-atelier-core',
    nameZh: '兩級儲物抽屜樓梯',
    nameEn: 'Two-Step Drawer Stairs',
    category: 'bed',
    roomHint: 'master',
    dimensions: { width: 0.52, depth: 0.44, height: 0.28 },
    sizeLimits: { width: [0.45, 1.2], depth: [0.4, 0.6] },
    swatches: [OAK, CREAM],
    generatorKey: 'tatami_steps',
    descriptionZh: '兩級各 140 mm 高，每級附拉出式櫃桶收納雜物，連接 420 mm 地台。',
    tags: ['榻榻米', '樓梯', '抽屜'],
  }),
  define({
    id: 'bed-desk-l-unit',
    pluginId: 'plugin-vanity-pc',
    nameZh: 'L 形組合櫃（無腳電腦枱＋梳妝櫃＋掛牆雙螢幕臂）',
    nameEn: 'L-Shaped Desk and Vanity Unit with Dual Wall Monitor Arms',
    category: 'desk',
    roomHint: 'master',
    dimensions: { width: 0.98, depth: 1.34, height: 1.31 },
    sizeLimits: { width: [0.9, 1.4], depth: [1.1, 1.6] },
    swatches: [CREAM, GREIGE, OAK],
    generatorKey: 'bed_desk_unit',
    descriptionZh: '枱面一件過，高 760 mm，電腦枱及梳妝櫃同一水平、同一門縫線。櫃門全部向床：兩個小櫃、兩個飾物櫃桶及一個上掀格，近通道一面為平面飾板。27 吋及 24 吋螢幕以伸縮機械臂掛牆，不佔枱面。須配合榻榻米地台床擺放；枱面靠牆身托架承重，須由師傅確認。',
    tags: ['電腦枱', '梳妝台', '無腳', '組合櫃', '掛牆雙螢幕臂'],
  }),
  define({
    id: 'vanity-divider-cabinet',
    pluginId: 'plugin-vanity-pc',
    nameZh: '矮身隔斷櫃連梳妝台（3000K 拱形燈鏡）',
    nameEn: 'Low Divider Cabinet with Vanity Mirror',
    category: 'vanity',
    roomHint: 'master',
    dimensions: { width: 0.6, depth: 0.25, height: 0.76 },
    sizeLimits: { width: [0.5, 1.4], depth: [0.25, 0.45] },
    swatches: [CREAM, OAK],
    generatorKey: 'vanity_divider',
    descriptionZh: '760 mm 高矮櫃分隔睡床與電腦枱，不擋光線，櫃面即梳妝台，連 3000K 拱形燈鏡。',
    tags: ['梳妝台', '隔斷櫃', '3000K燈光'],
  }),

  // --- ENTRY AND UNDER-LOFT STORAGE ---
  define({
    id: 'entry-shoe-niche-cabinet',
    pluginId: 'plugin-helper-modular',
    nameZh: '玄關鞋櫃連淺橡木偷空格（燈掣＋3000K）',
    nameEn: 'Entry Shoe Cabinet with Oak Niche',
    category: 'cabinet',
    roomHint: 'helper',
    dimensions: { width: 1.04, depth: 0.36, height: 1.42 },
    sizeLimits: { width: [0.8, 1.1], depth: [0.3, 0.45] },
    swatches: [CREAM, GREIGE],
    generatorKey: 'entry_shoe_niche',
    descriptionZh: '下層鞋櫃，中段淺橡木偷空格放鎖匙、銀包及出門雜物，近大門的內側板設燈掣，頂部有 3000K 燈槽。燈掣位置為示意。',
    tags: ['玄關鞋櫃', '偷空格', '3000K燈光'],
  }),
  define({
    id: 'under-loft-wardrobe-3door',
    pluginId: 'plugin-helper-modular',
    nameZh: '閣樓床下三門衣櫃（1,420 mm 高）',
    nameEn: 'Under-Loft 3-Door Wardrobe',
    category: 'helper',
    roomHint: 'helper',
    dimensions: { width: 1.1, depth: 0.55, height: 1.42 },
    sizeLimits: { width: [0.8, 1.5], depth: [0.35, 0.95] },
    swatches: [CREAM, GREIGE, OAK],
    generatorKey: 'under_loft_wardrobe',
    descriptionZh: '高度剛好到閣樓床底的三門衣櫃，可獨立移動及調校闊度、深度。',
    tags: ['工人姐姐', '衣櫃', '床下收納'],
  }),
];
