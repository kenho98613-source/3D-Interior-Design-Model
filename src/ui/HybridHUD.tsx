import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair,
  Bath,
  BedDouble,
  BedSingle,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Download,
  Eye,
  Focus,
  Footprints,
  Home,
  Lamp,
  Layers,
  LocateFixed,
  Lock,
  Map as MapIcon,
  MoreHorizontal,
  Redo2,
  RotateCcw,
  Ruler,
  ShieldAlert,
  Sun,
  Sunrise,
  Undo2,
  Upload,
  UtensilsCrossed,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  cameraPoseRef,
  FRAMING_PLAN,
  useModelStore,
} from '../store/useModelStore';
import type {
  CameraMode,
  HelperRoomVariant,
  LightingPreset,
  RoomId,
} from '../types/model';
import { CatalogDrawer } from './CatalogDrawer';
import { ExportMenuItems } from './ExportMenuItems';
import { MiniMap2D } from './MiniMap2D';
import { LoftHeadroomNotice } from './SurveyStatusCard';

const CAMERA_MODES: {
  id: CameraMode;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: '3d', label: '3D 模型', shortLabel: '3D', icon: Box },
  { id: '2d', label: '2D 平面圖', shortLabel: '2D', icon: MapIcon },
  { id: 'fp', label: '第一身視角', shortLabel: '第一身', icon: Footprints },
];

const LIGHTING_PRESETS: {
  id: LightingPreset;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'daylight', label: '日光', shortLabel: '日光', icon: Sun },
  { id: 'warm-evening', label: '3000K 暖燈', shortLabel: '暖燈', icon: Lamp },
  { id: 'morning', label: '晨光', shortLabel: '晨光', icon: Sunrise },
];

const ROOM_STRIP_ITEMS: {
  id: RoomId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'living', label: '客廳', icon: Armchair },
  { id: 'helper', label: '工人姐姐房', icon: Home },
  { id: 'master', label: '主人房', icon: BedDouble },
  { id: 'single', label: '單人房', icon: BedSingle },
  { id: 'kitchen', label: '廚房', icon: UtensilsCrossed },
  { id: 'bath', label: '浴室', icon: Bath },
];

const HELPER_VARIANTS: {
  id: HelperRoomVariant;
  label: string;
  shortLabel: string;
  tooltip: string;
}[] = [
  {
    id: 'optionA',
    label: '方案 A：平地步入牆櫃',
    shortLabel: '方案 A',
    tooltip: FRAMING_PLAN.helperRoom.optionA.subtitleZh,
  },
  {
    id: 'optionB',
    label: '方案 B：參考圖閣樓牆櫃',
    shortLabel: '方案 B',
    tooltip: FRAMING_PLAN.helperRoom.optionB.subtitleZh,
  },
];

type WalkDirectionId = 'forward' | 'backward' | 'left' | 'right';

function detectTouchOrCompact(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  return coarse || window.innerWidth < 1024;
}

/**
 * Confirmed Hybrid UI Style (strictly scoped via `absolute inset-0` inside the
 * `relative flex-1` 3D viewport container so it NEVER overlaps external `ItemInspectorDock`):
 * - Style 3 Spatial Glass Floating HUD (top glass island, compact secondary pill with
 *   Helper Room A/B, Lighting, `度尺`, `鎖定原點`, Cutaway Walls, Undo/Redo, Layout menu;
 *   middle-right Zoom +/- & Reset View controls; bottom-left room quick-teleport strip +
 *   FP mobile walk pad; bottom-right live 2D mini-map; locked Framing Plan amber toast)
 * - Style 1 Warm Cream Atelier Collapsible Right-Hand Catalog & Plugins Drawer
 */
export const HybridHUD: React.FC = () => {
  const cameraMode = useModelStore((s) => s.cameraMode);
  const activeRoom = useModelStore((s) => s.activeRoom);
  const helperVariant = useModelStore((s) => s.helperVariant);
  const lightingPreset = useModelStore((s) => s.lightingPreset);
  const showLockOverlay = useModelStore((s) => s.showLockOverlay);
  const showCutawayWalls = useModelStore((s) => s.showCutawayWalls);
  const lockOrbitOrigin = useModelStore((s) => s.lockOrbitOrigin);
  const measureMode = useModelStore((s) => s.measureMode);
  const pendingMeasureStart = useModelStore((s) => s.pendingMeasureStart);
  const measurementCount = useModelStore((s) => s.measurements.length);
  const lockedNotice = useModelStore((s) => s.lockedNotice);
  const catalogOpen = useModelStore((s) => s.catalogOpen);
  const furnitureCount = useModelStore((s) => s.furniture.length);
  const canUndo = useModelStore((s) => s.historyPast.length > 0);
  const canRedo = useModelStore((s) => s.historyFuture.length > 0);

  const setCameraMode = useModelStore((s) => s.setCameraMode);
  const requestTeleport = useModelStore((s) => s.requestTeleport);
  const setHelperVariant = useModelStore((s) => s.setHelperVariant);
  const setLightingPreset = useModelStore((s) => s.setLightingPreset);
  const toggleLockOverlay = useModelStore((s) => s.toggleLockOverlay);
  const toggleCutawayWalls = useModelStore((s) => s.toggleCutawayWalls);
  const setLockOrbitOrigin = useModelStore((s) => s.setLockOrbitOrigin);
  const setMeasureMode = useModelStore((s) => s.setMeasureMode);
  const clearLockedNotice = useModelStore((s) => s.clearLockedNotice);
  const setCatalogOpen = useModelStore((s) => s.setCatalogOpen);
  const undo = useModelStore((s) => s.undo);
  const redo = useModelStore((s) => s.redo);
  const resetLayout = useModelStore((s) => s.resetLayout);
  const exportLayoutJson = useModelStore((s) => s.exportLayoutJson);
  const importLayoutJson = useModelStore((s) => s.importLayoutJson);

  const [menuOpen, setMenuOpen] = useState(false);
  const [fpHintDismissed, setFpHintDismissed] = useState(false);
  const [isTouchOrCompact, setIsTouchOrCompact] = useState<boolean>(detectTouchOrCompact);
  const [activeWalkDir, setActiveWalkDir] = useState<WalkDirectionId | null>(null);
  const [actionToast, setActionToast] = useState<{
    text: string;
    tone: 'ok' | 'err';
  } | null>(null);

  const importJsonInputRef = useRef<HTMLInputElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const fpsSpanRef = useRef<HTMLSpanElement | null>(null);

  const showToast = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setActionToast({ text, tone });
    window.setTimeout(() => {
      setActionToast((curr) => (curr?.text === text ? null : curr));
    }, 3000);
  };

  // Track responsive/touch viewport changes for mobile FP walk pad
  useEffect(() => {
    const onResize = () => setIsTouchOrCompact(detectTouchOrCompact());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Re-show FP control hint whenever user freshly enters First-Person mode
  useEffect(() => {
    if (cameraMode === 'fp') {
      setFpHintDismissed(false);
    }
  }, [cameraMode]);

  // Dispatch FP mobile walk custom event safely
  const emitFpMove = useCallback((forward: number, strafe: number) => {
    window.dispatchEvent(
      new CustomEvent('kohei:fp-move', {
        detail: { forward, strafe },
      })
    );
  }, []);

  const stopFpMove = useCallback(() => {
    setActiveWalkDir(null);
    emitFpMove(0, 0);
  }, [emitFpMove]);

  // Always stop FP walk motion on mode change, window blur, or unmount
  useEffect(() => {
    if (cameraMode !== 'fp') {
      stopFpMove();
    }
  }, [cameraMode, stopFpMove]);

  useEffect(() => {
    window.addEventListener('blur', stopFpMove);
    return () => {
      window.removeEventListener('blur', stopFpMove);
      emitFpMove(0, 0);
    };
  }, [emitFpMove, stopFpMove]);

  // Auto-dismiss Locked Framing Plan toast after 3.5 seconds
  useEffect(() => {
    if (!lockedNotice) return;
    const timer = window.setTimeout(() => {
      clearLockedNotice();
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [lockedNotice, clearLockedNotice]);

  // Close layout menu when clicking/tapping outside
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  // Global keyboard shortcuts for Undo / Redo & Esc to exit Measure Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Escape' && useModelStore.getState().measureMode) {
        setMeasureMode(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, setMeasureMode]);

  // Zero-rerender lightweight FPS telemetry update (~2x/sec)
  useEffect(() => {
    let rafId = 0;
    let lastUpdate = 0;
    const tick = (now: number) => {
      if (now - lastUpdate > 450 && fpsSpanRef.current) {
        fpsSpanRef.current.textContent = `${cameraPoseRef.current.fps} FPS`;
        lastUpdate = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const activeRoomNameZh = useMemo(() => {
    const found = FRAMING_PLAN.rooms.find((r) => r.id === activeRoom);
    return found?.nameZh ?? '中央客飯廳';
  }, [activeRoom]);

  const handleRoomTeleport = (roomId: RoomId) => {
    requestTeleport({ roomId });
  };

  const handleZoom = (delta: -1 | 1) => {
    window.dispatchEvent(
      new CustomEvent('kohei:zoom', {
        detail: { delta },
      })
    );
  };

  const handleResetView = () => {
    window.dispatchEvent(new CustomEvent('kohei:reset-view'));
  };

  const handleWalkButtonDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    dir: WalkDirectionId,
    forward: number,
    strafe: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture error on synthetic events
    }
    setActiveWalkDir(dir);
    emitFpMove(forward, strafe);
  };

  const handleWalkButtonUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    stopFpMove();
  };

  const handleExportJson = () => {
    const json = exportLayoutJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ko-hei-304-layout-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setMenuOpen(false);
    showToast('已匯出 304 室佈局 JSON 檔案');
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = importLayoutJson(text);
      setMenuOpen(false);
      if (res.ok) {
        showToast('已成功匯入佈局設定');
      } else {
        showToast(res.error ?? '匯入失敗，請檢查 JSON 格式', 'err');
      }
    };
    reader.readAsText(file);
  };

  const handleResetLayout = () => {
    resetLayout();
    setMenuOpen(false);
    showToast('已重設為預設奶油風擺位（可按復原還原）');
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none">
      {/* ================================================================
          1. TOP FLOATING FROSTED GLASS PILL BAR (STYLE 3 SPATIAL GLASS)
             Strictly centered inside the 3D viewport pane
         ================================================================ */}
      <div
        className={`pointer-events-none absolute top-2.5 left-2 right-2 z-20 flex flex-col items-center gap-1.5 transition-all duration-300 sm:top-3.5 sm:left-3 sm:right-3 sm:gap-2 ${
          catalogOpen ? 'lg:pr-[380px]' : ''
        }`}
      >
        {/* Row 1: Primary Spatial Glass Island */}
        <div
          onTouchStart={(e) => e.stopPropagation()}
          className="pointer-events-auto spatial-glass flex max-w-full flex-nowrap items-center gap-1.5 rounded-full px-2 py-1 sm:gap-2 sm:px-3.5 sm:py-1.5"
        >
          {/* Project Badge */}
          <div className="flex shrink-0 items-center gap-1 pr-0.5 sm:gap-1.5 sm:pr-1">
            <span className="h-2 w-2 rounded-full bg-cream-caramel" />
            <span className="text-[11px] font-semibold tracking-tight text-cream-espresso sm:text-[13px]">
              <span className="xl:hidden">304室</span>
              <span className="hidden xl:inline">{FRAMING_PLAN.unitNameZh}</span>
            </span>
            <span className="hidden rounded-full bg-cream-sand/85 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-cream-taupe sm:inline-block">
              {FRAMING_PLAN.saleableAreaSqft} 呎
            </span>
          </div>

          <div className="hidden h-4 w-px shrink-0 bg-cream-sand/90 sm:block" />

          {/* Segmented Mode Switcher: 3D 模型 | 2D 平面圖 | 第一身視角 */}
          <div
            role="tablist"
            aria-label="視角模式切換"
            className="flex shrink-0 items-center gap-0.5 rounded-full bg-[#EAE2D6]/75 p-0.5"
          >
            {CAMERA_MODES.map((m) => {
              const Icon = m.icon;
              const isActive = cameraMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  style={{ touchAction: 'manipulation' }}
                  onClick={() => setCameraMode(m.id)}
                  className={`flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition sm:gap-1.5 sm:px-3 sm:text-xs ${
                    isActive
                      ? 'bg-cream-espresso text-white shadow-sm'
                      : 'text-cream-taupe hover:bg-white/55 hover:text-cream-espresso'
                  }`}
                >
                  <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden lg:inline">{m.label}</span>
                  <span className="lg:hidden">{m.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden h-4 w-px shrink-0 bg-cream-sand/90 lg:block" />

          {/* Framing Plan Locked Interactive Badge */}
          <button
            type="button"
            onClick={toggleLockOverlay}
            aria-pressed={showLockOverlay}
            aria-label="Framing Plan 已鎖定，點擊切換結構高亮"
            style={{ touchAction: 'manipulation' }}
            title="點擊切換顯示 Framing Plan 結構鎖定高亮標記（主力牆、窗戶、W3 固定窗、VBK 廚廁及大門）"
            className={`flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-medium transition sm:gap-1.5 sm:px-2.5 sm:text-xs ${
              showLockOverlay
                ? 'border-amber-500/70 bg-amber-100/90 text-amber-950 shadow-[0_0_16px_rgba(232,168,90,0.45)]'
                : 'border-cream-sand/90 bg-[#F4ECE0]/85 text-cream-espresso hover:border-cream-oak hover:bg-[#F5E9D6]'
            }`}
          >
            <Lock
              className={`h-3.5 w-3.5 ${
                showLockOverlay ? 'text-amber-700' : 'text-cream-caramel'
              }`}
            />
            <span className="hidden xl:inline">Framing Plan 已鎖定</span>
          </button>

          {/* Catalog Drawer Toggle Button */}
          <button
            type="button"
            onClick={() => setCatalogOpen(!catalogOpen)}
            aria-expanded={catalogOpen}
            style={{ touchAction: 'manipulation' }}
            className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition sm:gap-1.5 sm:px-3 sm:text-xs ${
              catalogOpen
                ? 'bg-cream-caramel text-white shadow-sm hover:bg-[#A3734B]'
                : 'bg-white/90 text-cream-espresso shadow-sm ring-1 ring-[#E5DDD0] hover:bg-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span className="sm:hidden">傢私</span>
            <span className="hidden sm:inline">傢私 Catalog</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                catalogOpen
                  ? 'bg-white/25 text-white'
                  : 'bg-cream-sand/85 text-cream-espresso'
              }`}
            >
              {furnitureCount}
            </span>
          </button>
        </div>

        {/* Row 2: Compact Single-Row Secondary Controls + Overflow-Safe Layout Menu */}
        <div className="pointer-events-none flex max-w-full items-center justify-center gap-1.5">
          {/* Scrollable single-row controls pill */}
          <div
            onTouchStart={(e) => e.stopPropagation()}
            style={{ touchAction: 'pan-x', scrollbarWidth: 'none' }}
            className="pointer-events-auto spatial-glass flex max-w-[calc(100%-64px)] flex-nowrap items-center gap-1.5 overflow-x-auto rounded-full px-2 py-1 sm:max-w-[calc(100%-78px)] sm:px-3"
          >
            {/* Helper's Room Option A / Option B One-Click Switcher */}
            <div
              className="flex shrink-0 items-center gap-0.5 rounded-full bg-[#EAE2D6]/75 p-0.5"
              role="group"
              aria-label="工人姐姐房方案一鍵切換"
            >
              {HELPER_VARIANTS.map((v) => {
                const isActive = helperVariant === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setHelperVariant(v.id)}
                    style={{ touchAction: 'manipulation' }}
                    title={v.tooltip}
                    className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium transition sm:px-2.5 ${
                      isActive
                        ? 'bg-white text-cream-espresso shadow-sm ring-1 ring-cream-oak/60'
                        : 'text-cream-taupe hover:text-cream-espresso'
                    }`}
                  >
                    <span className="hidden 2xl:inline">{v.label}</span>
                    <span className="2xl:hidden">{v.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="h-3.5 w-px shrink-0 bg-cream-sand/90" />

            {/* Interactive Measure / Ruler Tool Toggle (`度尺`) */}
            <button
              type="button"
              onClick={() => setMeasureMode(!measureMode)}
              aria-pressed={measureMode}
              style={{ touchAction: 'manipulation' }}
              title="開啟／結束兩點量度度尺（顯示 mm 及香港呎吋）"
              className={`flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                measureMode
                  ? 'bg-[#B86B35] text-white shadow-sm ring-1 ring-[#9E5220]/40'
                  : 'bg-white/75 text-cream-espresso ring-1 ring-cream-sand/90 hover:bg-white'
              }`}
            >
              <Ruler className="h-3 w-3 shrink-0" />
              <span>度尺</span>
              {measurementCount > 0 && (
                <span
                  className={`rounded-full px-1 font-mono text-[9.5px] tabular-nums ${
                    measureMode
                      ? 'bg-white/25 text-white'
                      : 'bg-[#F4EAD8] text-[#9E5220]'
                  }`}
                >
                  {measurementCount}
                </span>
              )}
            </button>

            {/* 3D Orbit Origin Lock Toggle (`鎖定原點`, default ON in 3D mode) */}
            {cameraMode === '3d' && (
              <button
                type="button"
                onClick={() => setLockOrbitOrigin(!lockOrbitOrigin)}
                aria-pressed={lockOrbitOrigin}
                style={{ touchAction: 'manipulation' }}
                title={
                  lockOrbitOrigin
                    ? '已鎖定 3D 空間原點（360° 旋轉不偏移、無死角）；點擊可切換自由平移'
                    : '目前為 3D 自由平移模式；點擊重新鎖定空間中心原點'
                }
                className={`flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition sm:px-2.5 ${
                  lockOrbitOrigin
                    ? 'bg-[#F4EAD8] text-[#8F4B1E] ring-1 ring-cream-caramel/60'
                    : 'text-cream-taupe hover:bg-white/60 hover:text-cream-espresso'
                }`}
              >
                <LocateFixed className="h-3 w-3 shrink-0" />
                <span>{lockOrbitOrigin ? '鎖定原點' : '自由平移'}</span>
              </button>
            )}

            {/* Cutaway Walls Toggle (visible in 3D mode) */}
            {cameraMode === '3d' && (
              <button
                type="button"
                onClick={toggleCutawayWalls}
                aria-pressed={showCutawayWalls}
                style={{ touchAction: 'manipulation' }}
                title="切換 3D 動態 360° 剖面透視牆身（關閉時顯示全高牆身）"
                className={`flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition sm:px-2.5 ${
                  showCutawayWalls
                    ? 'bg-cream-oak/35 text-cream-espresso ring-1 ring-cream-oak/60'
                    : 'text-cream-taupe hover:bg-white/60 hover:text-cream-espresso'
                }`}
              >
                <Eye className="h-3 w-3 text-cream-caramel" />
                <span>剖面牆</span>
              </button>
            )}

            <div className="h-3.5 w-px shrink-0 bg-cream-sand/90" />

            {/* Lighting Preset Selector: 日光 / 3000K 暖燈 / 晨光 */}
            <div
              className="flex shrink-0 items-center gap-0.5 rounded-full bg-[#EAE2D6]/65 p-0.5"
              role="group"
              aria-label="燈光氛圍預設"
            >
              {LIGHTING_PRESETS.map((preset) => {
                const Icon = preset.icon;
                const isActive = lightingPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setLightingPreset(preset.id)}
                    style={{ touchAction: 'manipulation' }}
                    className={`flex whitespace-nowrap items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
                      isActive
                        ? 'bg-[#F8EAD5] text-cream-terracotta shadow-sm ring-1 ring-cream-oak/70'
                        : 'text-cream-taupe hover:text-cream-espresso'
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span className="hidden xl:inline">{preset.label}</span>
                    <span className="xl:hidden">{preset.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="h-3.5 w-px shrink-0 bg-cream-sand/90" />

            {/* Undo / Redo */}
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={undo}
                disabled={!canUndo}
                style={{ touchAction: 'manipulation' }}
                title="復原上一步 (Ctrl+Z)"
                aria-label="復原上一步"
                className="rounded-full p-1 text-cream-espresso transition hover:bg-white/75 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={redo}
                disabled={!canRedo}
                style={{ touchAction: 'manipulation' }}
                title="重做下一步 (Ctrl+Shift+Z)"
                aria-label="重做下一步"
                className="rounded-full p-1 text-cream-espresso transition hover:bg-white/75 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Layout Export / Import / Reset Menu (kept outside scroll pill so dropdown never clips) */}
          <div
            ref={menuContainerRef}
            onTouchStart={(e) => e.stopPropagation()}
            className="pointer-events-auto relative shrink-0"
          >
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              style={{ touchAction: 'manipulation' }}
              title="佈局匯出 / 匯入 / 重設"
              aria-label="佈局匯出、匯入或重設"
              className={`spatial-glass flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition ${
                menuOpen
                  ? 'bg-cream-espresso text-white'
                  : 'text-cream-espresso hover:bg-white/90'
              }`}
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">佈局</span>
            </button>

            <input
              ref={importJsonInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJsonFile}
              className="hidden"
            />

            {menuOpen && (
              <div
                role="menu"
                className="spatial-glass absolute right-0 mt-2 w-48 overflow-hidden rounded-2xl p-1.5 text-xs shadow-xl"
              >
                <ExportMenuItems
                  onDone={(message, tone) => {
                    setMenuOpen(false);
                    showToast(message, tone);
                  }}
                />
                <div className="my-1 h-px bg-cream-sand/80" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportJson}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-cream-espresso transition hover:bg-cream-sand/65"
                >
                  <Download className="h-3.5 w-3.5 text-cream-caramel" />
                  <span>匯出佈局 JSON</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => importJsonInputRef.current?.click()}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-cream-espresso transition hover:bg-cream-sand/65"
                >
                  <Upload className="h-3.5 w-3.5 text-cream-caramel" />
                  <span>匯入佈局 JSON</span>
                </button>
                <div className="my-1 h-px bg-cream-sand/80" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleResetLayout}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-cream-terracotta transition hover:bg-amber-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重設預設傢私佈局</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {helperVariant === 'optionB' && (
          <LoftHeadroomNotice
            alertOnly
            className="pointer-events-auto max-w-[min(92%,30rem)] shadow-sm"
          />
        )}

        {/* Active Measure Mode Compact Status Pill */}
        {measureMode ? (
          <div
            onTouchStart={(e) => e.stopPropagation()}
            className="pointer-events-auto flex items-center gap-2 rounded-full border border-[#B86B35]/50 bg-[#FFF7EA]/94 px-3 py-1 text-[11px] font-medium text-[#7A3B14] shadow-sm backdrop-blur-md"
          >
            <Ruler className="h-3.5 w-3.5 shrink-0 text-[#B86B35]" />
            <span>
              {pendingMeasureStart
                ? '已定起點 — 請點擊第二點完成量度'
                : '度尺模式：點擊空間內兩點即可量度真實距離'}
            </span>
            <button
              type="button"
              onClick={() => setMeasureMode(false)}
              style={{ touchAction: 'manipulation' }}
              className="rounded-full bg-[#B86B35] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#9E5220]"
            >
              結束
            </button>
          </div>
        ) : (
          /* Subtle Spatial Telemetry Caption (desktop/tablet whisper) */
          <div className="hidden items-center gap-2 rounded-full bg-white/45 px-3 py-0.5 text-[10.5px] font-medium text-cream-taupe backdrop-blur-sm sm:flex">
            <span>
              {cameraMode === 'fp'
                ? '第一身漫遊'
                : cameraMode === '2d'
                  ? '2D 結構平面'
                  : lockOrbitOrigin
                    ? '3D 鎖定原點視角'
                    : '3D 自由平移視角'}
            </span>
            <span>·</span>
            <span className="text-cream-espresso">{activeRoomNameZh}</span>
            <span>·</span>
            <span ref={fpsSpanRef} className="font-mono tabular-nums">
              60 FPS
            </span>
          </div>
        )}

        {/* ================================================================
            LOCKED FRAMING PLAN TOAST NOTICE & ACTION FEEDBACK TOAST
           ================================================================ */}
        {lockedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto mt-1 flex max-w-[min(92%,28rem)] items-start gap-2.5 rounded-2xl border border-amber-400/70 bg-[#FFF8EB]/94 px-3.5 py-2.5 text-xs text-amber-950 shadow-xl backdrop-blur-xl"
          >
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-200/80 text-amber-800">
              <ShieldAlert className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 font-semibold text-amber-950">
                <Lock className="h-3 w-3 shrink-0 text-amber-700" />
                <span className="truncate">{lockedNotice.label}</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-amber-900/85">
                {lockedNotice.reasonZh}
              </p>
            </div>
            <button
              type="button"
              onClick={clearLockedNotice}
              style={{ touchAction: 'manipulation' }}
              className="rounded-full p-1 text-amber-800/70 transition hover:bg-amber-200/60 hover:text-amber-950"
              aria-label="關閉結構鎖定提示"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {actionToast && !lockedNotice && (
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-auto mt-0.5 flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-glass-sm backdrop-blur-xl ${
              actionToast.tone === 'err'
                ? 'border-red-300 bg-red-50/95 text-red-800'
                : 'border-cream-oak/60 bg-[#FAF7F2]/92 text-cream-espresso'
            }`}
          >
            <span>{actionToast.text}</span>
          </div>
        )}
      </div>

      {/* ================================================================
          2. RIGHT-EDGE FLOATING ZOOM (+/-) & RESET VIEW CONTROLS
         ================================================================ */}
      <div
        className={`pointer-events-none absolute top-1/2 z-20 -translate-y-1/2 transition-all duration-300 ${
          catalogOpen ? 'right-3 sm:right-4 lg:right-[396px]' : 'right-3 sm:right-4'
        }`}
      >
        <div
          onTouchStart={(e) => e.stopPropagation()}
          className="pointer-events-auto spatial-glass flex flex-col items-center gap-1 rounded-full p-1"
          role="group"
          aria-label="畫面縮放與重設視角"
        >
          {cameraMode !== 'fp' && (
            <>
              <button
                type="button"
                onClick={() => handleZoom(-1)}
                style={{ touchAction: 'manipulation' }}
                title="放大畫面 (+)"
                aria-label="放大畫面"
                className="flex h-9 w-9 items-center justify-center rounded-full text-cream-espresso transition active:scale-95 hover:bg-white/85"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleZoom(1)}
                style={{ touchAction: 'manipulation' }}
                title="縮小畫面 (-)"
                aria-label="縮小畫面"
                className="flex h-9 w-9 items-center justify-center rounded-full text-cream-espresso transition active:scale-95 hover:bg-white/85"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <div className="my-0.5 h-px w-5 bg-cream-sand/90" />
            </>
          )}
          <button
            type="button"
            onClick={handleResetView}
            style={{ touchAction: 'manipulation' }}
            title="重設預設視角及空間原點"
            aria-label="重設預設視角"
            className="flex h-9 w-9 items-center justify-center rounded-full text-cream-caramel transition active:scale-95 hover:bg-white/85 hover:text-cream-espresso"
          >
            <Focus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ================================================================
          3. BOTTOM-LEFT ROOM QUICK-TELEPORT STRIP + FP WALK PAD & HINT
         ================================================================ */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex max-w-[calc(100%-108px)] flex-col items-start gap-2 sm:bottom-4 sm:left-4 sm:max-w-[calc(100%-268px)]">
        {/* First-Person Mode Mobile Walk D-Pad (前 / 後 / 左 / 右) on touch/mobile */}
        {cameraMode === 'fp' && isTouchOrCompact && (
          <div
            onTouchStart={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            className="pointer-events-auto spatial-glass grid grid-cols-3 grid-rows-3 gap-1 rounded-2xl p-1.5"
            role="group"
            aria-label="第一身觸控方向鍵"
          >
            <div />
            <button
              type="button"
              onPointerDown={(e) => handleWalkButtonDown(e, 'forward', 1, 0)}
              onPointerUp={handleWalkButtonUp}
              onPointerCancel={handleWalkButtonUp}
              onLostPointerCapture={stopFpMove}
              onContextMenu={(e) => e.preventDefault()}
              style={{ touchAction: 'none' }}
              aria-label="向前行"
              className={`flex h-10 w-10 flex-col items-center justify-center rounded-xl text-[10px] font-semibold transition ${
                activeWalkDir === 'forward'
                  ? 'scale-95 bg-cream-espresso text-white'
                  : 'bg-white/85 text-cream-espresso active:bg-cream-espresso active:text-white'
              }`}
            >
              <ChevronUp className="h-4 w-4" />
              <span className="-mt-1">前</span>
            </button>
            <div />

            <button
              type="button"
              onPointerDown={(e) => handleWalkButtonDown(e, 'left', 0, -1)}
              onPointerUp={handleWalkButtonUp}
              onPointerCancel={handleWalkButtonUp}
              onLostPointerCapture={stopFpMove}
              onContextMenu={(e) => e.preventDefault()}
              style={{ touchAction: 'none' }}
              aria-label="向左平移"
              className={`flex h-10 w-10 flex-col items-center justify-center rounded-xl text-[10px] font-semibold transition ${
                activeWalkDir === 'left'
                  ? 'scale-95 bg-cream-espresso text-white'
                  : 'bg-white/85 text-cream-espresso active:bg-cream-espresso active:text-white'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="-mt-1">左</span>
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAE2D6]/55 text-cream-taupe">
              <Footprints className="h-3.5 w-3.5 text-cream-caramel" />
            </div>
            <button
              type="button"
              onPointerDown={(e) => handleWalkButtonDown(e, 'right', 0, 1)}
              onPointerUp={handleWalkButtonUp}
              onPointerCancel={handleWalkButtonUp}
              onLostPointerCapture={stopFpMove}
              onContextMenu={(e) => e.preventDefault()}
              style={{ touchAction: 'none' }}
              aria-label="向右平移"
              className={`flex h-10 w-10 flex-col items-center justify-center rounded-xl text-[10px] font-semibold transition ${
                activeWalkDir === 'right'
                  ? 'scale-95 bg-cream-espresso text-white'
                  : 'bg-white/85 text-cream-espresso active:bg-cream-espresso active:text-white'
              }`}
            >
              <ChevronRight className="h-4 w-4" />
              <span className="-mt-1">右</span>
            </button>

            <div />
            <button
              type="button"
              onPointerDown={(e) => handleWalkButtonDown(e, 'backward', -1, 0)}
              onPointerUp={handleWalkButtonUp}
              onPointerCancel={handleWalkButtonUp}
              onLostPointerCapture={stopFpMove}
              onContextMenu={(e) => e.preventDefault()}
              style={{ touchAction: 'none' }}
              aria-label="向後退"
              className={`flex h-10 w-10 flex-col items-center justify-center rounded-xl text-[10px] font-semibold transition ${
                activeWalkDir === 'backward'
                  ? 'scale-95 bg-cream-espresso text-white'
                  : 'bg-white/85 text-cream-espresso active:bg-cream-espresso active:text-white'
              }`}
            >
              <ChevronDown className="h-4 w-4" />
              <span className="-mt-1">後</span>
            </button>
            <div />
          </div>
        )}

        {/* First-Person Mode Control Hint Pill */}
        {cameraMode === 'fp' && !fpHintDismissed && (
          <div
            onTouchStart={(e) => e.stopPropagation()}
            className="pointer-events-auto spatial-glass flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-medium text-cream-espresso sm:gap-2 sm:px-3 sm:py-1.5 sm:text-[11px]"
          >
            <Compass className="h-3.5 w-3.5 shrink-0 text-cream-caramel" />
            <span className="truncate">
              {isTouchOrCompact
                ? '單指拖曳轉向 · 按方向掣行入房間'
                : 'WASD / 方向鍵行入房間 · 拖曳畫面轉向 · 點擊右下角小地圖即時傳送'}
            </span>
            <button
              type="button"
              onClick={() => setFpHintDismissed(true)}
              style={{ touchAction: 'manipulation' }}
              className="ml-0.5 shrink-0 rounded-full p-0.5 text-cream-taupe transition hover:bg-cream-sand/70 hover:text-cream-espresso"
              aria-label="隱藏操作提示"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Room Quick-Teleport Strip (horizontal single-row scroll on compact viewports) */}
        <nav
          aria-label="房間快速傳送列"
          onTouchStart={(e) => e.stopPropagation()}
          style={{ touchAction: 'pan-x', scrollbarWidth: 'none' }}
          className="pointer-events-auto spatial-glass flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full p-1 sm:p-1.5"
        >
          {ROOM_STRIP_ITEMS.map((room) => {
            const Icon = room.icon;
            const isActive = activeRoom === room.id;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => handleRoomTeleport(room.id)}
                style={{ touchAction: 'manipulation' }}
                className={`flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition sm:gap-1.5 sm:px-3 sm:text-xs ${
                  isActive
                    ? 'bg-white text-cream-espresso shadow-sm ring-1 ring-cream-oak/60'
                    : 'text-cream-taupe hover:bg-white/60 hover:text-cream-espresso'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    isActive ? 'text-cream-caramel' : 'text-cream-taupe/80'
                  }`}
                />
                <span>{room.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* ================================================================
          4. BOTTOM-RIGHT INTERACTIVE 2D FRAMING PLAN MINI-MAP (STYLE 3)
         ================================================================ */}
      <MiniMap2D />

      {/* ================================================================
          5. RIGHT-HAND COLLAPSIBLE WARM CREAM ATELIER DRAWER (STYLE 1)
         ================================================================ */}
      <CatalogDrawer />
    </div>
  );
};
