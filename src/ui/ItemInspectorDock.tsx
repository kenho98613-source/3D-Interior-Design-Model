import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Layers,
  Lock,
  Move,
  RotateCcw,
  RotateCw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  FRAMING_PLAN,
  TV_WALL_MILLWORK,
  useModelStore,
} from '../store/useModelStore';
import type { FurnitureCategory, RoomId } from '../types/model';
import { FurnitureThumbnailSvg } from './FurnitureThumbnailSvg';
import { SurveyStatusCard } from './SurveyStatusCard';

const CATEGORY_LABEL_ZH: Record<FurnitureCategory, string> = {
  sofa: 'L型／梳化',
  table: '茶几／枱',
  tv: '電視櫃',
  rug: '地毯',
  bed: '睡床',
  wardrobe: '衣櫃／吊櫃',
  desk: '電腦台／書枱',
  vanity: '無腳梳妝台',
  chair: '座椅／梳妝凳',
  dining: '餐枱',
  helper: '工人房模組',
  lighting: '燈飾',
  decor: '裝飾／綠植',
  coffee_table: '茶几',
  tv_console: '電視櫃',
  desk_chair: '書枱／床頭几',
};

const ROOM_LABEL_ZH: Record<RoomId, string> = {
  living: '中央客飯廳',
  master: '主人房',
  single: '單人房',
  helper: '工人姐姐房',
  kitchen: '梗廚 (VBK)',
  bath: '浴室 (VBK)',
};

function formatMm(meters: number): string {
  return Math.round(meters * 1000).toLocaleString('en-US');
}

function formatMmInt(mm: number): string {
  return Math.round(mm).toLocaleString('en-US');
}

/** Convert millimeters to Hong Kong imperial feet & inches (e.g. `5呎 5.4吋`) */
function formatHkFeetInches(mm: number): string {
  const totalInches = mm / 25.4;
  let feet = Math.floor(totalInches / 12);
  let inches = Number((totalInches - feet * 12).toFixed(1));
  if (inches >= 12) {
    feet += 1;
    inches = 0;
  }
  if (feet === 0) {
    return `${inches.toFixed(1)}吋`;
  }
  return `${feet}呎 ${inches.toFixed(1)}吋`;
}

function normalizeDeg(rad: number): number {
  const deg = Math.round((rad * 180) / Math.PI) % 360;
  return deg < 0 ? deg + 360 : deg;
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
  ['lighting', 'decor'],
];

function isCompatibleSwap(a: FurnitureCategory, b: FurnitureCategory): boolean {
  if (a === b) return true;
  return SWAP_GROUPS.some((group) => group.includes(a) && group.includes(b));
}

type DockTab = 'item' | 'measure';

/**
 * Dedicated Fixed External Item Info & Measure Panel (`物品信息欄`)
 * Mounted strictly OUTSIDE the 3D <Canvas> container as a flex sibling in App.tsx:
 * - Desktop (`md:`): Fixed left Warm Cream Atelier sidebar (`276px`, collapsible to `44px` rail)
 * - Mobile (`< md`): Dedicated fixed bottom dock BELOW the 3D canvas (never overlaps 3D viewport)
 */
export const ItemInspectorDock: React.FC = () => {
  const inspectorOpen = useModelStore((s) => s.inspectorOpen);
  const setInspectorOpen = useModelStore((s) => s.setInspectorOpen);
  const setCatalogOpen = useModelStore((s) => s.setCatalogOpen);
  const showLockOverlay = useModelStore((s) => s.showLockOverlay);
  const toggleLockOverlay = useModelStore((s) => s.toggleLockOverlay);

  const selectedFurnitureId = useModelStore((s) => s.selectedFurnitureId);
  const furniture = useModelStore((s) => s.furniture);
  const catalogItems = useModelStore((s) => s.catalogItems);
  const plugins = useModelStore((s) => s.plugins);

  const selectFurniture = useModelStore((s) => s.selectFurniture);
  const rotateFurniture = useModelStore((s) => s.rotateFurniture);
  const updateFurnitureColor = useModelStore((s) => s.updateFurnitureColor);
  const swapFurnitureModel = useModelStore((s) => s.swapFurnitureModel);
  const removeFurniture = useModelStore((s) => s.removeFurniture);

  const measureMode = useModelStore((s) => s.measureMode);
  const setMeasureMode = useModelStore((s) => s.setMeasureMode);
  const measureVerticalEnabled = useModelStore((s) => s.measureVerticalEnabled);
  const setMeasureVerticalEnabled = useModelStore((s) => s.setMeasureVerticalEnabled);
  const measurements = useModelStore((s) => s.measurements);
  const pendingMeasureStart = useModelStore((s) => s.pendingMeasureStart);
  const setPendingMeasureStart = useModelStore((s) => s.setPendingMeasureStart);
  const removeMeasurement = useModelStore((s) => s.removeMeasurement);
  const undoMeasurement = useModelStore((s) => s.undoMeasurement);
  const clearMeasurements = useModelStore((s) => s.clearMeasurements);

  const [dockTab, setDockTab] = useState<DockTab>('item');
  const [mobileExpanded, setMobileExpanded] = useState<boolean>(false);

  // Auto-focus Measure tab & open dock when measureMode turns ON
  useEffect(() => {
    if (measureMode) {
      setDockTab('measure');
      setInspectorOpen(true);
      setMobileExpanded(true);
    }
  }, [measureMode, setInspectorOpen]);

  // Auto-focus Item tab & open dock when user selects a furniture piece
  useEffect(() => {
    if (selectedFurnitureId) {
      setDockTab('item');
      setInspectorOpen(true);
      setMobileExpanded(true);
    }
  }, [selectedFurnitureId, setInspectorOpen]);

  const selectedInstance = useMemo(
    () => furniture.find((f) => f.instanceId === selectedFurnitureId) ?? null,
    [furniture, selectedFurnitureId]
  );

  const selectedCatalog = useMemo(
    () =>
      selectedInstance
        ? catalogItems.find((c) => c.id === selectedInstance.catalogId) ?? null
        : null,
    [catalogItems, selectedInstance]
  );

  const enabledPluginIds = useMemo(
    () => new Set(plugins.filter((p) => p.enabled).map((p) => p.id)),
    [plugins]
  );

  const swapCandidates = useMemo(() => {
    if (!selectedCatalog) return [];
    return catalogItems.filter(
      (item) =>
        enabledPluginIds.has(item.pluginId) &&
        item.id !== selectedCatalog.id &&
        isCompatibleSwap(selectedCatalog.category, item.category)
    );
  }, [catalogItems, enabledPluginIds, selectedCatalog]);

  const latestMeasurement =
    measurements.length > 0 ? measurements[measurements.length - 1] : null;

  const handleRotateStep = (deltaDeg: number) => {
    if (!selectedInstance) return;
    const nextRad = selectedInstance.rotationY + (deltaDeg * Math.PI) / 180;
    rotateFurniture(selectedInstance.instanceId, nextRad, true);
  };

  // =========================================================================
  // Shared Panel Content Renderer (used inside both Desktop Sidebar & Mobile Sheet)
  // =========================================================================
  const renderPanelBody = () => {
    if (dockTab === 'measure') {
      return (
        <div className="space-y-3">
          {/* Measure Mode Toggle CTA */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DDD1] bg-white/90 p-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    measureMode ? 'animate-pulse bg-[#B86B35]' : 'bg-cream-sand'
                  }`}
                />
                <span className="text-xs font-semibold text-cream-espresso">
                  {measureMode ? '度尺模式進行中' : '度尺工具已就緒'}
                </span>
              </div>
              <p className="mt-0.5 text-[10.5px] text-cream-taupe">
                點擊空間內兩點即時量度距離
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMeasureMode(!measureMode)}
              style={{ touchAction: 'manipulation' }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                measureMode
                  ? 'bg-[#B86B35] text-white shadow-sm hover:bg-[#9E5929]'
                  : 'bg-cream-espresso text-white hover:bg-[#3F352E]'
              }`}
            >
              {measureMode ? '結束度尺' : '開始度尺'}
            </button>
          </div>

          {/* Horizontal vs 3D Spatial Vertical Toggle */}
          <div
            role="group"
            aria-label="度尺維度切換"
            className="grid grid-cols-2 gap-1 rounded-xl bg-[#EAE2D6]/75 p-1"
          >
            <button
              type="button"
              onClick={() => setMeasureVerticalEnabled(false)}
              style={{ touchAction: 'manipulation' }}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                !measureVerticalEnabled
                  ? 'bg-white text-cream-espresso shadow-sm'
                  : 'text-cream-taupe hover:text-cream-espresso'
              }`}
            >
              平面水平度尺
            </button>
            <button
              type="button"
              onClick={() => setMeasureVerticalEnabled(true)}
              style={{ touchAction: 'manipulation' }}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                measureVerticalEnabled
                  ? 'bg-white text-cream-espresso shadow-sm'
                  : 'text-cream-taupe hover:text-cream-espresso'
              }`}
            >
              3D 空間 (含高度)
            </button>
          </div>

          {/* Active Pending Point Banner */}
          {measureMode && (
            <div
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] ${
                pendingMeasureStart
                  ? 'border-amber-400/80 bg-[#FFF5E4] text-amber-950'
                  : 'border-[#E6DDD1] bg-[#F5EFE6]/80 text-cream-taupe'
              }`}
            >
              {pendingMeasureStart ? (
                <>
                  <div className="min-w-0">
                    <span className="font-semibold text-[#9E5220]">
                      已選起點 — 請點選終點
                    </span>
                    <div className="mt-0.5 font-mono text-[10px] tabular-nums text-amber-900/80">
                      X:{formatMm(pendingMeasureStart[0])} · Z:
                      {formatMm(pendingMeasureStart[2])}
                      {measureVerticalEnabled
                        ? ` · Y:${formatMm(pendingMeasureStart[1])}`
                        : ''}{' '}
                      mm
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingMeasureStart(null)}
                    style={{ touchAction: 'manipulation' }}
                    className="shrink-0 rounded-lg border border-amber-400/70 bg-white/85 px-2 py-1 text-[10px] font-medium text-amber-900 hover:bg-white"
                  >
                    重選
                  </button>
                </>
              ) : (
                <span>點擊 3D / 2D 畫面任意一點設為起點（可照常旋轉及縮放）</span>
              )}
            </div>
          )}

          {/* Saved Measurements List */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-cream-espresso">
                已記錄量度線 ({measurements.length})
              </span>
              {(measurements.length > 0 || pendingMeasureStart) && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={undoMeasurement}
                    style={{ touchAction: 'manipulation' }}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E6DDD1] bg-white/85 px-2 py-0.5 text-[10px] font-medium text-cream-espresso hover:bg-white"
                  >
                    <Undo2 className="h-3 w-3 text-cream-caramel" />
                    復原
                  </button>
                  {measurements.length > 0 && (
                    <button
                      type="button"
                      onClick={clearMeasurements}
                      style={{ touchAction: 'manipulation' }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E6DDD1] bg-white/85 px-2 py-0.5 text-[10px] font-medium text-cream-terracotta hover:bg-amber-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      清除
                    </button>
                  )}
                </div>
              )}
            </div>

            {measurements.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DDD2C2] bg-white/55 px-3 py-4 text-center text-[11px] text-cream-taupe">
                尚未記錄尺寸線。開啟度尺後點擊兩點，即可量度通道淨闊、牆櫃或傢私間距。
              </div>
            ) : (
              <div className="space-y-1.5">
                {measurements.map((m, idx) => {
                  const primaryMm =
                    m.verticalMm > 15 ? m.distanceMm : m.horizontalMm;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DDD1] bg-white/90 px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-1.5">
                          <span className="rounded bg-[#F4EAD8] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#9E5220]">
                            #{idx + 1}
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums text-cream-espresso">
                            {formatMmInt(primaryMm)} mm
                          </span>
                          <span className="text-[10.5px] font-medium text-cream-caramel">
                            {formatHkFeetInches(primaryMm)}
                          </span>
                        </div>
                        {m.verticalMm > 15 && (
                          <p className="mt-0.5 font-mono text-[10px] tabular-nums text-cream-taupe">
                            水平 {formatMmInt(m.horizontalMm)} mm · Δ高{' '}
                            {formatMmInt(m.verticalMm)} mm (
                            {formatHkFeetInches(m.verticalMm)})
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMeasurement(m.id)}
                        style={{ touchAction: 'manipulation' }}
                        className="shrink-0 rounded-lg p-1.5 text-cream-taupe transition hover:bg-amber-50 hover:text-cream-terracotta"
                        aria-label={`刪除量度線 #${idx + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      );
    }

    // -----------------------------------------------------------------------
    // ITEM INSPECTOR TAB
    // -----------------------------------------------------------------------
    if (selectedInstance && selectedCatalog) {
      const rotDeg = normalizeDeg(selectedInstance.rotationY);
      const dims = selectedCatalog.dimensions;

      return (
        <div className="space-y-3">
          {/* Selected Item Header Card */}
          <div className="flex items-center gap-3 rounded-xl border border-[#E6DDD1] bg-white/90 p-2.5">
            <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg bg-[#F5F0E8]">
              <FurnitureThumbnailSvg
                category={selectedCatalog.category}
                generatorKey={selectedCatalog.generatorKey}
                colorHex={selectedInstance.colorHex}
                sourceType={selectedCatalog.sourceType}
                className="h-12 w-14"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="rounded-md bg-[#F4EAD8] px-1.5 py-0.5 text-[9.5px] font-semibold text-cream-terracotta">
                  {CATEGORY_LABEL_ZH[selectedCatalog.category]}
                </span>
                <span className="truncate text-[10px] text-cream-taupe">
                  {ROOM_LABEL_ZH[selectedInstance.roomId]}
                </span>
              </div>
              <h3 className="mt-0.5 truncate text-xs font-bold text-cream-espresso">
                {selectedCatalog.nameZh}
              </h3>
              <p className="mt-0.5 font-mono text-[10.5px] tabular-nums text-cream-taupe">
                {formatMm(dims.width)} × {formatMm(dims.depth)} ×{' '}
                {formatMm(dims.height)} mm
              </p>
            </div>
          </div>

          {/* Non-Blocking Hint */}
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F4EFE6] px-2.5 py-1.5 text-[10.5px] text-cream-taupe">
            <Move className="h-3.5 w-3.5 shrink-0 text-cream-caramel" />
            <span>可直接於 3D / 2D 畫面拖拉移動物品，此欄絕不遮擋操作</span>
          </div>

          {/* Coordinates & Rotation Controls */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#E6DDD1] bg-white/85 p-2.5">
              <span className="text-[10px] font-medium text-cream-taupe">
                平面座標 (mm)
              </span>
              <div className="mt-1 font-mono text-[11px] font-semibold tabular-nums text-cream-espresso">
                X {formatMm(selectedInstance.position[0])}
              </div>
              <div className="font-mono text-[11px] font-semibold tabular-nums text-cream-espresso">
                Z {formatMm(selectedInstance.position[2])}
              </div>
            </div>

            <div className="rounded-xl border border-[#E6DDD1] bg-white/85 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium text-cream-taupe">
                  旋轉角度
                </span>
                <span className="font-mono text-[11px] font-bold tabular-nums text-cream-caramel">
                  {rotDeg}°
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleRotateStep(-15)}
                  style={{ touchAction: 'manipulation' }}
                  title="逆時針旋轉 15°"
                  className="flex flex-1 items-center justify-center gap-0.5 rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] py-1 text-[10.5px] font-semibold text-cream-espresso transition hover:bg-[#F1E8DA]"
                >
                  <RotateCcw className="h-3 w-3 text-cream-caramel" />
                  15°
                </button>
                <button
                  type="button"
                  onClick={() => handleRotateStep(15)}
                  style={{ touchAction: 'manipulation' }}
                  title="順時針旋轉 15°"
                  className="flex flex-1 items-center justify-center gap-0.5 rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] py-1 text-[10.5px] font-semibold text-cream-espresso transition hover:bg-[#F1E8DA]"
                >
                  <RotateCw className="h-3 w-3 text-cream-caramel" />
                  15°
                </button>
              </div>
            </div>
          </div>

          {/* Material Color Swatches */}
          {selectedCatalog.swatches.length > 0 && (
            <div className="rounded-xl border border-[#E6DDD1] bg-white/85 p-2.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-cream-espresso">
                  材質色板
                </span>
                <span className="text-[10px] text-cream-taupe">
                  {selectedCatalog.swatches.find(
                    (s) =>
                      s.hex.toLowerCase() ===
                      selectedInstance.colorHex.toLowerCase()
                  )?.nameZh ?? selectedInstance.colorHex.toUpperCase()}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedCatalog.swatches.map((sw) => {
                  const isActive =
                    sw.hex.toLowerCase() ===
                    selectedInstance.colorHex.toLowerCase();
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() =>
                        updateFurnitureColor(selectedInstance.instanceId, sw.hex)
                      }
                      style={{ touchAction: 'manipulation' }}
                      title={sw.nameZh}
                      className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10.5px] transition ${
                        isActive
                          ? 'border-cream-espresso bg-[#F4EAD8] font-semibold text-cream-espresso shadow-sm'
                          : 'border-[#E6DDD1] bg-[#FAF7F2] text-cream-taupe hover:border-cream-oak'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span>{sw.nameZh}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* One-Click Same-Category Swap Options */}
          {swapCandidates.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] font-semibold text-cream-espresso">
                  <ArrowLeftRight className="h-3 w-3 text-cream-caramel" />
                  一鍵換款 ({swapCandidates.length})
                </span>
                <button
                  type="button"
                  onClick={() => setCatalogOpen(true)}
                  style={{ touchAction: 'manipulation' }}
                  className="text-[10px] font-medium text-cream-caramel hover:underline"
                >
                  全部目錄 →
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {swapCandidates.map((cand) => (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() =>
                      swapFurnitureModel(selectedInstance.instanceId, cand.id)
                    }
                    style={{ touchAction: 'manipulation' }}
                    className="group flex flex-col items-start rounded-xl border border-[#E6DDD1] bg-white/90 p-2 text-left transition hover:border-cream-caramel hover:bg-[#FCF8F2]"
                  >
                    <div className="mb-1.5 flex h-11 w-full items-center justify-center rounded-lg bg-[#F5F0E8]">
                      <FurnitureThumbnailSvg
                        category={cand.category}
                        generatorKey={cand.generatorKey}
                        colorHex={cand.defaultColor}
                        sourceType={cand.sourceType}
                        className="h-9 w-16 transition-transform group-hover:scale-105"
                      />
                    </div>
                    <span className="line-clamp-1 text-[10.5px] font-semibold text-cream-espresso">
                      {cand.nameZh}
                    </span>
                    <span className="font-mono text-[9.5px] tabular-nums text-cream-taupe">
                      {formatMm(cand.dimensions.width)}×
                      {formatMm(cand.dimensions.depth)} mm
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Remove & Deselect Actions */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => removeFurniture(selectedInstance.instanceId)}
              style={{ touchAction: 'manipulation' }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200/90 bg-red-50/75 py-2 text-[11px] font-semibold text-red-700 transition hover:bg-red-100/80"
            >
              <Trash2 className="h-3.5 w-3.5" />
              刪除物品
            </button>
            <button
              type="button"
              onClick={() => selectFurniture(null)}
              style={{ touchAction: 'manipulation' }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6DDD1] bg-white py-2 text-[11px] font-semibold text-cream-espresso transition hover:bg-[#F5EFE6]"
            >
              <X className="h-3.5 w-3.5 text-cream-taupe" />
              取消選取
            </button>
          </div>
        </div>
      );
    }

    // -----------------------------------------------------------------------
    // IDLE PLACEHOLDER (NOTHING SELECTED)
    // -----------------------------------------------------------------------
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-dashed border-[#DDD2C2] bg-white/75 p-3.5 text-center">
          <SlidersHorizontal className="mx-auto mb-1.5 h-5 w-5 text-cream-caramel" />
          <p className="text-xs font-semibold text-cream-espresso">
            點選任何傢私檢視詳情
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-cream-taupe">
            物品尺寸、旋轉、材質色板及一鍵換款會固定顯示於此外部資訊欄，絕不遮擋 3D / 2D 畫布與拖拉操作。
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMeasureMode(true);
              setDockTab('measure');
            }}
            style={{ touchAction: 'manipulation' }}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DDD1] bg-white/90 px-2.5 py-2 text-[11px] font-semibold text-cream-espresso transition hover:border-cream-caramel hover:bg-[#FCF8F2]"
          >
            <Ruler className="h-3.5 w-3.5 text-cream-caramel" />
            開啟度尺
          </button>
          <button
            type="button"
            onClick={() => setCatalogOpen(true)}
            style={{ touchAction: 'manipulation' }}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DDD1] bg-white/90 px-2.5 py-2 text-[11px] font-semibold text-cream-espresso transition hover:border-cream-caramel hover:bg-[#FCF8F2]"
          >
            <Layers className="h-3.5 w-3.5 text-cream-caramel" />
            傢私目錄
          </button>
        </div>

        {/* Unit & Millwork Summary Cards */}
        <div className="space-y-2">
          <div className="rounded-xl border border-[#E6DDD1] bg-white/85 p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-cream-espresso">
                <Lock className="h-3.5 w-3.5 text-cream-caramel" />
                Framing Plan 結構鎖定
              </span>
              <button
                type="button"
                onClick={toggleLockOverlay}
                style={{ touchAction: 'manipulation' }}
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                  showLockOverlay
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-cream-sand/75 text-cream-taupe hover:text-cream-espresso'
                }`}
              >
                {showLockOverlay ? '高亮中' : '檢視'}
              </button>
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-cream-taupe">
              {FRAMING_PLAN.unitNameZh}（實用 {FRAMING_PLAN.saleableAreaSqft} 呎 /{' '}
              {FRAMING_PLAN.saleableAreaSqm} m²），主力牆、W1–W5 窗戶（含 W3 法定固定窗）、VBK 廚廁及大門已鎖定。
            </p>
          </div>

          <SurveyStatusCard />

          <div className="rounded-xl border border-[#E6DDD1] bg-white/85 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cream-espresso">
              <Sparkles className="h-3.5 w-3.5 text-cream-caramel" />
              電視牆訂造櫃配置
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-cream-taupe">
              全闊{' '}
              <span className="font-mono font-semibold text-cream-espresso">
                {formatMm(TV_WALL_MILLWORK.totalWidth)} mm
              </span>{' '}
              橫身三門吊櫃＋左右對稱 4 層 3000K 暖光玻璃模型展示櫃。
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* =====================================================================
          DESKTOP FIXED LEFT SIDEBAR (`md:flex`) — OUTSIDE 3D CANVAS
         ===================================================================== */}
      {inspectorOpen ? (
        <aside
          aria-label="物品信息欄"
          onWheel={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="z-20 hidden h-full w-[276px] shrink-0 flex-col border-r border-[#E6DDD1] bg-[#FAF7F2] text-cream-espresso md:flex"
        >
          {/* Sidebar Header */}
          <div className="flex items-center justify-between border-b border-[#E6DDD1] px-4 py-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-cream-caramel" />
              <div>
                <h2 className="text-xs font-bold tracking-tight text-cream-espresso">
                  物品信息欄
                </h2>
                <p className="text-[10px] text-cream-taupe">外部固定視窗 · 不遮擋畫布</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInspectorOpen(false)}
              title="收合左側信息欄"
              aria-label="收合左側信息欄"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E6DDD1] bg-white/80 text-cream-taupe transition hover:bg-white hover:text-cream-espresso"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          {/* Dock Mode Tabs: 物品信息 | 度尺工具 */}
          <div className="flex border-b border-[#E6DDD1] bg-[#F5F0E8]/60 px-3 pt-1">
            <button
              type="button"
              onClick={() => setDockTab('item')}
              className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2 text-[11.5px] font-semibold transition ${
                dockTab === 'item'
                  ? 'border-cream-caramel text-cream-espresso'
                  : 'border-transparent text-cream-taupe hover:text-cream-espresso'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>物品信息</span>
              {selectedCatalog && (
                <span className="h-1.5 w-1.5 rounded-full bg-cream-caramel" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setDockTab('measure')}
              className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2 text-[11.5px] font-semibold transition ${
                dockTab === 'measure'
                  ? 'border-cream-caramel text-cream-espresso'
                  : 'border-transparent text-cream-taupe hover:text-cream-espresso'
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              <span>度尺工具</span>
              {(measurements.length > 0 || measureMode) && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums ${
                    measureMode
                      ? 'bg-[#B86B35] text-white'
                      : 'bg-cream-sand/85 text-cream-espresso'
                  }`}
                >
                  {measurements.length}
                </span>
              )}
            </button>
          </div>

          {/* Scrollable Body */}
          <div
            className="flex-1 overflow-y-auto overscroll-contain p-3.5"
            style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
          >
            {renderPanelBody()}
          </div>
        </aside>
      ) : (
        /* Collapsed Desktop Slim Icon Rail (`44px`) */
        <aside
          aria-label="已收合的物品信息欄"
          className="z-20 hidden h-full w-[44px] shrink-0 flex-col items-center gap-2 border-r border-[#E6DDD1] bg-[#FAF7F2] py-3 text-cream-espresso md:flex"
        >
          <button
            type="button"
            onClick={() => setInspectorOpen(true)}
            title="展開左側物品信息欄"
            aria-label="展開左側物品信息欄"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6DDD1] bg-white text-cream-espresso shadow-sm transition hover:border-cream-caramel"
          >
            <ChevronRight className="h-4 w-4 text-cream-caramel" />
          </button>
          <div className="my-1 h-px w-6 bg-[#E6DDD1]" />
          <button
            type="button"
            onClick={() => {
              setDockTab('item');
              setInspectorOpen(true);
            }}
            title="物品信息"
            aria-label="檢視物品信息"
            className={`relative flex h-8 w-8 items-center justify-center rounded-xl transition ${
              selectedCatalog
                ? 'bg-[#F4EAD8] text-cream-terracotta'
                : 'text-cream-taupe hover:bg-white hover:text-cream-espresso'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {selectedCatalog && (
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-cream-caramel" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setDockTab('measure');
              setInspectorOpen(true);
            }}
            title="度尺工具"
            aria-label="開啟度尺面板"
            className={`relative flex h-8 w-8 items-center justify-center rounded-xl transition ${
              measureMode
                ? 'bg-[#B86B35] text-white'
                : 'text-cream-taupe hover:bg-white hover:text-cream-espresso'
            }`}
          >
            <Ruler className="h-4 w-4" />
            {measurements.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cream-espresso px-1 font-mono text-[9px] text-white">
                {measurements.length}
              </span>
            )}
          </button>
        </aside>
      )}

      {/* =====================================================================
          MOBILE DEDICATED BOTTOM DOCK (`md:hidden`) — STRICTLY BELOW 3D CANVAS
         ===================================================================== */}
      <section
        aria-label="行動版物品信息與度尺底部固定欄"
        onTouchStart={(e) => e.stopPropagation()}
        className="z-20 flex w-full shrink-0 flex-col border-t border-[#E6DDD1] bg-[#FAF7F2] text-cream-espresso shadow-[0_-4px_16px_rgba(44,38,33,0.06)] md:hidden"
      >
        {/* Compact Always-Visible Summary Header Bar (~46px) */}
        <div className="flex h-[46px] shrink-0 items-center justify-between gap-2 px-3">
          <button
            type="button"
            onClick={() => setMobileExpanded((v) => !v)}
            style={{ touchAction: 'manipulation' }}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            {dockTab === 'measure' || measureMode ? (
              <Ruler className="h-4 w-4 shrink-0 text-[#B86B35]" />
            ) : (
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-cream-caramel" />
            )}
            <div className="min-w-0 flex-1 truncate text-xs">
              {measureMode ? (
                <span className="font-semibold text-[#9E5220]">
                  度尺模式 ·{' '}
                  {pendingMeasureStart
                    ? '請點選終點'
                    : latestMeasurement
                      ? `最新 ${formatMmInt(latestMeasurement.distanceMm)} mm`
                      : '點擊兩點量度'}
                </span>
              ) : selectedCatalog ? (
                <span>
                  <span className="font-semibold text-cream-espresso">
                    {selectedCatalog.nameZh}
                  </span>
                  <span className="ml-1.5 font-mono text-[10.5px] text-cream-taupe">
                    {formatMm(selectedCatalog.dimensions.width)}×
                    {formatMm(selectedCatalog.dimensions.depth)} mm
                  </span>
                </span>
              ) : latestMeasurement ? (
                <span className="text-cream-taupe">
                  物品信息欄 · 已記錄 {measurements.length} 條尺寸線
                </span>
              ) : (
                <span className="text-cream-taupe">
                  物品信息欄 · 點選傢私查看
                </span>
              )}
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (mobileExpanded && dockTab === 'measure') {
                  setMeasureMode(!measureMode);
                } else {
                  setDockTab('measure');
                  setMeasureMode(true);
                  setMobileExpanded(true);
                }
              }}
              style={{ touchAction: 'manipulation' }}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                measureMode
                  ? 'bg-[#B86B35] text-white'
                  : 'border border-[#E6DDD1] bg-white text-cream-espresso'
              }`}
            >
              <Ruler className="h-3 w-3" />
              <span>度尺</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileExpanded((v) => !v)}
              style={{ touchAction: 'manipulation' }}
              aria-expanded={mobileExpanded}
              aria-label={mobileExpanded ? '收合底部信息欄' : '展開底部信息欄'}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E6DDD1] bg-white text-cream-espresso"
            >
              {mobileExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Expanded Dedicated Panel Strictly Below 3D Canvas (~206px max) */}
        {mobileExpanded && (
          <div className="flex h-[206px] flex-col border-t border-[#E6DDD1]">
            <div className="flex shrink-0 border-b border-[#E6DDD1] bg-[#F5F0E8]/60 px-3">
              <button
                type="button"
                onClick={() => setDockTab('item')}
                style={{ touchAction: 'manipulation' }}
                className={`flex flex-1 items-center justify-center gap-1 border-b-2 py-1.5 text-[11px] font-semibold ${
                  dockTab === 'item'
                    ? 'border-cream-caramel text-cream-espresso'
                    : 'border-transparent text-cream-taupe'
                }`}
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>物品信息</span>
              </button>
              <button
                type="button"
                onClick={() => setDockTab('measure')}
                style={{ touchAction: 'manipulation' }}
                className={`flex flex-1 items-center justify-center gap-1 border-b-2 py-1.5 text-[11px] font-semibold ${
                  dockTab === 'measure'
                    ? 'border-cream-caramel text-cream-espresso'
                    : 'border-transparent text-cream-taupe'
                }`}
              >
                <Ruler className="h-3 w-3" />
                <span>度尺工具 ({measurements.length})</span>
              </button>
            </div>
            <div
              className="flex-1 overflow-y-auto overscroll-contain p-3"
              style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
            >
              {renderPanelBody()}
            </div>
          </div>
        )}
      </section>
    </>
  );
};
