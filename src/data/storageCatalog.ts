import type { FurnitureCatalogItem, SizeLimits } from '../types/model';

/** The movable TV wall and the entry cabinets. Not quoted yet: a price of [0, 0] shows as not set. */

const CREAM = { id: 'cream', nameZh: '奶油白', hex: '#F4EFE8', roughness: 0.38 };
const GREIGE = { id: 'greige', nameZh: '淺暖灰白', hex: '#E3DCD2', roughness: 0.4 };
const OAK = { id: 'oak', nameZh: '淺橡木', hex: '#DFC39D', roughness: 0.54 };
const SAGE = { id: 'sage', nameZh: '奶綠', hex: '#CBD3BF', roughness: 0.38 };
const WALNUT = { id: 'walnut', nameZh: '暖胡桃', hex: '#A98360', roughness: 0.55 };

const GLASS_LIMITS: SizeLimits = { width: [0.3, 0.9], depth: [0.25, 0.45], height: [1.3, 2.4] };

/** Every piece that belongs to the TV wall carries this tag; the catalog filters on it. */
export const TV_WALL_TAG = '電視牆';

type Draft = Pick<
  FurnitureCatalogItem,
  | 'id'
  | 'nameZh'
  | 'nameEn'
  | 'category'
  | 'dimensions'
  | 'mount'
  | 'sizeLimits'
  | 'swatches'
  | 'generatorKey'
  | 'descriptionZh'
  | 'tags'
>;

const define = (draft: Draft): FurnitureCatalogItem => ({
  ...draft,
  pluginId: 'plugin-tv-entry',
  roomHint: 'living',
  defaultColor: draft.swatches[0].hex,
  estimatedPriceHKD: [0, 0],
  sourceType: 'procedural',
});

export const STORAGE_CATALOG_ITEMS: FurnitureCatalogItem[] = [
  // --- TV WALL ---
  define({
    id: 'tv-overhead-cabinet',
    nameZh: '電視牆橫身長吊櫃（3000K 底燈）',
    nameEn: 'TV Wall Overhead Cabinet',
    category: 'wardrobe',
    dimensions: { width: 1.66, depth: 0.32, height: 0.58 },
    mount: 'ceiling',
    sizeLimits: { width: [0.6, 3], depth: [0.25, 0.6], height: [0.3, 1.2] },
    swatches: [CREAM, GREIGE, OAK, SAGE],
    generatorKey: 'ceiling_tv_overhead',
    descriptionZh: '貼天花的無拉手長吊櫃，櫃底連 3000K 燈帶。門數會跟闊度自動增減，可配合電視櫃或玻璃展示櫃使用。',
    tags: [TV_WALL_TAG, '貼天花', '吊櫃', '3000K燈光'],
  }),
  define({
    id: 'tv-glass-display-left',
    nameZh: '玻璃模型展示櫃（左）',
    nameEn: 'Glass Display Cabinet, Left',
    category: 'cabinet',
    dimensions: { width: 0.35, depth: 0.32, height: 1.94 },
    sizeLimits: GLASS_LIMITS,
    swatches: [CREAM, GREIGE, OAK, SAGE],
    generatorKey: 'tv_glass_display_left',
    descriptionZh: '下層兩格櫃桶，上層玻璃門模型展示櫃連 3000K 燈。層數跟高度增減，闊過 550 mm 會變成雙門。手掣在右邊，適合放電視左側。',
    tags: [TV_WALL_TAG, '玻璃櫃', '展示', '3000K燈光'],
  }),
  define({
    id: 'tv-glass-display-right',
    nameZh: '玻璃模型展示櫃（右）',
    nameEn: 'Glass Display Cabinet, Right',
    category: 'cabinet',
    dimensions: { width: 0.35, depth: 0.32, height: 1.94 },
    sizeLimits: GLASS_LIMITS,
    swatches: [CREAM, GREIGE, OAK, SAGE],
    generatorKey: 'tv_glass_display_right',
    descriptionZh: '與左款對稱，手掣在左邊，適合放電視右側。下層兩格櫃桶，上層玻璃門模型展示櫃連 3000K 燈。',
    tags: [TV_WALL_TAG, '玻璃櫃', '展示', '3000K燈光'],
  }),
  define({
    id: 'tv-slat-panel',
    nameZh: '木格柵電視背板',
    nameEn: 'Oak Slat TV Panel',
    category: 'decor',
    dimensions: { width: 0.5, depth: 0.022, height: 1.94 },
    sizeLimits: { width: [0.3, 3], height: [0.8, 2.52] },
    swatches: [OAK, WALNUT, CREAM],
    generatorKey: 'tv_slat_panel',
    descriptionZh: '22 mm 薄身直條木格柵，貼牆放在電視後面，亦可用作玄關或床頭飾面。',
    tags: [TV_WALL_TAG, '格柵', '背板'],
  }),

  // --- ENTRY CABINETS: DISPLAY AND STORAGE ---
  define({
    id: 'entry-tall-niche',
    nameZh: '到頂玄關高櫃連擺設格',
    nameEn: 'Full-Height Entry Cabinet with Niche',
    category: 'cabinet',
    dimensions: { width: 0.9, depth: 0.36, height: 2.52 },
    mount: 'floor-to-ceiling',
    sizeLimits: { width: [0.6, 1.8], depth: [0.28, 0.5] },
    swatches: [CREAM, GREIGE, OAK, SAGE],
    generatorKey: 'entry_tall_niche',
    descriptionZh: '收納量最大：下層鞋櫃、中段橡木擺設格放鎖匙及擺設、上層收藏換季物品，櫃底留 150 mm 放拖鞋。',
    tags: ['玄關櫃', '鞋櫃', '到頂', '擺設', '3000K燈光'],
  }),
  define({
    id: 'entry-bench-cabinet',
    nameZh: '玄關換鞋凳連掛衣背板及吊櫃',
    nameEn: 'Entry Bench with Coat Pegs',
    category: 'cabinet',
    dimensions: { width: 1.1, depth: 0.38, height: 2.1 },
    sizeLimits: { width: [0.8, 1.6], depth: [0.32, 0.5], height: [1.8, 2.4] },
    swatches: [CREAM, GREIGE, OAK, SAGE],
    generatorKey: 'entry_bench',
    descriptionZh: '420 mm 高軟墊換鞋凳，凳下有大櫃桶；中間橡木格柵掛外套及袋，頂部有吊櫃。',
    tags: ['玄關櫃', '換鞋凳', '掛衣', '收納'],
  }),
  define({
    id: 'entry-screen-divider',
    nameZh: '半高玄關櫃連木格柵屏風擺設架',
    nameEn: 'Entry Cabinet with Oak Screen',
    category: 'cabinet',
    dimensions: { width: 1.1, depth: 0.32, height: 2.05 },
    sizeLimits: { width: [0.8, 1.6], depth: [0.26, 0.45], height: [1.6, 2.4] },
    swatches: [CREAM, GREIGE, OAK, SAGE],
    generatorKey: 'entry_screen_divider',
    descriptionZh: '上半通透木格柵分隔玄關與客廳而不擋光，側邊有開放擺設架，下半為有門收納櫃，可獨立擺放不靠牆。',
    tags: ['玄關櫃', '屏風', '間隔', '擺設'],
  }),
  define({
    id: 'entry-slim-flip',
    nameZh: '200 mm 薄身翻斗鞋櫃',
    nameEn: 'Slim Flip-Down Shoe Cabinet',
    category: 'cabinet',
    dimensions: { width: 0.9, depth: 0.2, height: 1.1 },
    sizeLimits: { width: [0.5, 1.5], depth: [0.17, 0.28], height: [0.8, 1.4] },
    swatches: [CREAM, GREIGE, OAK, SAGE],
    generatorKey: 'entry_slim_flip',
    descriptionZh: '翻斗式斜放鞋格，深度只需 200 mm，適合窄通道；櫃面可放擺設。',
    tags: ['玄關櫃', '鞋櫃', '薄身', '省位', '擺設'],
  }),
  define({
    id: 'entry-arch-display',
    nameZh: '拱形燈光擺設櫃',
    nameEn: 'Arched Display Cabinet',
    category: 'cabinet',
    dimensions: { width: 0.7, depth: 0.34, height: 2.1 },
    sizeLimits: { width: [0.55, 1.1], depth: [0.28, 0.45], height: [1.8, 2.4] },
    swatches: [CREAM, GREIGE, SAGE, OAK],
    generatorKey: 'entry_arch_display',
    descriptionZh: '以擺設為主：拱形開口配橡木內籠及層板暗燈，下層雙門櫃收納雜物。',
    tags: ['玄關櫃', '拱形', '擺設', '3000K燈光'],
  }),
  define({
    id: 'entry-console-mirror',
    nameZh: '懸空玄關枱連圓形燈鏡',
    nameEn: 'Floating Entry Console with Round Mirror',
    category: 'cabinet',
    dimensions: { width: 1.0, depth: 0.28, height: 1.85 },
    sizeLimits: { width: [0.7, 1.5], depth: [0.22, 0.4], height: [1.7, 2.1] },
    swatches: [CREAM, GREIGE, OAK, SAGE],
    generatorKey: 'entry_console_mirror',
    descriptionZh: '最輕巧一款：掛牆櫃桶枱放鎖匙及擺設，上有出門照身圓鏡，下有開放鞋架。須靠牆安裝。',
    tags: ['玄關櫃', '懸空', '鏡', '擺設', '3000K燈光'],
  }),
];
