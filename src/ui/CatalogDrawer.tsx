import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Box,
  Check,
  Layers,
  Plus,
  Puzzle,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { LoftHeadroomNotice } from './SurveyStatusCard';
import { FRAMING_PLAN, useModelStore } from '../store/useModelStore';
import { DESK_UNIT_TAG, SHELF_CABINET_TAG, TABLE_CABINET_TAG } from '../data/joineryCatalog';
import { TV_WALL_TAG } from '../data/storageCatalog';
import { persistGlbFile } from '../persistence/layoutPersistence';
import type {
  FurnitureCatalogItem,
  FurnitureCategory,
  FurniturePlugin,
} from '../types/model';
import { FurnitureThumbnailSvg } from './FurnitureThumbnailSvg';

type CatalogFilterId =
  | 'all'
  | 'sofa'
  | 'wardrobe'
  | 'vanity_pc'
  | 'bed'
  | 'living_tables'
  | 'tv'
  | 'cabinet'
  | 'table_cabinet'
  | 'shelf_cabinet'
  | 'desk_unit'
  | 'appliance'
  | 'helper'
  | 'lighting_decor';

const CATALOG_FILTERS: { id: CatalogFilterId; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'table_cabinet', label: '飯桌櫃' },
  { id: 'shelf_cabinet', label: '層板/層架' },
  { id: 'desk_unit', label: '書台櫃' },
  { id: 'sofa', label: 'L型/梳化' },
  { id: 'wardrobe', label: '衣櫃/吊櫃' },
  { id: 'vanity_pc', label: '梳妝/電腦台' },
  { id: 'bed', label: '床具' },
  { id: 'living_tables', label: '客廳/茶几' },
  { id: 'tv', label: '電視牆' },
  { id: 'cabinet', label: '玄關/展示櫃' },
  { id: 'appliance', label: '雪櫃' },
  { id: 'helper', label: '工人區' },
  { id: 'lighting_decor', label: '燈飾裝飾' },
];

/** Filters that show everything with one tag */
const TAG_OF_FILTER: Partial<Record<CatalogFilterId, string>> = {
  table_cabinet: TABLE_CABINET_TAG,
  shelf_cabinet: SHELF_CABINET_TAG,
  desk_unit: DESK_UNIT_TAG,
};

const CATEGORY_OPTIONS: { value: FurnitureCategory; label: string; defaultGenKey: string }[] = [
  { value: 'sofa', label: 'L型／梳化', defaultGenKey: 'sofa_l_left' },
  { value: 'wardrobe', label: '衣櫃／吊櫃', defaultGenKey: 'wardrobe_c_shape' },
  { value: 'vanity', label: '無腳梳妝台', defaultGenKey: 'vanity_floating_legless' },
  { value: 'desk', label: '電腦台／書枱', defaultGenKey: 'desk_pc_workstation' },
  { value: 'chair', label: '座椅／梳妝凳', defaultGenKey: 'chair_ergo' },
  { value: 'bed', label: '睡床', defaultGenKey: 'bed_single_storage' },
  { value: 'coffee_table', label: '茶几', defaultGenKey: 'table_pedestal' },
  { value: 'tv_console', label: '電視櫃', defaultGenKey: 'tv_floating_rounded' },
  { value: 'dining', label: '餐枱', defaultGenKey: 'dining_foldable' },
  { value: 'appliance', label: '雪櫃／電器', defaultGenKey: 'fridge_slim' },
  { value: 'cabinet', label: '玄關櫃／展示櫃', defaultGenKey: 'entry_tall_niche' },
  { value: 'helper', label: '工人區', defaultGenKey: 'helper_loft_bed' },
  { value: 'rug', label: '地毯', defaultGenKey: 'rug_rect' },
  { value: 'lighting', label: '燈飾', defaultGenKey: 'lamp_floor_pleated' },
  { value: 'decor', label: '裝飾／綠植', defaultGenKey: 'plant_olive' },
];

const QUICK_CREAM_COLORS = [
  { name: '燕麥奶白', hex: '#EAE2D8' },
  { name: '溫潤奶油', hex: '#F4EFE8' },
  { name: '淺原木橡木', hex: '#DFC39D' },
  { name: '奶咖灰', hex: '#C6B9A2' },
  { name: '鼠尾草灰綠', hex: '#8A9A7B' },
];

function formatMm(meters: number): string {
  return Math.round(meters * 1000).toLocaleString('en-US');
}

const SWAP_GROUPS: readonly (readonly FurnitureCategory[])[] = [
  ['sofa'],
  ['wardrobe'],
  ['bed'],
  ['vanity', 'desk', 'desk_chair'],
  ['chair', 'desk_chair'],
  ['coffee_table', 'table', 'dining'],
  ['tv_console', 'tv'],
  ['rug'],
  ['helper'],
  ['cabinet'],
  ['appliance'],
  ['lighting', 'decor'],
];

function isCompatibleSwap(
  selectedCat: FurnitureCategory,
  candidateCat: FurnitureCategory
): boolean {
  if (selectedCat === candidateCat) return true;
  return SWAP_GROUPS.some(
    (group) => group.includes(selectedCat) && group.includes(candidateCat)
  );
}

/**
 * Right-Hand Collapsible Warm Cream Atelier Drawer (Style 1)
 * Keeps 90%+ viewport open when closed; slides smoothly from right with
 * Furniture Catalog (search, category filters, one-click swap, swatches)
 * and Plugin Manager (toggle plugins, .glb/.gltf upload, custom parametric plugin creator).
 */
export const CatalogDrawer: React.FC = () => {
  const catalogOpen = useModelStore((s) => s.catalogOpen);
  const setCatalogOpen = useModelStore((s) => s.setCatalogOpen);
  const activeTab = useModelStore((s) => s.activeTab);
  const setActiveTab = useModelStore((s) => s.setActiveTab);

  const plugins = useModelStore((s) => s.plugins);
  const catalogItems = useModelStore((s) => s.catalogItems);
  const furniture = useModelStore((s) => s.furniture);
  const selectedFurnitureId = useModelStore((s) => s.selectedFurnitureId);

  const selectFurniture = useModelStore((s) => s.selectFurniture);
  const addFurnitureFromCatalog = useModelStore((s) => s.addFurnitureFromCatalog);
  const swapFurnitureModel = useModelStore((s) => s.swapFurnitureModel);
  const updateFurnitureColor = useModelStore((s) => s.updateFurnitureColor);
  const togglePluginEnabled = useModelStore((s) => s.togglePluginEnabled);
  const importCustomGlbPlugin = useModelStore((s) => s.importCustomGlbPlugin);
  const registerPlugin = useModelStore((s) => s.registerPlugin);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<CatalogFilterId>('all');
  const [cardColorSelection, setCardColorSelection] = useState<Record<string, string>>({});
  const [drawerFeedback, setDrawerFeedback] = useState<string | null>(null);

  // GLB upload state
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const [glbCategory, setGlbCategory] = useState<FurnitureCategory>('decor');
  const [glbName, setGlbName] = useState('');
  const [glbDragOver, setGlbDragOver] = useState(false);

  // Custom parametric plugin form state
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<FurnitureCategory>('wardrobe');
  const [customWidthMm, setCustomWidthMm] = useState('1100');
  const [customDepthMm, setCustomDepthMm] = useState('420');
  const [customHeightMm, setCustomHeightMm] = useState('860');
  const [customColor, setCustomColor] = useState('#F4EFE8');

  const showFeedback = (msg: string) => {
    setDrawerFeedback(msg);
    window.setTimeout(() => {
      setDrawerFeedback((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const enabledPluginIds = useMemo(
    () => new Set(plugins.filter((p) => p.enabled).map((p) => p.id)),
    [plugins]
  );

  const itemCountByPlugin = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of catalogItems) {
      counts.set(item.pluginId, (counts.get(item.pluginId) ?? 0) + 1);
    }
    return counts;
  }, [catalogItems]);

  const selectedInstance = useMemo(
    () => furniture.find((f) => f.instanceId === selectedFurnitureId) ?? null,
    [furniture, selectedFurnitureId]
  );

  const selectedCatalogItem = useMemo(
    () =>
      selectedInstance
        ? catalogItems.find((c) => c.id === selectedInstance.catalogId) ?? null
        : null,
    [catalogItems, selectedInstance]
  );

  const filteredCatalogItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogItems.filter((item) => {
      if (!enabledPluginIds.has(item.pluginId)) return false;

      const tag = TAG_OF_FILTER[filter];
      if (tag) {
        if (!item.tags.includes(tag)) return false;
      } else if (filter === 'sofa') {
        if (item.category !== 'sofa') return false;
      } else if (filter === 'wardrobe') {
        if (item.category !== 'wardrobe') return false;
      } else if (filter === 'vanity_pc') {
        const isVanityOrPc =
          item.category === 'vanity' ||
          item.category === 'desk' ||
          item.category === 'chair' ||
          item.category === 'desk_chair';
        if (!isVanityOrPc) return false;
      } else if (filter === 'bed') {
        const isBed =
          item.category === 'bed' ||
          item.id.includes('bed') ||
          item.id.includes('loft');
        if (!isBed) return false;
      } else if (filter === 'living_tables') {
        const isLivingTable =
          item.category === 'coffee_table' ||
          item.category === 'table' ||
          item.category === 'tv_console' ||
          item.category === 'tv' ||
          item.category === 'dining' ||
          item.category === 'rug';
        if (!isLivingTable) return false;
      } else if (filter === 'tv') {
        const isTvWall =
          item.category === 'tv_console' ||
          item.category === 'tv' ||
          item.tags.includes(TV_WALL_TAG);
        if (!isTvWall) return false;
      } else if (filter === 'cabinet') {
        if (item.category !== 'cabinet') return false;
      } else if (filter === 'appliance') {
        if (item.category !== 'appliance') return false;
      } else if (filter === 'helper') {
        if (item.category !== 'helper' && item.roomHint !== 'helper') {
          return false;
        }
      } else if (filter === 'lighting_decor') {
        if (item.category !== 'lighting' && item.category !== 'decor') {
          return false;
        }
      }

      if (!q) return true;
      return (
        item.nameZh.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.descriptionZh.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [catalogItems, enabledPluginIds, filter, searchQuery]);

  const filteredPlugins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return plugins;
    return plugins.filter(
      (p) =>
        p.nameZh.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.descriptionZh.toLowerCase().includes(q)
    );
  }, [plugins, searchQuery]);

  const handleAddItem = (item: FurnitureCatalogItem) => {
    const pickedColor = cardColorSelection[item.id];
    const newId = addFurnitureFromCatalog(item.id);
    if (newId && pickedColor && pickedColor !== item.defaultColor) {
      updateFurnitureColor(newId, pickedColor);
    }
    showFeedback(`已加入「${item.nameZh}」至單位`);
  };

  const handleSwapItem = (item: FurnitureCatalogItem) => {
    if (!selectedFurnitureId) return;
    swapFurnitureModel(selectedFurnitureId, item.id);
    const pickedColor = cardColorSelection[item.id];
    if (pickedColor && pickedColor !== item.defaultColor) {
      updateFurnitureColor(selectedFurnitureId, pickedColor);
    }
    showFeedback(`已一鍵替換為「${item.nameZh}」`);
  };

  const processGlbFile = (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
      showFeedback('請選擇 .glb 或 .gltf 格式的 3D 模型檔案');
      return;
    }
    const blobUrl = URL.createObjectURL(file);
    const cleanName = glbName.trim() || file.name.replace(/\.(glb|gltf)$/i, '');

    const itemId = importCustomGlbPlugin({
      nameZh: cleanName,
      glbUrl: blobUrl,
      category: glbCategory,
      width: 0.9,
      depth: 0.85,
      height: 0.85,
      placeImmediately: true,
    });
    void persistGlbFile(itemId, file);
    setGlbName('');
    showFeedback(`已匯入 GLB 模型「${cleanName}」並放入客廳`);
  };

  const handleGlbInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processGlbFile(file);
    }
    e.target.value = '';
  };

  const handleCreateCustomParametric = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    if (!trimmedName) {
      showFeedback('請先輸入自訂傢私名稱');
      return;
    }

    const wM = Math.max(0.2, Math.min(3.2, (Number(customWidthMm) || 900) / 1000));
    const dM = Math.max(0.2, Math.min(2.6, (Number(customDepthMm) || 500) / 1000));
    const hM = Math.max(0.15, Math.min(2.45, (Number(customHeightMm) || 800) / 1000));

    const catMeta =
      CATEGORY_OPTIONS.find((c) => c.value === customCategory) ?? CATEGORY_OPTIONS[0];
    const pluginId = 'custom-parametric-studio';
    const existingPlugin = plugins.find((p) => p.id === pluginId);

    const updatedPlugin: FurniturePlugin = existingPlugin
      ? {
          ...existingPlugin,
          enabled: true,
          categories: existingPlugin.categories.includes(customCategory)
            ? existingPlugin.categories
            : [...existingPlugin.categories, customCategory],
        }
      : {
          id: pluginId,
          name: 'Custom Parametric Studio',
          nameZh: '自訂參數化傢私外掛包',
          version: '1.0.0',
          author: 'Flat 304 屋主自訂',
          sourceType: 'procedural',
          enabled: true,
          categories: [customCategory],
          descriptionZh: '由屋主即時輸入毫米尺寸與色彩建立的自訂奶油風參數化傢私外掛。',
        };

    const itemId = `custom-param-${Date.now()}`;
    const newItem: FurnitureCatalogItem = {
      id: itemId,
      pluginId,
      nameZh: trimmedName,
      nameEn: trimmedName,
      category: customCategory,
      roomHint: 'living',
      dimensions: { width: wM, depth: dM, height: hM },
      defaultColor: customColor,
      swatches: [
        { id: 'custom', nameZh: '自訂主色', hex: customColor, roughness: 0.5 },
        { id: 'cream', nameZh: '溫潤奶油', hex: '#F4EFE8', roughness: 0.42 },
        { id: 'oak', nameZh: '淺白橡木', hex: '#DFC39D', roughness: 0.55 },
      ],
      estimatedPriceHKD: [0, 0],
      sourceType: 'procedural',
      generatorKey: catMeta.defaultGenKey,
      descriptionZh: `自訂參數化外掛傢私（${formatMm(wM)} × ${formatMm(dM)} × ${formatMm(hM)} mm）`,
      tags: ['自訂外掛', catMeta.label],
    };

    registerPlugin(updatedPlugin, [newItem]);
    addFurnitureFromCatalog(itemId);
    setCustomName('');
    showFeedback(`已註冊「${trimmedName}」並放入客廳`);
  };

  return (
    <aside
      aria-label="傢私 Catalog 與 Plugin 插件抽屜"
      aria-hidden={!catalogOpen}
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className={`absolute top-0 right-0 z-30 flex h-full w-[min(92%,380px)] flex-col bg-[#FAF7F2]/94 backdrop-blur-xl border-l border-[#E6DDD1] shadow-2xl transition-transform duration-300 ease-out ${
        catalogOpen
          ? 'pointer-events-auto translate-x-0'
          : 'pointer-events-none translate-x-full'
      }`}
    >
      {/* Editorial Header (Style 1 Cream Atelier) */}
      <div className="flex items-center justify-between border-b border-[#E6DDD1] px-5 pt-4 pb-3">
        <div>
          <h2 className="font-serif text-lg font-semibold tracking-tight text-cream-espresso">
            傢私與插件畫冊
          </h2>
          <p className="text-[11px] text-cream-taupe">
            {FRAMING_PLAN.unitNameZh} · 現代簡約奶油風
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCatalogOpen(false)}
          style={{ touchAction: 'manipulation' }}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DDD1] bg-white/85 text-cream-espresso shadow-sm transition active:scale-95 hover:bg-white"
          aria-label="關閉傢私目錄抽屜"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Search Bar */}
      <div className="px-4 pt-3 pb-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-cream-taupe" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋傢私或 Plugin..."
            className="w-full rounded-xl border border-[#E6DDD1] bg-white/85 py-2 pl-8 pr-8 text-xs text-cream-espresso placeholder:text-cream-taupe/70 focus:border-cream-caramel focus:outline-none focus:ring-2 focus:ring-cream-oak/35"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 rounded-full p-0.5 text-cream-taupe hover:text-cream-espresso"
              aria-label="清除搜尋"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Primary Tabs: 傢私 Catalog | Plugin 插件 */}
      <div className="flex border-b border-[#E6DDD1] px-4">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          style={{ touchAction: 'manipulation' }}
          className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition ${
            activeTab === 'catalog'
              ? 'border-cream-caramel text-cream-espresso'
              : 'border-transparent text-cream-taupe hover:text-cream-espresso'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>傢私 Catalog</span>
          <span className="rounded-full bg-cream-sand/80 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-cream-espresso">
            {catalogItems.filter((i) => enabledPluginIds.has(i.pluginId)).length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('plugins')}
          style={{ touchAction: 'manipulation' }}
          className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition ${
            activeTab === 'plugins'
              ? 'border-cream-caramel text-cream-espresso'
              : 'border-transparent text-cream-taupe hover:text-cream-espresso'
          }`}
        >
          <Puzzle className="h-3.5 w-3.5" />
          <span>Plugin 插件</span>
          <span className="rounded-full bg-cream-sand/80 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-cream-espresso">
            {plugins.length}
          </span>
        </button>
      </div>

      {/* Inline Feedback Toast */}
      {drawerFeedback && (
        <div className="mx-4 mt-2.5 flex items-center gap-2 rounded-xl border border-cream-oak/60 bg-[#F4EAD9] px-3 py-2 text-[11px] font-medium text-cream-espresso shadow-sm">
          <Check className="h-3.5 w-3.5 shrink-0 text-cream-caramel" />
          <span className="truncate">{drawerFeedback}</span>
        </div>
      )}

      {/* Tab Body (explicit pan-y touch scroll inside drawer) */}
      <div
        className="flex-1 overflow-y-auto overscroll-contain px-4 py-3"
        style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
      >
        {activeTab === 'catalog' ? (
          <div className="space-y-3">
            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {CATALOG_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    filter === f.id
                      ? 'bg-cream-espresso text-white shadow-sm'
                      : 'border border-[#E6DDD1] bg-white/75 text-cream-taupe hover:border-cream-oak hover:text-cream-espresso'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Selected Furniture Context Banner */}
            {selectedCatalogItem && selectedInstance && (
              <div className="flex items-start justify-between gap-2 rounded-xl border border-cream-caramel/45 bg-[#F4EAD8]/90 px-3 py-2.5 text-[11px] text-cream-espresso shadow-sm">
                <div className="flex items-start gap-2">
                  <ArrowLeftRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cream-caramel" />
                  <p className="leading-snug">
                    <span className="font-semibold">已選取：{selectedCatalogItem.nameZh}</span>
                    <span className="text-cream-taupe">
                      {' '}
                      — 點擊下方款式可直接一鍵替換
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => selectFurniture(null)}
                  className="shrink-0 rounded-md p-0.5 text-cream-taupe hover:bg-white/60 hover:text-cream-espresso"
                  title="取消選取"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Loft bed facts when filtering 工人姐姐區 */}
            {filter === 'helper' && (
              <div className="rounded-xl border border-cream-oak/60 bg-[#F4EFE8]/90 p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-cream-espresso">
                    {FRAMING_PLAN.helperRoom.loft.titleZh}
                  </span>
                  <span className="rounded-full bg-cream-oak/35 px-2 py-0.5 text-[10px] font-medium text-cream-terracotta">
                    2,177 mm 實牆
                  </span>
                </div>
                <p className="text-[10.5px] leading-relaxed text-cream-taupe">
                  {FRAMING_PLAN.helperRoom.loft.subtitleZh}
                </p>
                <LoftHeadroomNotice alertOnly className="mt-2" />
              </div>
            )}

            {/* 2-Column Furniture Card Grid */}
            {filteredCatalogItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DFD5C7] bg-white/50 px-4 py-8 text-center">
                <p className="text-xs font-medium text-cream-espresso">
                  找不到符合條件的傢私款式
                </p>
                <p className="mt-1 text-[11px] text-cream-taupe">
                  可清除搜尋字詞，或到「Plugin 插件」分頁啟用擴充包／匯入 GLB 模型。
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {filteredCatalogItems.map((item) => {
                  const previewColor = cardColorSelection[item.id] ?? item.defaultColor;
                  const canSwap =
                    Boolean(selectedCatalogItem && selectedFurnitureId) &&
                    selectedCatalogItem !== null &&
                    isCompatibleSwap(selectedCatalogItem.category, item.category) &&
                    selectedCatalogItem.id !== item.id;
                  const isCurrentSelectedModel =
                    selectedCatalogItem?.id === item.id;

                  return (
                    <div
                      key={item.id}
                      className={`group flex flex-col justify-between rounded-xl border bg-white/85 p-2.5 transition hover:border-cream-oak hover:shadow-md ${
                        isCurrentSelectedModel
                          ? 'border-cream-caramel ring-1 ring-cream-caramel/40'
                          : 'border-[#E6DDD1]'
                      }`}
                    >
                      <div>
                        {/* Thumbnail Box */}
                        <div className="relative mb-2 flex h-[74px] items-center justify-center rounded-lg bg-[#F5F0E8]/90 px-2">
                          <FurnitureThumbnailSvg
                            category={item.category}
                            generatorKey={item.generatorKey}
                            colorHex={previewColor}
                            widthM={item.dimensions.width}
                            sourceType={item.sourceType}
                            className="h-14 w-24 transition-transform duration-200 group-hover:scale-105"
                          />
                          {item.tags[0] && (
                            <span className="absolute top-1.5 left-1.5 rounded-md bg-white/85 px-1.5 py-0.5 text-[9px] font-medium text-cream-taupe shadow-sm">
                              {item.tags[0]}
                            </span>
                          )}
                        </div>

                        {/* Title & Millimeter Dimensions */}
                        <h3 className="line-clamp-2 min-h-[30px] text-[11.5px] font-semibold leading-snug text-cream-espresso">
                          {item.nameZh}
                        </h3>
                        <p className="mt-0.5 font-mono text-[10px] tabular-nums text-cream-taupe">
                          {formatMm(item.dimensions.width)} × {formatMm(item.dimensions.depth)} ×{' '}
                          {formatMm(item.dimensions.height)} mm
                        </p>

                        {/* Material Swatches */}
                        {item.swatches.length > 0 && (
                          <div className="mt-2 flex items-center gap-1.5">
                            {item.swatches.map((sw) => {
                              const isPicked = previewColor === sw.hex;
                              return (
                                <button
                                  key={sw.id}
                                  type="button"
                                  onClick={() =>
                                    setCardColorSelection((prev) => ({
                                      ...prev,
                                      [item.id]: sw.hex,
                                    }))
                                  }
                                  title={sw.nameZh}
                                  className={`h-4 w-4 rounded-full border transition ${
                                    isPicked
                                      ? 'scale-110 border-cream-espresso ring-1 ring-cream-caramel/60'
                                      : 'border-black/15 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: sw.hex }}
                                  aria-label={`選擇材質色票：${sw.nameZh}`}
                                />
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Card Actions */}
                      <div className="mt-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAddItem(item)}
                          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-cream-espresso py-1.5 text-[11px] font-medium text-white transition hover:bg-[#3F352E]"
                        >
                          <Plus className="h-3 w-3" />
                          <span>加入</span>
                        </button>
                        {canSwap && (
                          <button
                            type="button"
                            onClick={() => handleSwapItem(item)}
                            className="flex items-center justify-center gap-1 rounded-lg border border-cream-caramel/60 bg-[#F6ECDC] px-2 py-1.5 text-[11px] font-semibold text-cream-terracotta transition hover:bg-[#EFE0C7]"
                            title={`將目前選取的「${selectedCatalogItem?.nameZh}」替換為此款式`}
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            <span>替換</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Plugin 插件 Tab */
          <div className="space-y-4 pb-4">
            {/* Registered Plugins List */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-cream-espresso">
                  已註冊傢私外掛 ({filteredPlugins.length})
                </h3>
                <span className="text-[10px] text-cream-taupe">即時熱插拔切換</span>
              </div>
              <div className="space-y-2">
                {filteredPlugins.map((plugin) => {
                  const count = itemCountByPlugin.get(plugin.id) ?? 0;
                  return (
                    <div
                      key={plugin.id}
                      className={`rounded-xl border p-3 transition ${
                        plugin.enabled
                          ? 'border-[#E6DDD1] bg-white/85'
                          : 'border-[#EAE3D8] bg-[#F5F1EB]/60 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold text-cream-espresso">
                              {plugin.nameZh}
                            </span>
                            <span className="rounded-md bg-cream-sand/80 px-1.5 py-0.5 font-mono text-[9.5px] text-cream-taupe">
                              v{plugin.version}
                            </span>
                          </div>
                          <p className="mt-1 text-[10.5px] leading-relaxed text-cream-taupe">
                            {plugin.descriptionZh}
                          </p>
                          <div className="mt-2 flex items-center gap-2 text-[10px] text-cream-taupe">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EFE6] px-2 py-0.5 font-medium text-cream-espresso">
                              <Box className="h-2.5 w-2.5 text-cream-caramel" />
                              {count} 款傢私
                            </span>
                            <span>
                              {plugin.sourceType === 'glb' ? 'GLB 3D 載入器' : '程式化 PBR'}
                            </span>
                          </div>
                        </div>

                        {/* Enable/Disable Switch */}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={plugin.enabled}
                          onClick={() => togglePluginEnabled(plugin.id)}
                          className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                            plugin.enabled ? 'bg-cream-caramel' : 'bg-[#D6CDC1]'
                          }`}
                          title={plugin.enabled ? '停用此插件' : '啟用此插件'}
                        >
                          <span
                            className="inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform"
                            style={{
                              transform: plugin.enabled
                                ? 'translateX(18px)'
                                : 'translateX(3px)',
                            }}
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Import .glb / .gltf Furniture Plugin */}
            <section className="rounded-2xl border border-[#E6DDD1] bg-white/80 p-3.5">
              <div className="mb-2 flex items-center gap-1.5">
                <Upload className="h-3.5 w-3.5 text-cream-caramel" />
                <h3 className="text-xs font-semibold text-cream-espresso">
                  匯入 3D .glb / .gltf 傢私 Plugin
                </h3>
              </div>
              <p className="mb-2.5 text-[10.5px] leading-relaxed text-cream-taupe">
                匯入本地 3D 傢私模型，系統將自動貼地縮放並套用 Framing Plan 防穿牆碰撞，立即拖拉擺放。
              </p>

              <div className="mb-2.5 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={glbName}
                  onChange={(e) => setGlbName(e.target.value)}
                  placeholder="自訂名稱（選填）"
                  className="rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] text-cream-espresso placeholder:text-cream-taupe/70 focus:border-cream-caramel focus:outline-none"
                />
                <select
                  value={glbCategory}
                  onChange={(e) => setGlbCategory(e.target.value as FurnitureCategory)}
                  className="rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] px-2 py-1.5 text-[11px] text-cream-espresso focus:border-cream-caramel focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <input
                ref={glbInputRef}
                type="file"
                accept=".glb,.gltf"
                onChange={handleGlbInputChange}
                className="hidden"
              />
              <div
                onClick={() => glbInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setGlbDragOver(true);
                }}
                onDragLeave={() => setGlbDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setGlbDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) processGlbFile(file);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-3 py-4 text-center transition ${
                  glbDragOver
                    ? 'border-cream-caramel bg-[#F6ECD9]'
                    : 'border-[#DDD2C2] bg-[#FAF7F2]/80 hover:border-cream-oak hover:bg-[#F6F0E6]'
                }`}
              >
                <Upload className="mb-1 h-4 w-4 text-cream-caramel" />
                <span className="text-[11px] font-semibold text-cream-espresso">
                  點擊選擇或拖放 .glb / .gltf 檔案
                </span>
                <span className="mt-0.5 text-[10px] text-cream-taupe">
                  模型會儲存在此瀏覽器，並放入客廳
                </span>
              </div>
            </section>

            {/* Create Custom Parametric Furniture Plugin */}
            <section className="rounded-2xl border border-[#E6DDD1] bg-white/80 p-3.5">
              <div className="mb-2 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-cream-caramel" />
                <h3 className="text-xs font-semibold text-cream-espresso">
                  新增自訂參數化傢私 Plugin
                </h3>
              </div>
              <form onSubmit={handleCreateCustomParametric} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-cream-taupe">
                      傢私名稱
                    </label>
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="例：訂造奶油鞋櫃"
                      className="w-full rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] text-cream-espresso placeholder:text-cream-taupe/70 focus:border-cream-caramel focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-cream-taupe">
                      分類
                    </label>
                    <select
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value as FurnitureCategory)}
                      className="w-full rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] px-2 py-1.5 text-[11px] text-cream-espresso focus:border-cream-caramel focus:outline-none"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* W / D / H mm */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-cream-taupe">
                      闊 (mm)
                    </label>
                    <input
                      type="number"
                      min={200}
                      max={3200}
                      step={50}
                      value={customWidthMm}
                      onChange={(e) => setCustomWidthMm(e.target.value)}
                      className="w-full rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] px-2 py-1.5 font-mono text-[11px] tabular-nums text-cream-espresso focus:border-cream-caramel focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-cream-taupe">
                      深 (mm)
                    </label>
                    <input
                      type="number"
                      min={200}
                      max={2600}
                      step={50}
                      value={customDepthMm}
                      onChange={(e) => setCustomDepthMm(e.target.value)}
                      className="w-full rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] px-2 py-1.5 font-mono text-[11px] tabular-nums text-cream-espresso focus:border-cream-caramel focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-cream-taupe">
                      高 (mm)
                    </label>
                    <input
                      type="number"
                      min={150}
                      max={2450}
                      step={50}
                      value={customHeightMm}
                      onChange={(e) => setCustomHeightMm(e.target.value)}
                      className="w-full rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] px-2 py-1.5 font-mono text-[11px] tabular-nums text-cream-espresso focus:border-cream-caramel focus:outline-none"
                    />
                  </div>
                </div>

                {/* Color Picker + Quick Cream Swatches */}
                <div>
                  <label className="mb-1 block text-[10px] font-medium text-cream-taupe">
                    主材質顏色
                  </label>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {QUICK_CREAM_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setCustomColor(c.hex)}
                          title={c.name}
                          className={`h-5 w-5 rounded-full border transition ${
                            customColor.toLowerCase() === c.hex.toLowerCase()
                              ? 'scale-110 border-cream-espresso ring-1 ring-cream-caramel'
                              : 'border-black/15 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                    <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] px-2 py-1 font-mono text-[10px] text-cream-taupe">
                      <input
                        type="color"
                        value={customColor}
                        onChange={(e) => setCustomColor(e.target.value)}
                        className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                      />
                      <span>{customColor.toUpperCase()}</span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-cream-espresso py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#3F352E]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>註冊自訂 Plugin 並放入客廳</span>
                </button>
              </form>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
