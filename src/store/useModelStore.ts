import { create } from 'zustand';
import framingPlanRaw from '../data/framingPlan304.json';
import { resolveSurvey } from '../data/surveyParams';
import type {
  CameraMode,
  FramingPlanSpec,
  FurnitureCatalogItem,
  FurnitureInstance,
  FurniturePlugin,
  HelperRoomVariant,
  LightingPreset,
  LockedElementNotice,
  MeasurementItem,
  RoomId,
  TeleportRequest,
  UserCameraState,
  Vec3Tuple,
} from '../types/model';

const resolved = resolveSurvey(framingPlanRaw as unknown as FramingPlanSpec);

/** Immutable Framing Plan specification for Ko Hei Court 3/F Flat 304, with survey values applied */
export const FRAMING_PLAN: FramingPlanSpec = Object.freeze(resolved.plan);

/** Geometry derived from `pendingSurveyParams` (beams, plaster, MCB, Option B headroom) */
export const SURVEY = Object.freeze(resolved.survey);

/**
 * Shared exact millimeter coordinate contract for the upgraded TV Feature Wall
 * (Bathroom south wall Z = 2.085, X = 2.855..4.515, total span 1,660 mm):
 * - Zero overlap with Master Bedroom door (X <= 2.84) or Foyer passage (X > 4.515)
 * - Full-span 3-door horizontal overhead hanging cabinet (Y = 1.94..2.52)
 * - Symmetrical Left & Right 350 mm glass model/toy display cabinets (4 display tiers, 3000K LED)
 * - 960 mm Center TV Bay housing oak slats + 940 mm rounded floating TV console (top datum Y = 0.58)
 */
export const TV_WALL_MILLWORK = Object.freeze({
  wallBackZ: 2.085,
  frontZ: 2.405,
  depth: 0.32,
  ceilingY: 2.52,
  spanMinX: 2.855,
  spanMaxX: 4.515,
  totalWidth: 1.66,
  centerX: 3.685,
  overhead: {
    minX: 2.855,
    maxX: 4.515,
    width: 1.66,
    minY: 1.94,
    maxY: 2.52,
    height: 0.58,
    doorCount: 3,
  },
  leftGlassCabinet: {
    minX: 2.855,
    maxX: 3.205,
    width: 0.35,
    minY: 0,
    maxY: 1.94,
    baseDrawerMaxY: 0.58,
    shelfYs: [0.58, 0.92, 1.26, 1.6] as readonly number[],
  },
  rightGlassCabinet: {
    minX: 4.165,
    maxX: 4.515,
    width: 0.35,
    minY: 0,
    maxY: 1.94,
    baseDrawerMaxY: 0.58,
    shelfYs: [0.58, 0.92, 1.26, 1.6] as readonly number[],
  },
  centerTvBay: {
    minX: 3.205,
    maxX: 4.165,
    width: 0.96,
    centerX: 3.685,
    maxY: 1.94,
    consoleWidth: 0.94,
    consoleDepth: 0.32,
    consoleHeight: 0.3,
    consoleBaseY: 0.28,
    consoleTopY: 0.58,
    consoleCenterZ: 2.255,
  },
});

/**
 * Shared 60fps mutable camera pose reference (updated inside R3F useFrame,
 * consumed via requestAnimationFrame by the 2D Framing Plan mini-map FOV cone
 * with zero React re-render overhead).
 */
export const cameraPoseRef: { current: UserCameraState } = {
  current: {
    x: 3.55,
    y: 1.6,
    z: 3.45,
    yaw: -0.45,
    pitch: -0.05,
    mode: '3d',
    fps: 60,
  },
};

export const DEFAULT_PLUGINS: FurniturePlugin[] = [
  {
    id: 'cream-atelier-core',
    name: 'Cream Atelier Core PBR',
    nameZh: '現代簡約奶油風核心外掛',
    version: '1.2.0',
    author: 'Ko Hei 304 Swarm Studio',
    sourceType: 'procedural',
    enabled: true,
    categories: ['sofa', 'coffee_table', 'tv_console', 'bed', 'wardrobe', 'desk_chair', 'rug', 'lighting', 'decor'],
    descriptionZh: '零延遲程式化 PBR 奶油原木傢私庫，內含圓角懸空電視櫃、模組布藝梳化、儲物地台床與柔光燈具。',
  },
  {
    id: 'nordic-oak-millwork',
    name: 'Pale Oak Living & Dining',
    nameZh: '北歐淺橡木客飯廳擴充包',
    version: '1.0.0',
    author: 'Ko Hei 304 Swarm Studio',
    sourceType: 'procedural',
    enabled: true,
    categories: ['dining', 'coffee_table', 'sofa', 'decor'],
    descriptionZh: '專為香港 380 呎居屋打造的折疊餐枱、升降茶几與原木弧形傢私擴充外掛。',
  },
  {
    id: 'plugin-l-sofas',
    name: 'L-Shape Sofas Plugin',
    nameZh: 'L 型梳化插件包',
    version: '1.0.0',
    author: 'Ko Hei 304 Swarm Studio',
    sourceType: 'procedural',
    enabled: true,
    categories: ['sofa'],
    descriptionZh: '提供左位、右位及轉角 L 型奶油布藝梳化，完美適配 380 呎客廳空間。',
  },
  {
    id: 'plugin-wardrobes',
    name: 'Wardrobes & Hanging Systems',
    nameZh: '衣櫃與吊櫃系統插件包',
    version: '1.0.0',
    author: 'Ko Hei 304 Swarm Studio',
    sourceType: 'procedural',
    enabled: true,
    categories: ['wardrobe'],
    descriptionZh: '8+ 款到頂衣櫃、長虹玻璃衣櫃、C 字形中空展示衣櫃與橋式床頭吊櫃系統。',
  },
  {
    id: 'plugin-vanity-pc',
    name: 'Master Vanity & PC Workstations',
    nameZh: '主人房無腳梳妝台與電腦工作站插件包',
    version: '1.0.0',
    author: 'Ko Hei 304 Swarm Studio',
    sourceType: 'procedural',
    enabled: true,
    categories: ['vanity', 'desk', 'chair'],
    descriptionZh: '無腳懸空奶油梳妝台、翻蓋兩用梳妝電腦台與 1200mm 旗艦原木電腦工作站。',
  },
  {
    id: 'plugin-helper-modular',
    name: 'Helper Room Modular Furniture',
    nameZh: '工人房可移動模組傢俬插件包（方案 A / B）',
    version: '1.0.0',
    author: 'Ko Hei 304 Swarm Studio',
    sourceType: 'procedural',
    enabled: true,
    categories: ['helper', 'bed', 'wardrobe', 'dining'],
    descriptionZh: '方案 A 儲物單人床、方案 B 閣樓上床連爬梯、背光茶水櫃及玄關兔仔鞋櫃。',
  },
  {
    id: 'custom-glb-loader',
    name: 'External GLB / GLTF Loader',
    nameZh: '外部 GLB / GLTF 模型外掛載入器',
    version: '1.0.0',
    author: 'Ko Hei 304 Open Plugin API',
    sourceType: 'glb',
    enabled: true,
    categories: ['sofa', 'coffee_table', 'bed', 'desk_chair', 'dining', 'decor', 'lighting'],
    descriptionZh: '支援隨時匯入本地或遠端 .glb / .gltf 品牌傢私模型，自動貼地對齊並套用 Framing Plan 防穿牆碰撞。',
  },
];

export const DEFAULT_CATALOG_ITEMS: FurnitureCatalogItem[] = [
  // --- SOFAS ---
  {
    id: 'sofa-cream-modular',
    pluginId: 'cream-atelier-core',
    nameZh: '燕麥奶油模組布藝梳化',
    nameEn: 'Oatmeal Cream Modular Sofa',
    category: 'sofa',
    roomHint: 'living',
    dimensions: { width: 2.02, depth: 0.86, height: 0.76 },
    defaultColor: '#EAE2D8',
    swatches: [
      { id: 'oat', nameZh: '燕麥奶白', hex: '#EAE2D8', roughness: 0.92 },
      { id: 'linen', nameZh: '溫潤亞麻', hex: '#DFD4C5', roughness: 0.9 },
      { id: 'greige', nameZh: '暖奶咖灰', hex: '#C6B9A2', roughness: 0.88 },
    ],
    estimatedPriceHKD: [7800, 12800],
    sourceType: 'procedural',
    generatorKey: 'sofa_modular',
    descriptionZh: '還原參考圖低背寬座奶油布藝梳化，配焦糖赤陶點綴抱枕。',
    tags: ['奶油風', '客廳主位', '參考圖同款'],
  },
  {
    id: 'sofa-boucle-curved',
    pluginId: 'cream-atelier-core',
    nameZh: '法式弧形羊羔絨梳化',
    nameEn: 'Curved Cream Boucle Sofa',
    category: 'sofa',
    roomHint: 'living',
    dimensions: { width: 1.9, depth: 0.88, height: 0.75 },
    defaultColor: '#F3EDE4',
    swatches: [
      { id: 'ivory', nameZh: '象牙羊羔絨', hex: '#F3EDE4', roughness: 0.95 },
      { id: 'sand', nameZh: '暖沙米色', hex: '#E1D5C5', roughness: 0.92 },
    ],
    estimatedPriceHKD: [9200, 15500],
    sourceType: 'procedural',
    generatorKey: 'sofa_curved',
    descriptionZh: '柔和圓弧扶手與靠背，減輕 380 呎客廳線條壓迫感。',
    tags: ['羊羔絨', '圓角防撞'],
  },
  {
    id: 'sofa-oak-frame-2s',
    pluginId: 'nordic-oak-millwork',
    nameZh: '淺橡木框雙人小梳化',
    nameEn: 'Pale Oak Frame 2-Seater',
    category: 'sofa',
    roomHint: 'living',
    dimensions: { width: 1.62, depth: 0.8, height: 0.78 },
    defaultColor: '#E8DFD3',
    swatches: [
      { id: 'cream', nameZh: '米白棉麻', hex: '#E8DFD3', roughness: 0.9 },
      { id: 'caramel', nameZh: '焦糖暖杏', hex: '#D4B696', roughness: 0.88 },
    ],
    estimatedPriceHKD: [5800, 8800],
    sourceType: 'procedural',
    generatorKey: 'sofa_oak_frame',
    descriptionZh: '纖薄淺橡木實木框架，騰出更多客廳通道空間。',
    tags: ['省位', '原木奶油'],
  },

  // --- COFFEE TABLES ---
  {
    id: 'table-pedestal-greige',
    pluginId: 'cream-atelier-core',
    nameZh: '雕塑圓鼓柱腳茶几',
    nameEn: 'Sculptural Greige Pedestal Table',
    category: 'coffee_table',
    roomHint: 'living',
    dimensions: { width: 0.66, depth: 0.66, height: 0.44 },
    defaultColor: '#C6B9A2',
    swatches: [
      { id: 'greige', nameZh: '霧面奶咖灰', hex: '#C6B9A2', roughness: 0.48 },
      { id: 'alabaster', nameZh: '啞光奶油白', hex: '#EFE9E0', roughness: 0.42 },
      { id: 'oak', nameZh: '淺原木橡木', hex: '#D9BC96', roughness: 0.55 },
    ],
    estimatedPriceHKD: [1600, 3200],
    sourceType: 'procedural',
    generatorKey: 'table_pedestal',
    descriptionZh: '1:1 呼應參考圖前景的雕塑感圓鼓茶几，圓潤防碰。',
    tags: ['參考圖同款', '圓角'],
  },
  {
    id: 'table-oak-oval-lift',
    pluginId: 'nordic-oak-millwork',
    nameZh: '淺橡木橢圓雙用升降茶几',
    nameEn: 'Oval Lift-Top Dining Coffee Table',
    category: 'coffee_table',
    roomHint: 'living',
    dimensions: { width: 1.02, depth: 0.56, height: 0.44 },
    defaultColor: '#DFC39D',
    swatches: [
      { id: 'oak', nameZh: '淺白橡木', hex: '#DFC39D', roughness: 0.52 },
      { id: 'cream', nameZh: '奶白木面', hex: '#EFE7DC', roughness: 0.4 },
    ],
    estimatedPriceHKD: [2800, 4800],
    sourceType: 'procedural',
    generatorKey: 'table_oval_lift',
    descriptionZh: '日常為橢圓矮茶几，用餐或工作時可升起作雙人餐枱。',
    tags: ['多功能', '小戶型必備'],
  },
  {
    id: 'table-nesting-duo',
    pluginId: 'cream-atelier-core',
    nameZh: '雙層奶油岩板子母茶几',
    nameEn: 'Nesting Cream Sintered Tables',
    category: 'coffee_table',
    roomHint: 'living',
    dimensions: { width: 0.78, depth: 0.72, height: 0.42 },
    defaultColor: '#F2ECE3',
    swatches: [
      { id: 'cream', nameZh: '奶油岩板', hex: '#F2ECE3', roughness: 0.32 },
      { id: 'taupe', nameZh: '淺暖灰石', hex: '#D5CBC0', roughness: 0.36 },
    ],
    estimatedPriceHKD: [2200, 3900],
    sourceType: 'procedural',
    generatorKey: 'table_nesting',
    descriptionZh: '大小圓几可自由展開或重疊收納，彈性騰出客廳空間。',
    tags: ['靈活伸縮', '奶油岩板'],
  },

  // --- TV CONSOLES ---
  {
    id: 'tv-floating-rounded',
    pluginId: 'cream-atelier-core',
    nameZh: '圓角懸空奶油橡木電視櫃',
    nameEn: 'Rounded Floating Cream TV Console',
    category: 'tv_console',
    roomHint: 'living',
    dimensions: { width: 0.94, depth: 0.32, height: 0.3 },
    defaultColor: '#F4EFE8',
    swatches: [
      { id: 'cream-oak', nameZh: '奶白配淺橡木面', hex: '#F4EFE8', roughness: 0.35 },
      { id: 'all-oak', nameZh: '全淺橡木紋', hex: '#DEC19A', roughness: 0.55 },
    ],
    estimatedPriceHKD: [4500, 7800],
    sourceType: 'procedural',
    generatorKey: 'tv_floating_rounded',
    descriptionZh: '嵌入左右玻璃展示櫃中央 960mm 電視位之 R60 圓角懸浮地櫃，枱面齊平兩側下櫃線。',
    tags: ['參考圖同款', '懸空防撞'],
  },
  {
    id: 'tv-oak-slat-low',
    pluginId: 'cream-atelier-core',
    nameZh: '原木格柵落地矮電視櫃',
    nameEn: 'Slatted Oak Low TV Cabinet',
    category: 'tv_console',
    roomHint: 'living',
    dimensions: { width: 0.94, depth: 0.32, height: 0.4 },
    defaultColor: '#D6B68E',
    swatches: [
      { id: 'oak', nameZh: '天然白橡木', hex: '#D6B68E', roughness: 0.56 },
      { id: 'cream', nameZh: '暖奶白', hex: '#EFE8DC', roughness: 0.38 },
    ],
    estimatedPriceHKD: [4200, 6900],
    sourceType: 'procedural',
    generatorKey: 'tv_slatted_low',
    descriptionZh: '細密條子透氣門板，完美嵌入電視牆左右玻璃展示櫃中央，隱藏機頂盒與音響。',
    tags: ['透氣格柵', '大收納'],
  },

  // --- RUGS ---
  {
    id: 'rug-woven-oatmeal',
    pluginId: 'cream-atelier-core',
    nameZh: '燕麥色平織紋理大地毯',
    nameEn: 'Oatmeal Flatweave Area Rug',
    category: 'rug',
    roomHint: 'living',
    dimensions: { width: 1.85, depth: 1.32, height: 0.015 },
    defaultColor: '#E5DDD1',
    swatches: [
      { id: 'oatmeal', nameZh: '燕麥米白', hex: '#E5DDD1', roughness: 0.96 },
      { id: 'warm-sand', nameZh: '暖沙卡其', hex: '#D5C7B4', roughness: 0.96 },
    ],
    estimatedPriceHKD: [1200, 2600],
    sourceType: 'procedural',
    generatorKey: 'rug_rect',
    descriptionZh: '界定客廳核心區域，柔化腳感並平衡木地板色調。',
    tags: ['參考圖同款', '平織易打理'],
  },
  {
    id: 'rug-boucle-round',
    pluginId: 'cream-atelier-core',
    nameZh: '奶油圓形柔軟短絨地毯',
    nameEn: 'Round Cream Plush Rug',
    category: 'rug',
    roomHint: 'living',
    dimensions: { width: 1.5, depth: 1.5, height: 0.018 },
    defaultColor: '#EFE9DF',
    swatches: [
      { id: 'cream', nameZh: '純淨奶白', hex: '#EFE9DF', roughness: 0.98 },
      { id: 'beige', nameZh: '柔焦奶茶', hex: '#DFD2C2', roughness: 0.98 },
    ],
    estimatedPriceHKD: [980, 1980],
    sourceType: 'procedural',
    generatorKey: 'rug_round',
    descriptionZh: '圓形地毯與雕塑圓几上下呼應，視覺更顯輕盈。',
    tags: ['圓形軟裝'],
  },

  // --- BEDS ---
  {
    id: 'bed-master-platform',
    pluginId: 'cream-atelier-core',
    nameZh: '4呎半奶油儲物地台雙人床',
    nameEn: '4.5ft Cream Storage Platform Bed',
    category: 'bed',
    roomHint: 'master',
    dimensions: { width: 1.4, depth: 1.86, height: 0.92 },
    defaultColor: '#EAE2D6',
    swatches: [
      { id: 'cream', nameZh: '奶白床品配原木床架', hex: '#EAE2D6', roughness: 0.9 },
      { id: 'linen', nameZh: '暖杏亞麻', hex: '#DFD2C0', roughness: 0.9 },
    ],
    estimatedPriceHKD: [9800, 16500],
    sourceType: 'procedural',
    generatorKey: 'bed_platform_master',
    descriptionZh: '專為 304 室主人房 2,875×2,085mm 尺寸訂製，油壓儲物不阻 W1 窗台。',
    tags: ['主人房', '地台儲物'],
  },
  {
    id: 'bed-master-upholstered',
    pluginId: 'cream-atelier-core',
    nameZh: '雲朵軟包奶油雙人床',
    nameEn: 'Cloud Upholstered Cream Bed',
    category: 'bed',
    roomHint: 'master',
    dimensions: { width: 1.44, depth: 1.9, height: 0.98 },
    defaultColor: '#F1EBE2',
    swatches: [
      { id: 'cloud', nameZh: '雲朵米白', hex: '#F1EBE2', roughness: 0.94 },
      { id: 'mocha', nameZh: '淺奶咖', hex: '#D4C6B4', roughness: 0.92 },
    ],
    estimatedPriceHKD: [8500, 14000],
    sourceType: 'procedural',
    generatorKey: 'bed_cloud_master',
    descriptionZh: '圓潤蓬鬆布藝床頭靠包，柔和治癒睡前時光。',
    tags: ['主人房', '雲朵軟包'],
  },
  {
    id: 'bed-single-storage',
    pluginId: 'cream-atelier-core',
    nameZh: '3呎抽屜儲物單人床',
    nameEn: '3ft Drawer Storage Single Bed',
    category: 'bed',
    roomHint: 'single',
    dimensions: { width: 0.94, depth: 1.86, height: 0.84 },
    defaultColor: '#ECE5DA',
    swatches: [
      { id: 'cream', nameZh: '溫潤奶白', hex: '#ECE5DA', roughness: 0.88 },
      { id: 'oak', nameZh: '淺白橡木', hex: '#DFC39D', roughness: 0.6 },
    ],
    estimatedPriceHKD: [5200, 8800],
    sourceType: 'procedural',
    generatorKey: 'bed_single_storage',
    descriptionZh: '附三組大容量床底抽屜，完美貼合單人房 W2 窗邊尺度。',
    tags: ['單人房', '抽屜儲物'],
  },
  {
    id: 'bed-single-oak-daybed',
    pluginId: 'nordic-oak-millwork',
    nameZh: '淺橡木三面圍邊單人臥榻床',
    nameEn: 'Pale Oak Daybed Single',
    category: 'bed',
    roomHint: 'single',
    dimensions: { width: 0.94, depth: 1.86, height: 0.78 },
    defaultColor: '#D9BC96',
    swatches: [
      { id: 'oak', nameZh: '淺原木橡木', hex: '#D9BC96', roughness: 0.56 },
      { id: 'cream', nameZh: '奶油漆面', hex: '#F2ECE4', roughness: 0.4 },
    ],
    estimatedPriceHKD: [4800, 7900],
    sourceType: 'procedural',
    generatorKey: 'bed_single_daybed',
    descriptionZh: '日間可作讀書小憩梳化床，配合長虹玻璃趟門放大客廳感。',
    tags: ['單人房', '梳化床兩用'],
  },

  // --- WARDROBES ---
  {
    id: 'wardrobe-cream-flush',
    pluginId: 'cream-atelier-core',
    nameZh: '到頂無拉手奶油衣櫃',
    nameEn: 'Full-Height Handleless Cream Wardrobe',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.62, depth: 0.54, height: 2.42 },
    defaultColor: '#F4EFE8',
    swatches: [
      { id: 'cream', nameZh: '膚感啞光奶白', hex: '#F4EFE8', roughness: 0.35 },
      { id: 'greige', nameZh: '淺暖灰白', hex: '#E3DCD2', roughness: 0.38 },
    ],
    estimatedPriceHKD: [14000, 22000],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_flush',
    descriptionZh: '45° 免拉手平齊門板配內嵌淺橡木開放格，視覺極簡零壓迫。',
    tags: ['主人房', '到頂訂造'],
  },
  {
    id: 'wardrobe-oak-reeded',
    pluginId: 'cream-atelier-core',
    nameZh: '薄身奶油長虹玻璃衣櫃',
    nameEn: 'Slim Reeded-Glass Cream Wardrobe',
    category: 'wardrobe',
    roomHint: 'single',
    dimensions: { width: 1.0, depth: 0.48, height: 2.38 },
    defaultColor: '#EFE9E0',
    swatches: [
      { id: 'cream', nameZh: '奶白配長虹玻璃', hex: '#EFE9E0', roughness: 0.36 },
      { id: 'oak', nameZh: '淺橡木框', hex: '#D8B992', roughness: 0.52 },
    ],
    estimatedPriceHKD: [9500, 15000],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_reeded',
    descriptionZh: '480mm 纖薄櫃深，內置 3000K 感應衣通燈帶，小睡房首選。',
    tags: ['單人房', '薄身省位'],
  },

  // --- DESK & CHAIR & NIGHTSTAND ---
  {
    id: 'desk-floating-oak',
    pluginId: 'cream-atelier-core',
    nameZh: '極簡淺橡木懸浮書枱',
    nameEn: 'Minimalist Pale Oak Desk',
    category: 'desk_chair',
    roomHint: 'single',
    dimensions: { width: 1.0, depth: 0.46, height: 0.75 },
    defaultColor: '#DFC39D',
    swatches: [
      { id: 'oak', nameZh: '淺原木橡木', hex: '#DFC39D', roughness: 0.54 },
      { id: 'cream', nameZh: '奶白烤漆', hex: '#F3EDE4', roughness: 0.38 },
    ],
    estimatedPriceHKD: [2400, 4200],
    sourceType: 'procedural',
    generatorKey: 'desk_oak',
    descriptionZh: '460mm 精巧書枱附隱藏走線槽與單抽屜，適合單人房學習工作。',
    tags: ['單人房', '書房'],
  },
  {
    id: 'chair-boucle-cream',
    pluginId: 'cream-atelier-core',
    nameZh: '奶油羊羔絨弧背書椅',
    nameEn: 'Cream Boucle Accent Chair',
    category: 'desk_chair',
    roomHint: 'single',
    dimensions: { width: 0.5, depth: 0.5, height: 0.78 },
    defaultColor: '#EFE9E1',
    swatches: [
      { id: 'boucle', nameZh: '奶白羊羔絨', hex: '#EFE9E1', roughness: 0.94 },
      { id: 'caramel', nameZh: '焦糖絨面', hex: '#A4643E', roughness: 0.88 },
    ],
    estimatedPriceHKD: [1100, 2200],
    sourceType: 'procedural',
    generatorKey: 'chair_boucle',
    descriptionZh: '圓潤環抱靠背配淺橡木圓腳，可作書椅或餐椅。',
    tags: ['單人房', '百搭座椅'],
  },
  {
    id: 'nightstand-rounded-oak',
    pluginId: 'cream-atelier-core',
    nameZh: '圓角奶油橡木床頭几',
    nameEn: 'Rounded Cream Nightstand',
    category: 'desk_chair',
    roomHint: 'master',
    dimensions: { width: 0.4, depth: 0.36, height: 0.48 },
    defaultColor: '#F3EDE4',
    swatches: [
      { id: 'cream', nameZh: '奶白配橡木', hex: '#F3EDE4', roughness: 0.38 },
      { id: 'oak', nameZh: '全淺橡木', hex: '#D9BC96', roughness: 0.55 },
    ],
    estimatedPriceHKD: [1200, 2100],
    sourceType: 'procedural',
    generatorKey: 'nightstand_rounded',
    descriptionZh: '小巧雙層圓角床頭櫃，預留無線充電及閱讀小燈空間。',
    tags: ['主人房', '圓角'],
  },

  // --- DINING ---
  {
    id: 'dining-foldable-cream',
    pluginId: 'nordic-oak-millwork',
    nameZh: '奶油淺橡木折疊餐枱組',
    nameEn: 'Foldable Cream Oak Dining Table',
    category: 'dining',
    roomHint: 'living',
    dimensions: { width: 0.9, depth: 0.68, height: 0.75 },
    defaultColor: '#E5CFAF',
    swatches: [
      { id: 'oak', nameZh: '淺原木橡木', hex: '#E5CFAF', roughness: 0.5 },
      { id: 'cream', nameZh: '奶白岩板面', hex: '#F4EFE8', roughness: 0.32 },
    ],
    estimatedPriceHKD: [3200, 5600],
    sourceType: 'procedural',
    generatorKey: 'dining_foldable',
    descriptionZh: '可展開容納 3–4 人用餐，平時收窄貼牆不佔客廳動線。',
    tags: ['客飯廳', '折疊省位'],
  },

  // --- LIGHTING & DECOR ---
  {
    id: 'lamp-arc-cream',
    pluginId: 'cream-atelier-core',
    nameZh: '百褶奶油落地氛圍燈',
    nameEn: 'Pleated Cream Floor Lamp',
    category: 'lighting',
    roomHint: 'living',
    dimensions: { width: 0.4, depth: 0.4, height: 1.56 },
    defaultColor: '#F6EFE4',
    swatches: [
      { id: 'warm', nameZh: '3000K 暖奶百褶', hex: '#F6EFE4', roughness: 0.8 },
      { id: 'linen', nameZh: '亞麻米色', hex: '#E4D6C4', roughness: 0.85 },
    ],
    estimatedPriceHKD: [850, 1800],
    sourceType: 'procedural',
    generatorKey: 'lamp_floor_pleated',
    descriptionZh: '溫潤 3000K 柔和漫射落地燈，夜間營造極致治癒奶油氛圍。',
    tags: ['3000K 暖光', '氛圍燈'],
  },
  {
    id: 'plant-olive-pot',
    pluginId: 'nordic-oak-millwork',
    nameZh: '北歐橄欖樹奶油陶盆',
    nameEn: 'Indoor Olive Tree in Cream Pot',
    category: 'decor',
    roomHint: 'living',
    dimensions: { width: 0.42, depth: 0.42, height: 1.38 },
    defaultColor: '#7C8E6B',
    swatches: [
      { id: 'olive', nameZh: '灰綠橄欖葉', hex: '#7C8E6B', roughness: 0.82 },
      { id: 'sage', nameZh: '淺鼠尾草綠', hex: '#94A484', roughness: 0.82 },
    ],
    estimatedPriceHKD: [650, 1450],
    sourceType: 'procedural',
    generatorKey: 'plant_olive',
    descriptionZh: '低飽和灰綠植栽搭配啞光奶油陶盆，為全屋注入自然生機。',
    tags: ['綠植軟裝', '低飽和'],
  },
  // --- L-SHAPE SOFAS (plugin-l-sofas) ---
  {
    id: 'sofa-cream-l-left',
    pluginId: 'plugin-l-sofas',
    nameZh: '左位轉角 L 型奶油布藝梳化',
    nameEn: 'Cream L-Shape Sofa (Left)',
    category: 'sofa',
    roomHint: 'living',
    dimensions: { width: 2.15, depth: 1.42, height: 0.76 },
    defaultColor: '#EAE2D8',
    swatches: [
      { id: 'oat', nameZh: '燕麥奶白', hex: '#EAE2D8', roughness: 0.92 },
      { id: 'linen', nameZh: '溫潤亞麻', hex: '#DFD4C5', roughness: 0.9 },
    ],
    estimatedPriceHKD: [9800, 15800],
    sourceType: 'procedural',
    generatorKey: 'sofa_l_left',
    descriptionZh: '左側轉角 L 型寬座奶油布藝梳化，客廳預設推薦主位。',
    tags: ['L型梳化', '客廳主位'],
  },
  {
    id: 'sofa-cream-l-right',
    pluginId: 'plugin-l-sofas',
    nameZh: '右位轉角 L 型奶油布藝梳化',
    nameEn: 'Cream L-Shape Sofa (Right)',
    category: 'sofa',
    roomHint: 'living',
    dimensions: { width: 2.15, depth: 1.42, height: 0.76 },
    defaultColor: '#EAE2D8',
    swatches: [
      { id: 'oat', nameZh: '燕麥奶白', hex: '#EAE2D8', roughness: 0.92 },
    ],
    estimatedPriceHKD: [9800, 15800],
    sourceType: 'procedural',
    generatorKey: 'sofa_l_right',
    descriptionZh: '右側轉角 L 型寬座奶油布藝梳化。',
    tags: ['L型梳化'],
  },
  {
    id: 'sofa-oak-l-corner',
    pluginId: 'plugin-l-sofas',
    nameZh: '淺橡木框 L 型轉角布藝梳化',
    nameEn: 'Oak Frame L-Corner Sofa',
    category: 'sofa',
    roomHint: 'living',
    dimensions: { width: 2.08, depth: 1.38, height: 0.77 },
    defaultColor: '#DFC39D',
    swatches: [
      { id: 'oak', nameZh: '淺白橡木', hex: '#DFC39D', roughness: 0.52 },
    ],
    estimatedPriceHKD: [11200, 17500],
    sourceType: 'procedural',
    generatorKey: 'sofa_oak_l_corner',
    descriptionZh: '淺橡木實木底框 L 型轉角梳化，自然溫馨。',
    tags: ['原木奶油', 'L型梳化'],
  },

  // --- WARDROBES & HANGING SYSTEMS (plugin-wardrobes) ---
  {
    id: 'wardrobe-cream-3door',
    pluginId: 'plugin-wardrobes',
    nameZh: '到頂三門奶油衣櫃',
    nameEn: '3-Door Floor-to-Ceiling Wardrobe',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.5, depth: 0.58, height: 2.48 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白烤漆', hex: '#F4EFE8', roughness: 0.38 }],
    estimatedPriceHKD: [6800, 10500],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_flush',
    descriptionZh: '到頂平整三門奶油衣櫃，收納量極大。',
    tags: ['到頂衣櫃', '收納'],
  },
  {
    id: 'wardrobe-reeded-glass',
    pluginId: 'plugin-wardrobes',
    nameZh: '長虹玻璃高級衣櫃',
    nameEn: 'Reeded Glass Wardrobe',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.2, depth: 0.58, height: 2.48 },
    defaultColor: '#EAE5DE',
    swatches: [{ id: 'glass', nameZh: '長虹玻璃', hex: '#EAE5DE', roughness: 0.2 }],
    estimatedPriceHKD: [7500, 11800],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_glass',
    descriptionZh: '透光長虹玻璃門板衣櫃，兼具展示與私密性。',
    tags: ['長虹玻璃', '輕奢'],
  },
  {
    id: 'wardrobe-top-hanging',
    pluginId: 'plugin-wardrobes',
    nameZh: '頂部吊櫃連雙門奶油衣櫃',
    nameEn: 'Overhead Cabinet & 2-Door Wardrobe',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.2, depth: 0.58, height: 2.5 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白', hex: '#F4EFE8', roughness: 0.38 }],
    estimatedPriceHKD: [7200, 11000],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_top_hanging',
    descriptionZh: '充分利用 2.52m 淨高之頂部吊櫃組合衣櫃。',
    tags: ['頂部吊櫃', '到頂收納'],
  },
  {
    id: 'wardrobe-c-shape-hanging',
    pluginId: 'plugin-wardrobes',
    nameZh: 'C 字形中空吊櫃衣櫃・暖光展示格',
    nameEn: 'C-Shape Hanging Wardrobe with Backlit Niche',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.5, depth: 0.58, height: 2.5 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白橡木', hex: '#F4EFE8', roughness: 0.38 }],
    estimatedPriceHKD: [8800, 13800],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_c_shape',
    descriptionZh: 'C 字形中空設計配 3000K 暖光展示格，主人房預設推薦！',
    tags: ['主人房預設', '中空展示格', '3000K燈光'],
  },
  {
    id: 'wardrobe-bridge-overhead',
    pluginId: 'plugin-wardrobes',
    nameZh: '凹字形床頭橋式吊櫃連雙側衣櫃',
    nameEn: 'Bridge Overhead Bedside Wardrobe System',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 2.15, depth: 0.56, height: 2.5 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白', hex: '#F4EFE8', roughness: 0.38 }],
    estimatedPriceHKD: [12500, 18500],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_bridge',
    descriptionZh: '完美包圍床頭的橋式吊櫃與雙側衣櫃組合。',
    tags: ['床頭橋櫃', '全屋收納'],
  },
  {
    id: 'wardrobe-l-corner-hanging',
    pluginId: 'plugin-wardrobes',
    nameZh: 'L 型轉角衣櫃連頂部吊櫃',
    nameEn: 'L-Corner Wardrobe with Top Cabinets',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.45, depth: 1.15, height: 2.5 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白', hex: '#F4EFE8', roughness: 0.38 }],
    estimatedPriceHKD: [13500, 19800],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_l_corner',
    descriptionZh: '高效利用臥室拐角空間的 L 型轉角衣櫃。',
    tags: ['轉角衣櫃', '空間極大化'],
  },
  {
    id: 'wardrobe-sliding-overhead',
    pluginId: 'plugin-wardrobes',
    nameZh: '推拉趟門省位衣櫃・配頂吊櫃',
    nameEn: 'Sliding Door Wardrobe with Top Cabinets',
    category: 'wardrobe',
    roomHint: 'master',
    dimensions: { width: 1.4, depth: 0.58, height: 2.5 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白', hex: '#F4EFE8', roughness: 0.38 }],
    estimatedPriceHKD: [8200, 12500],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_sliding',
    descriptionZh: '趟門設計不佔通道開合空間，極適合小戶型。',
    tags: ['趟門衣櫃', '省位'],
  },
  {
    id: 'wardrobe-helper-slim',
    pluginId: 'plugin-wardrobes',
    nameZh: '工人房窄身到頂儲物衣櫃',
    nameEn: 'Helper Room Slim Full-Height Wardrobe',
    category: 'wardrobe',
    roomHint: 'helper',
    dimensions: { width: 0.6, depth: 0.48, height: 2.4 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白', hex: '#F4EFE8', roughness: 0.42 }],
    estimatedPriceHKD: [3500, 5500],
    sourceType: 'procedural',
    generatorKey: 'wardrobe_helper_slim',
    descriptionZh: '專為工人房定制的 600mm 窄身到頂衣櫃。',
    tags: ['工人房', '窄身收納'],
  },

  // --- MASTER VANITY & PC WORKSTATIONS (plugin-vanity-pc) ---
  {
    id: 'vanity-floating-legless',
    pluginId: 'plugin-vanity-pc',
    nameZh: '主人房無腳懸空奶油梳妝台・配 3000K 燈鏡',
    nameEn: 'Master Legless Floating Vanity with LED Mirror',
    category: 'vanity',
    roomHint: 'master',
    dimensions: { width: 1.38, depth: 0.38, height: 0.78 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶油白', hex: '#F4EFE8', roughness: 0.38 }],
    estimatedPriceHKD: [3800, 6200],
    sourceType: 'procedural',
    generatorKey: 'vanity_floating_legless',
    descriptionZh: '無腳懸空設計便於地面清潔，附 3000K 柔光圓形化妝燈鏡。主人房預設推薦！',
    tags: ['主人房預設', '無腳懸空', '3000K燈鏡'],
  },
  {
    id: 'vanity-pc-flip-floating',
    pluginId: 'plugin-vanity-pc',
    nameZh: '無腳懸空翻蓋梳妝×電腦兩用台',
    nameEn: 'Flip-Top Vanity & PC Dual-Purpose Desk',
    category: 'desk',
    roomHint: 'master',
    dimensions: { width: 0.9, depth: 0.45, height: 0.82 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白', hex: '#F4EFE8', roughness: 0.38 }],
    estimatedPriceHKD: [2800, 4800],
    sourceType: 'procedural',
    generatorKey: 'vanity_pc_flip',
    descriptionZh: '掀開即變梳妝台，合上即為筆電辦公台的雙用設計。',
    tags: ['兩用台', '懸空省位'],
  },
  {
    id: 'ottoman-tuck-boucle',
    pluginId: 'plugin-vanity-pc',
    nameZh: '可收納奶油羊羔絨圓形梳妝凳',
    nameEn: 'Storage Boucle Vanity Ottoman',
    category: 'chair',
    roomHint: 'master',
    dimensions: { width: 0.43, depth: 0.43, height: 0.36 },
    defaultColor: '#F3EDE4',
    swatches: [{ id: 'boucle', nameZh: '羊羔絨', hex: '#F3EDE4', roughness: 0.94 }],
    estimatedPriceHKD: [780, 1400],
    sourceType: 'procedural',
    generatorKey: 'ottoman_tuck',
    descriptionZh: '可完全收入梳妝台底部的羊羔絨收納圓凳。',
    tags: ['梳妝凳', '收納'],
  },
  {
    id: 'desk-pc-workstation',
    pluginId: 'plugin-vanity-pc',
    nameZh: '1200mm 奶油原木旗艦電腦工作台・連寬屏顯示器',
    nameEn: '1200mm Cream Oak PC Workstation with Monitor',
    category: 'desk',
    roomHint: 'single',
    dimensions: { width: 1.2, depth: 0.58, height: 1.28 },
    defaultColor: '#DFC39D',
    swatches: [{ id: 'oak', nameZh: '淺橡木', hex: '#DFC39D', roughness: 0.52 }],
    estimatedPriceHKD: [4500, 7800],
    sourceType: 'procedural',
    generatorKey: 'desk_pc_workstation',
    descriptionZh: '單人房旗艦級 1200mm 電腦工作台，配備寬屏顯示器與走線槽。單人房預設推薦！',
    tags: ['單人房預設', '電腦工作台', '寬屏顯示器'],
  },
  {
    id: 'desk-pc-compact-floating',
    pluginId: 'plugin-vanity-pc',
    nameZh: '900mm 窄身懸空電腦台',
    nameEn: '900mm Compact Floating PC Desk',
    category: 'desk',
    roomHint: 'living',
    dimensions: { width: 0.9, depth: 0.48, height: 1.22 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白', hex: '#F4EFE8', roughness: 0.38 }],
    estimatedPriceHKD: [2200, 3900],
    sourceType: 'procedural',
    generatorKey: 'desk_pc_compact',
    descriptionZh: '客廳或次臥通用的 900mm 窄身懸空電腦工作台。',
    tags: ['窄身電腦台', '懸空'],
  },
  {
    id: 'desk-pc-l-corner',
    pluginId: 'plugin-vanity-pc',
    nameZh: 'L 型雙屏原木電腦書台',
    nameEn: 'L-Shape Dual-Screen Oak Computer Desk',
    category: 'desk',
    roomHint: 'single',
    dimensions: { width: 1.3, depth: 0.95, height: 1.26 },
    defaultColor: '#DFC39D',
    swatches: [{ id: 'oak', nameZh: '淺橡木', hex: '#DFC39D', roughness: 0.52 }],
    estimatedPriceHKD: [5200, 8800],
    sourceType: 'procedural',
    generatorKey: 'desk_pc_l_corner',
    descriptionZh: '適合專業電競或雙屏剪片辦公的 L 型轉角電腦書台。',
    tags: ['L型書台', '雙屏辦公'],
  },
  {
    id: 'chair-ergo-cream',
    pluginId: 'plugin-vanity-pc',
    nameZh: '奶油人體工學電腦椅',
    nameEn: 'Cream Ergonomic Office Chair',
    category: 'chair',
    roomHint: 'single',
    dimensions: { width: 0.58, depth: 0.58, height: 0.98 },
    defaultColor: '#EAE5DE',
    swatches: [{ id: 'cream', nameZh: '奶白網布', hex: '#EAE5DE', roughness: 0.45 }],
    estimatedPriceHKD: [1800, 3500],
    sourceType: 'procedural',
    generatorKey: 'chair_ergo',
    descriptionZh: '長時間辦公不腰痛的奶油色人體工學電腦椅。單人房預設推薦！',
    tags: ['單人房預設', '人體工學椅'],
  },

  // --- MOVABLE HELPER MODULAR FURNITURE (plugin-helper-modular) ---
  {
    id: 'helper-bed-storage',
    pluginId: 'plugin-helper-modular',
    nameZh: '方案 A 450mm 儲物單人床',
    nameEn: 'Helper Storage Bed (Option A)',
    category: 'helper',
    roomHint: 'helper',
    dimensions: { width: 0.92, depth: 1.88, height: 0.72 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白橡木', hex: '#F4EFE8', roughness: 0.42 }],
    estimatedPriceHKD: [3200, 5200],
    sourceType: 'procedural',
    generatorKey: 'helper_bed_storage',
    descriptionZh: '方案 A 專用 450mm 高儲物單人床。完全可移動、旋轉與自定義。',
    tags: ['工人房方案A', '儲物單人床', '可移動'],
  },
  {
    id: 'helper-loft-bed-unit',
    pluginId: 'plugin-helper-modular',
    nameZh: '方案 B 閣樓上床連爬梯及護欄組合',
    nameEn: 'Helper Loft Bed Unit with Ladder (Option B)',
    category: 'helper',
    roomHint: 'helper',
    dimensions: { width: 1.04, depth: 1.95, height: 2.15 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'oak', nameZh: '淺橡木', hex: '#DEC19A', roughness: 0.48 }],
    estimatedPriceHKD: [7800, 12500],
    sourceType: 'procedural',
    generatorKey: 'helper_loft_bed',
    descriptionZh: '方案 B 專用閣樓上床連直梯及圓弧護欄。完全可移動、旋轉與自定義。',
    tags: ['工人房方案B', '閣樓床', '可移動'],
  },
  {
    id: 'helper-pantry-backlit',
    pluginId: 'plugin-helper-modular',
    nameZh: '方案 B 下層 3000K 背光儲物架櫃',
    nameEn: 'Helper Lower Backlit Pantry Cabinet (Option B)',
    category: 'helper',
    roomHint: 'helper',
    dimensions: { width: 0.82, depth: 0.42, height: 1.42 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶油白', hex: '#F4EFE8', roughness: 0.42 }],
    estimatedPriceHKD: [2800, 4500],
    sourceType: 'procedural',
    generatorKey: 'helper_pantry_backlit',
    descriptionZh: '方案 B 下層發光茶水收納架櫃連 3000K 燈帶。',
    tags: ['工人房方案B', '茶水櫃', '3000K燈光'],
  },
  {
    id: 'helper-entry-bunny-shoe',
    pluginId: 'plugin-helper-modular',
    nameZh: '玄關奶油鞋櫃連原木兔仔展示格',
    nameEn: 'Entryway Bunny Shoe Cabinet with Niche',
    category: 'helper',
    roomHint: 'helper',
    dimensions: { width: 0.42, depth: 0.36, height: 2.15 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'cream', nameZh: '奶白', hex: '#F4EFE8', roughness: 0.42 }],
    estimatedPriceHKD: [3200, 5200],
    sourceType: 'procedural',
    generatorKey: 'helper_bunny_shoe',
    descriptionZh: '玄關處精緻奶油鞋櫃，含兔仔展示格與暖光燈。',
    tags: ['玄關鞋櫃', '兔仔展示格'],
  },
  {
    id: 'helper-coffee-bar',
    pluginId: 'plugin-helper-modular',
    nameZh: '原木咖啡吧餐邊櫃・連意式咖啡機',
    nameEn: 'Oak Coffee Bar Cabinet with Espresso Machine',
    category: 'helper',
    roomHint: 'helper',
    dimensions: { width: 0.86, depth: 0.42, height: 2.15 },
    defaultColor: '#F4EFE8',
    swatches: [{ id: 'oak', nameZh: '淺橡木', hex: '#DEC19A', roughness: 0.48 }],
    estimatedPriceHKD: [3900, 6500],
    sourceType: 'procedural',
    generatorKey: 'helper_coffee_bar',
    descriptionZh: '客廳廊道旁的精緻咖啡吧餐邊櫃，附意式咖啡機。',
    tags: ['咖啡吧', '餐邊櫃'],
  },
];

export const HELPER_OPTION_A_FURNITURE: FurnitureInstance[] = [
  {
    instanceId: 'inst-helper-bed-a',
    catalogId: 'helper-bed-storage',
    roomId: 'helper',
    position: [5.68, 0, 3.55],
    rotationY: 0,
    colorHex: '#F4EFE8',
    presetGroup: 'helper-optionA',
  },
  {
    instanceId: 'inst-helper-coffee-bar',
    catalogId: 'helper-coffee-bar',
    roomId: 'helper',
    position: [4.86, 0, 3.88],
    rotationY: -Math.PI / 2,
    colorHex: '#F4EFE8',
    presetGroup: 'helper-optionA',
  },
  {
    instanceId: 'inst-helper-bunny-shoe',
    catalogId: 'helper-entry-bunny-shoe',
    roomId: 'helper',
    position: [4.86, 0, 2.56],
    rotationY: Math.PI,
    colorHex: '#F4EFE8',
    presetGroup: 'helper-optionA',
  },
];

export const HELPER_OPTION_B_FURNITURE: FurnitureInstance[] = [
  {
    instanceId: 'inst-helper-loft-b',
    catalogId: 'helper-loft-bed-unit',
    roomId: 'helper',
    position: [5.63, 0, 3.50],
    rotationY: Math.PI,
    colorHex: '#F4EFE8',
    presetGroup: 'helper-optionB',
  },
  {
    instanceId: 'inst-helper-pantry-b',
    catalogId: 'helper-pantry-backlit',
    roomId: 'helper',
    position: [5.52, 0, 3.16],
    rotationY: -Math.PI / 2,
    colorHex: '#F4EFE8',
    presetGroup: 'helper-optionB',
  },
  {
    instanceId: 'inst-helper-coffee-bar-b',
    catalogId: 'helper-coffee-bar',
    roomId: 'helper',
    position: [4.86, 0, 3.92],
    rotationY: -Math.PI / 2,
    colorHex: '#F4EFE8',
    presetGroup: 'helper-optionB',
  },
  {
    instanceId: 'inst-helper-bunny-shoe-b',
    catalogId: 'helper-entry-bunny-shoe',
    roomId: 'helper',
    position: [4.88, 0, 2.58],
    rotationY: Math.PI,
    colorHex: '#F4EFE8',
    presetGroup: 'helper-optionB',
  },
];

export const INITIAL_FURNITURE: FurnitureInstance[] = [
  // Living Room (X: 2.10..5.065, Z: 2.085..4.525)
  {
    instanceId: 'inst-sofa-main',
    catalogId: 'sofa-cream-l-left',
    roomId: 'living',
    position: [3.45, 0, 3.70],
    rotationY: Math.PI,
    colorHex: '#EAE2D8',
  },
  {
    instanceId: 'inst-rug-living',
    catalogId: 'rug-woven-oatmeal',
    roomId: 'living',
    position: [3.55, 0, 3.28],
    rotationY: 0,
    colorHex: '#E5DDD1',
  },
  {
    instanceId: 'inst-coffee-table',
    catalogId: 'table-pedestal-greige',
    roomId: 'living',
    position: [3.55, 0, 3.16],
    rotationY: 0,
    colorHex: '#C6B9A2',
  },
  {
    instanceId: 'inst-tv-console',
    catalogId: 'tv-floating-rounded',
    roomId: 'living',
    position: [
      TV_WALL_MILLWORK.centerTvBay.centerX,
      TV_WALL_MILLWORK.centerTvBay.consoleBaseY,
      TV_WALL_MILLWORK.centerTvBay.consoleCenterZ,
    ],
    rotationY: 0,
    colorHex: '#F4EFE8',
  },
  {
    instanceId: 'inst-floor-lamp',
    catalogId: 'lamp-arc-cream',
    roomId: 'living',
    position: [2.36, 0, 4.22],
    rotationY: 0.5,
    colorHex: '#F6EFE4',
  },
  {
    instanceId: 'inst-olive-plant',
    catalogId: 'plant-olive-pot',
    roomId: 'living',
    position: [4.46, 0, 4.28],
    rotationY: 0,
    colorHex: '#7C8E6B',
  },

  // Master Bedroom (X: 0..2.875, Z: 0..2.085)
  {
    instanceId: 'inst-master-bed',
    catalogId: 'bed-master-platform',
    roomId: 'master',
    position: [0.98, 0, 0.72],
    rotationY: Math.PI / 2,
    colorHex: '#EAE2D6',
  },
  {
    instanceId: 'inst-master-wardrobe',
    catalogId: 'wardrobe-c-shape-hanging',
    roomId: 'master',
    position: [2.58, 0, 0.88],
    rotationY: -Math.PI / 2,
    colorHex: '#F4EFE8',
  },
  {
    instanceId: 'inst-master-vanity',
    catalogId: 'vanity-floating-legless',
    roomId: 'master',
    position: [1.32, 0, 1.81],
    rotationY: Math.PI,
    colorHex: '#F4EFE8',
  },
  {
    instanceId: 'inst-master-ottoman',
    catalogId: 'ottoman-tuck-boucle',
    roomId: 'master',
    position: [1.32, 0, 1.70],
    rotationY: Math.PI,
    colorHex: '#F3EDE4',
  },
  {
    instanceId: 'inst-master-nightstand',
    catalogId: 'nightstand-rounded-oak',
    roomId: 'master',
    position: [0.24, 0, 1.74],
    rotationY: 0,
    colorHex: '#F3EDE4',
  },

  // Single Bedroom (X: 0..2.10, Z: 2.085..4.525)
  {
    instanceId: 'inst-single-bed',
    catalogId: 'bed-single-storage',
    roomId: 'single',
    position: [1.02, 0, 3.98],
    rotationY: Math.PI / 2,
    colorHex: '#ECE5DA',
  },
  {
    instanceId: 'inst-single-desk',
    catalogId: 'desk-pc-workstation',
    roomId: 'single',
    position: [0.65, 0, 2.36],
    rotationY: 0,
    colorHex: '#DFC39D',
  },
  {
    instanceId: 'inst-single-chair',
    catalogId: 'chair-ergo-cream',
    roomId: 'single',
    position: [0.65, 0, 2.88],
    rotationY: Math.PI,
    colorHex: '#EAE5DE',
  },
  {
    instanceId: 'inst-single-nightstand',
    catalogId: 'nightstand-rounded-oak',
    roomId: 'single',
    position: [1.74, 0, 3.26],
    rotationY: -Math.PI / 2,
    colorHex: '#F3EDE4',
  },

  ...HELPER_OPTION_A_FURNITURE,
];

/**
 * Clamp a furniture item's (x, z) position against the immutable Framing Plan
 * outer envelope, Concrete VBK wet zones, main entrance door clearance, and
 * structural walls so furniture can glide smoothly along walls without penetrating them.
 */
export function clampFurniturePosition(
  targetX: number,
  targetZ: number,
  width: number,
  depth: number,
  rotationY: number,
  isRug = false
): { x: number; z: number; blockedBy: string | null } {
  const absCos = Math.abs(Math.cos(rotationY));
  const absSin = Math.abs(Math.sin(rotationY));
  const halfX = (absCos * width + absSin * depth) * 0.5;
  const halfZ = (absSin * width + absCos * depth) * 0.5;

  const pad = Math.max(0.02, SURVEY.plasterM + 0.005);
  let x = Math.max(FRAMING_PLAN.envelope.minX + pad + halfX, Math.min(FRAMING_PLAN.envelope.maxX - pad - halfX, targetX));
  let z = Math.max(FRAMING_PLAN.envelope.hallMinZ + pad + halfZ, Math.min(FRAMING_PLAN.envelope.hallMaxZ - pad - halfZ, targetZ));
  let blockedBy: string | null = null;

  if (x !== targetX || z !== targetZ) {
    blockedBy = 'Framing Plan 外牆／主力結構牆（不可改動）';
  }

  // Rugs sit flat on the floor and only collide with structural/VBK/helper blocks
  const colliders = FRAMING_PLAN.staticColliders;
  for (let pass = 0; pass < 2; pass++) {
    for (const col of colliders) {
      if (isRug && col.category === 'door_swing_clearance') continue;
      if (col.category === 'structural_wall') continue; // Already handled by outer envelope clamp

      const fMinX = x - halfX;
      const fMaxX = x + halfX;
      const fMinZ = z - halfZ;
      const fMaxZ = z + halfZ;

      const overlapX = Math.min(fMaxX, col.maxX) - Math.max(fMinX, col.minX);
      const overlapZ = Math.min(fMaxZ, col.maxZ) - Math.max(fMinZ, col.minZ);

      if (overlapX > 0.001 && overlapZ > 0.001) {
        if (overlapX < overlapZ) {
          const centerColX = (col.minX + col.maxX) * 0.5;
          x += x < centerColX ? -(overlapX + 0.002) : overlapX + 0.002;
        } else {
          const centerColZ = (col.minZ + col.maxZ) * 0.5;
          z += z < centerColZ ? -(overlapZ + 0.002) : overlapZ + 0.002;
        }
        if (col.locked) {
          blockedBy = col.label ?? 'Framing Plan 結構鎖定區';
        }
      }
    }
    // Re-clamp outer envelope after push-out
    x = Math.max(FRAMING_PLAN.envelope.minX + pad + halfX, Math.min(FRAMING_PLAN.envelope.maxX - pad - halfX, x));
    z = Math.max(FRAMING_PLAN.envelope.hallMinZ + pad + halfZ, Math.min(FRAMING_PLAN.envelope.hallMaxZ - pad - halfZ, z));
  }

  return { x, z, blockedBy };
}

export function inferRoomFromPosition(x: number, z: number): RoomId {
  for (const room of FRAMING_PLAN.rooms) {
    const b = room.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      return room.id;
    }
  }
  return 'living';
}

interface ModelStoreState {
  // View & Camera
  cameraMode: CameraMode;
  activeRoom: RoomId;
  teleportRequest: TeleportRequest | null;
  isDraggingFurniture: boolean;
  lockOrbitOrigin: boolean;

  // Architecture & Visuals
  helperVariant: HelperRoomVariant;
  lightingPreset: LightingPreset;
  showLockOverlay: boolean;
  showCutawayWalls: boolean;
  lockedNotice: LockedElementNotice | null;

  // UI Drawer, External Inspector & Snap Settings
  inspectorOpen: boolean;
  catalogOpen: boolean;
  activeTab: 'catalog' | 'plugins';
  snapRotationDeg: number;
  snapGridMeters: number;

  // Measure / Ruler Tool State
  measureMode: boolean;
  measureVerticalEnabled: boolean;
  measurements: MeasurementItem[];
  pendingMeasureStart: Vec3Tuple | null;

  // Furniture Plugins & Scene State
  plugins: FurniturePlugin[];
  catalogItems: FurnitureCatalogItem[];
  furniture: FurnitureInstance[];
  selectedFurnitureId: string | null;
  historyPast: FurnitureInstance[][];
  historyFuture: FurnitureInstance[][];

  // Actions — Camera & View
  setCameraMode: (mode: CameraMode) => void;
  setActiveRoom: (room: RoomId) => void;
  requestTeleport: (req: Omit<TeleportRequest, 'id'>) => void;
  clearTeleportRequest: () => void;
  setIsDraggingFurniture: (dragging: boolean) => void;
  setLockOrbitOrigin: (locked: boolean) => void;

  // Actions — Architecture & UI
  setHelperVariant: (variant: HelperRoomVariant) => void;
  setLightingPreset: (preset: LightingPreset) => void;
  toggleLockOverlay: () => void;
  toggleCutawayWalls: () => void;
  notifyLockedElement: (id: string, label: string, reasonZh?: string) => void;
  clearLockedNotice: () => void;
  setInspectorOpen: (open: boolean) => void;
  setCatalogOpen: (open: boolean) => void;
  setActiveTab: (tab: 'catalog' | 'plugins') => void;
  setSnapRotationDeg: (deg: number) => void;
  setSnapGridMeters: (meters: number) => void;

  // Actions — Measure / Ruler Tool
  setMeasureMode: (enabled: boolean) => void;
  setMeasureVerticalEnabled: (enabled: boolean) => void;
  setPendingMeasureStart: (pt: Vec3Tuple | null) => void;
  addMeasurement: (start: Vec3Tuple, end: Vec3Tuple, label?: string) => MeasurementItem;
  removeMeasurement: (id: string) => void;
  undoMeasurement: () => void;
  clearMeasurements: () => void;

  // Actions — Plugins & Furniture
  registerPlugin: (plugin: FurniturePlugin, items?: FurnitureCatalogItem[]) => void;
  togglePluginEnabled: (pluginId: string) => void;
  importCustomGlbPlugin: (params: {
    nameZh: string;
    glbUrl: string;
    category: FurnitureCatalogItem['category'];
    width?: number;
    depth?: number;
    height?: number;
    placeImmediately?: boolean;
  }) => string;
  selectFurniture: (instanceId: string | null) => void;
  addFurnitureFromCatalog: (catalogId: string, preferredPos?: Vec3Tuple) => string | null;
  swapFurnitureModel: (instanceId: string, newCatalogId: string) => void;
  moveFurniture: (instanceId: string, nextPos: Vec3Tuple, commitHistory?: boolean) => void;
  rotateFurniture: (instanceId: string, nextRotationY: number, commitHistory?: boolean) => void;
  updateFurnitureColor: (instanceId: string, colorHex: string) => void;
  removeFurniture: (instanceId: string) => void;
  commitHistorySnapshot: () => void;
  undo: () => void;
  redo: () => void;
  resetLayout: () => void;
  exportLayoutJson: () => string;
  importLayoutJson: (jsonText: string) => { ok: boolean; error?: string };
}

let teleportCounter = 1;
let instanceCounter = 100;
let measurementCounter = 1;

export const useModelStore = create<ModelStoreState>((set, get) => ({
  cameraMode: '3d',
  activeRoom: 'living',
  teleportRequest: null,
  isDraggingFurniture: false,
  lockOrbitOrigin: true,

  helperVariant: 'optionA',
  lightingPreset: 'daylight',
  showLockOverlay: false,
  showCutawayWalls: true,
  lockedNotice: null,

  inspectorOpen: true,
  catalogOpen: false,
  activeTab: 'catalog',
  snapRotationDeg: 15,
  snapGridMeters: 0.05,

  measureMode: false,
  measureVerticalEnabled: false,
  measurements: [],
  pendingMeasureStart: null,

  plugins: DEFAULT_PLUGINS,
  catalogItems: DEFAULT_CATALOG_ITEMS,
  furniture: INITIAL_FURNITURE,
  selectedFurnitureId: null,
  historyPast: [],
  historyFuture: [],

  setCameraMode: (mode) => {
    cameraPoseRef.current.mode = mode;
    set((state) => ({
      cameraMode: mode,
      selectedFurnitureId: mode === 'fp' ? null : state.selectedFurnitureId,
    }));
  },

  setActiveRoom: (room) => set({ activeRoom: room }),

  requestTeleport: (req) => {
    teleportCounter += 1;
    set((state) => ({
      cameraMode: req.targetMode ?? state.cameraMode,
      activeRoom: req.roomId ?? state.activeRoom,
      teleportRequest: { ...req, id: teleportCounter },
    }));
  },

  clearTeleportRequest: () => set({ teleportRequest: null }),

  setIsDraggingFurniture: (dragging) => set({ isDraggingFurniture: dragging }),

  setLockOrbitOrigin: (locked) => set({ lockOrbitOrigin: locked }),

  setHelperVariant: (variant) => {
    set((state) => {
      const nonHelperFurniture = state.furniture.filter(
        (f) => f.presetGroup !== 'helper-optionA' && f.presetGroup !== 'helper-optionB'
      );
      const nextHelperFurniture =
        variant === 'optionA' ? HELPER_OPTION_A_FURNITURE : HELPER_OPTION_B_FURNITURE;
      return {
        helperVariant: variant,
        furniture: [...nonHelperFurniture, ...nextHelperFurniture],
      };
    });
  },

  setLightingPreset: (preset) => set({ lightingPreset: preset }),

  toggleLockOverlay: () => set((s) => ({ showLockOverlay: !s.showLockOverlay })),

  toggleCutawayWalls: () => set((s) => ({ showCutawayWalls: !s.showCutawayWalls })),

  notifyLockedElement: (id, label, reasonZh) =>
    set({
      lockedNotice: {
        id,
        label,
        reasonZh:
          reasonZh ??
          '根據高曦苑 304 室 Framing Plan 規定，原有結構牆身、窗戶、VBK 廚廁及大門位置均已永久鎖定，不可移動或修改。',
        timestamp: Date.now(),
      },
    }),

  clearLockedNotice: () => set({ lockedNotice: null }),

  setInspectorOpen: (open) => set({ inspectorOpen: open }),

  setCatalogOpen: (open) => set({ catalogOpen: open }),

  setActiveTab: (tab) => set({ activeTab: tab }),

  setSnapRotationDeg: (deg) => set({ snapRotationDeg: deg }),

  setSnapGridMeters: (meters) => set({ snapGridMeters: meters }),

  setMeasureMode: (enabled) =>
    set((state) => ({
      measureMode: enabled,
      pendingMeasureStart: null,
      selectedFurnitureId: enabled ? null : state.selectedFurnitureId,
      isDraggingFurniture: enabled ? false : state.isDraggingFurniture,
    })),

  setMeasureVerticalEnabled: (enabled) =>
    set({ measureVerticalEnabled: enabled, pendingMeasureStart: null }),

  setPendingMeasureStart: (pt) => set({ pendingMeasureStart: pt }),

  addMeasurement: (start, end, label) => {
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const dz = end[2] - start[2];
    const horizontalMm = Math.round(Math.hypot(dx, dz) * 1000);
    const verticalMm = Math.round(Math.abs(dy) * 1000);
    const distanceMm = Math.round(Math.hypot(dx, dy, dz) * 1000);

    measurementCounter += 1;
    const item: MeasurementItem = {
      id: `measure-${measurementCounter}`,
      start,
      end,
      distanceMm,
      horizontalMm,
      verticalMm,
      label,
    };

    set((state) => ({
      measurements: [...state.measurements, item],
      pendingMeasureStart: null,
    }));
    return item;
  },

  removeMeasurement: (id) =>
    set((state) => ({
      measurements: state.measurements.filter((m) => m.id !== id),
    })),

  undoMeasurement: () =>
    set((state) => {
      if (state.pendingMeasureStart) {
        return { pendingMeasureStart: null };
      }
      if (state.measurements.length === 0) return state;
      return { measurements: state.measurements.slice(0, -1) };
    }),

  clearMeasurements: () => set({ measurements: [], pendingMeasureStart: null }),

  registerPlugin: (plugin, items = []) =>
    set((state) => ({
      plugins: [
        ...state.plugins.filter((p) => p.id !== plugin.id),
        plugin,
      ],
      catalogItems: [
        ...state.catalogItems.filter((ci) => !items.some((ni) => ni.id === ci.id)),
        ...items,
      ],
    })),

  togglePluginEnabled: (pluginId) =>
    set((state) => ({
      plugins: state.plugins.map((p) =>
        p.id === pluginId ? { ...p, enabled: !p.enabled } : p
      ),
    })),

  importCustomGlbPlugin: ({
    nameZh,
    glbUrl,
    category,
    width = 0.85,
    depth = 0.85,
    height = 0.85,
    placeImmediately = true,
  }) => {
    const id = `glb-${Date.now()}`;
    const newItem: FurnitureCatalogItem = {
      id,
      pluginId: 'custom-glb-loader',
      nameZh: nameZh || '自訂 GLB 3D 傢私',
      nameEn: nameZh || 'Custom GLB Furniture',
      category,
      roomHint: 'living',
      dimensions: { width, depth, height },
      defaultColor: '#EFE8DC',
      swatches: [
        { id: 'orig', nameZh: '原始材質', hex: '#EFE8DC' },
        { id: 'cream', nameZh: '奶油暖調', hex: '#F2ECE4' },
      ],
      estimatedPriceHKD: [0, 0],
      sourceType: 'glb',
      glbUrl,
      descriptionZh: '透過外部 GLB / GLTF Plugin 介面動態載入的自訂 3D 模型。',
      tags: ['外部 GLB 外掛', '自訂匯入'],
    };

    set((state) => ({
      catalogItems: [newItem, ...state.catalogItems],
    }));

    if (placeImmediately) {
      get().addFurnitureFromCatalog(id);
    }
    return id;
  },

  selectFurniture: (instanceId) => set({ selectedFurnitureId: instanceId }),

  addFurnitureFromCatalog: (catalogId, preferredPos) => {
    const state = get();
    const item = state.catalogItems.find((c) => c.id === catalogId);
    if (!item) return null;

    const room =
      FRAMING_PLAN.rooms.find((r) => r.id === item.roomHint) ??
      FRAMING_PLAN.rooms[0];

    const defaultX = preferredPos
      ? preferredPos[0]
      : (room.bounds.minX + room.bounds.maxX) * 0.5;
    const defaultZ = preferredPos
      ? preferredPos[2]
      : (room.bounds.minZ + room.bounds.maxZ) * 0.5;
    const defaultY = preferredPos
      ? preferredPos[1]
      : item.category === 'tv_console' && item.id === 'tv-floating-rounded'
        ? TV_WALL_MILLWORK.centerTvBay.consoleBaseY
        : 0;

    const clamped = clampFurniturePosition(
      defaultX,
      defaultZ,
      item.dimensions.width,
      item.dimensions.depth,
      0,
      item.category === 'rug'
    );

    instanceCounter += 1;
    const instanceId = `inst-${catalogId}-${instanceCounter}`;
    const newInst: FurnitureInstance = {
      instanceId,
      catalogId,
      roomId: inferRoomFromPosition(clamped.x, clamped.z),
      position: [clamped.x, defaultY, clamped.z],
      rotationY: 0,
      colorHex: item.defaultColor,
    };

    set({
      historyPast: [...state.historyPast.slice(-29), state.furniture],
      historyFuture: [],
      furniture: [...state.furniture, newInst],
      selectedFurnitureId: instanceId,
    });
    return instanceId;
  },

  swapFurnitureModel: (instanceId, newCatalogId) => {
    const state = get();
    const target = state.furniture.find((f) => f.instanceId === instanceId);
    const newItem = state.catalogItems.find((c) => c.id === newCatalogId);
    if (!target || !newItem) return;

    const clamped = clampFurniturePosition(
      target.position[0],
      target.position[2],
      newItem.dimensions.width,
      newItem.dimensions.depth,
      target.rotationY,
      newItem.category === 'rug'
    );

    const nextY =
      newItem.id === 'tv-floating-rounded'
        ? TV_WALL_MILLWORK.centerTvBay.consoleBaseY
        : newItem.category === 'tv_console'
          ? 0
          : target.position[1];

    set({
      historyPast: [...state.historyPast.slice(-29), state.furniture],
      historyFuture: [],
      furniture: state.furniture.map((f) =>
        f.instanceId === instanceId
          ? {
              ...f,
              catalogId: newCatalogId,
              colorHex: newItem.defaultColor,
              position: [clamped.x, nextY, clamped.z],
              roomId: inferRoomFromPosition(clamped.x, clamped.z),
            }
          : f
      ),
    });
  },

  moveFurniture: (instanceId, nextPos, commitHistory = false) => {
    const state = get();
    const target = state.furniture.find((f) => f.instanceId === instanceId);
    if (!target || target.locked) return;
    const item = state.catalogItems.find((c) => c.id === target.catalogId);
    if (!item) return;

    const snap = state.snapGridMeters;
    const snappedX = snap > 0 ? Math.round(nextPos[0] / snap) * snap : nextPos[0];
    const snappedZ = snap > 0 ? Math.round(nextPos[2] / snap) * snap : nextPos[2];

    const clamped = clampFurniturePosition(
      snappedX,
      snappedZ,
      item.dimensions.width,
      item.dimensions.depth,
      target.rotationY,
      item.category === 'rug'
    );

    set({
      ...(commitHistory
        ? {
            historyPast: [...state.historyPast.slice(-29), state.furniture],
            historyFuture: [],
          }
        : {}),
      furniture: state.furniture.map((f) =>
        f.instanceId === instanceId
          ? {
              ...f,
              position: [clamped.x, nextPos[1], clamped.z],
              roomId: inferRoomFromPosition(clamped.x, clamped.z),
            }
          : f
      ),
    });
  },

  rotateFurniture: (instanceId, nextRotationY, commitHistory = false) => {
    const state = get();
    const target = state.furniture.find((f) => f.instanceId === instanceId);
    if (!target || target.locked) return;
    const item = state.catalogItems.find((c) => c.id === target.catalogId);
    if (!item) return;

    const snapRad =
      state.snapRotationDeg > 0 ? (state.snapRotationDeg * Math.PI) / 180 : 0;
    const snappedRot =
      snapRad > 0 ? Math.round(nextRotationY / snapRad) * snapRad : nextRotationY;

    const clamped = clampFurniturePosition(
      target.position[0],
      target.position[2],
      item.dimensions.width,
      item.dimensions.depth,
      snappedRot,
      item.category === 'rug'
    );

    set({
      ...(commitHistory
        ? {
            historyPast: [...state.historyPast.slice(-29), state.furniture],
            historyFuture: [],
          }
        : {}),
      furniture: state.furniture.map((f) =>
        f.instanceId === instanceId
          ? {
              ...f,
              rotationY: snappedRot,
              position: [clamped.x, target.position[1], clamped.z],
            }
          : f
      ),
    });
  },

  updateFurnitureColor: (instanceId, colorHex) => {
    const state = get();
    set({
      historyPast: [...state.historyPast.slice(-29), state.furniture],
      historyFuture: [],
      furniture: state.furniture.map((f) =>
        f.instanceId === instanceId ? { ...f, colorHex } : f
      ),
    });
  },

  removeFurniture: (instanceId) => {
    const state = get();
    set({
      historyPast: [...state.historyPast.slice(-29), state.furniture],
      historyFuture: [],
      furniture: state.furniture.filter((f) => f.instanceId !== instanceId),
      selectedFurnitureId:
        state.selectedFurnitureId === instanceId
          ? null
          : state.selectedFurnitureId,
    });
  },

  commitHistorySnapshot: () => {
    const state = get();
    set({
      historyPast: [...state.historyPast.slice(-29), state.furniture],
      historyFuture: [],
    });
  },

  undo: () => {
    const state = get();
    if (state.historyPast.length === 0) return;
    const previous = state.historyPast[state.historyPast.length - 1];
    set({
      furniture: previous,
      historyPast: state.historyPast.slice(0, -1),
      historyFuture: [state.furniture, ...state.historyFuture.slice(0, 29)],
    });
  },

  redo: () => {
    const state = get();
    if (state.historyFuture.length === 0) return;
    const next = state.historyFuture[0];
    set({
      furniture: next,
      historyPast: [...state.historyPast, state.furniture],
      historyFuture: state.historyFuture.slice(1),
    });
  },

  resetLayout: () => {
    const state = get();
    set({
      historyPast: [...state.historyPast.slice(-29), state.furniture],
      historyFuture: [],
      furniture: INITIAL_FURNITURE,
      selectedFurnitureId: null,
    });
  },

  exportLayoutJson: () => {
    const state = get();
    return JSON.stringify(
      {
        unitCode: FRAMING_PLAN.unitCode,
        exportedAt: new Date().toISOString(),
        helperVariant: state.helperVariant,
        lightingPreset: state.lightingPreset,
        furniture: state.furniture,
      },
      null,
      2
    );
  },

  importLayoutJson: (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || !Array.isArray(parsed.furniture)) {
        return { ok: false, error: '無效的佈局 JSON 格式（缺少 furniture 陣列）' };
      }
      const state = get();
      set({
        historyPast: [...state.historyPast.slice(-29), state.furniture],
        historyFuture: [],
        furniture: parsed.furniture,
        helperVariant:
          parsed.helperVariant === 'optionB' ? 'optionB' : 'optionA',
        selectedFurnitureId: null,
      });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'JSON 解析失敗',
      };
    }
  },
}));
