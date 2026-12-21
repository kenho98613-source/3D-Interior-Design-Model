import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Html } from '@react-three/drei';
import { RotateCw, Palette, Trash2, X, Check, ArrowLeftRight } from 'lucide-react';
import { useModelStore } from '../../store/useModelStore';
import type {
  FurnitureCatalogItem,
  FurnitureCategory,
  FurnitureInstance,
} from '../../types/model';

const MOBILE_BREAKPOINT_PX = 640;

interface SelectionPopoverProps {
  instance: FurnitureInstance;
  item: FurnitureCatalogItem;
}

/** Minimalist warm architectural SVG thumbnail for quick-swap option cards */
const CategoryThumbSvg: React.FC<{
  category: FurnitureCategory;
  colorHex: string;
}> = ({ category, colorHex }) => {
  const fill = colorHex || '#EAE2D8';
  const stroke = '#6E5E4F';

  switch (category) {
    case 'sofa':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <rect x="6" y="10" width="36" height="12" rx="4" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <rect x="4" y="14" width="6" height="10" rx="2.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <rect x="38" y="14" width="6" height="10" rx="2.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <rect x="10" y="16" width="14" height="7" rx="2" fill={fill} stroke={stroke} strokeWidth="1.2" />
          <rect x="24" y="16" width="14" height="7" rx="2" fill={fill} stroke={stroke} strokeWidth="1.2" />
          <line x1="9" y1="24" x2="9" y2="27" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="39" y1="24" x2="39" y2="27" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'coffee_table':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <ellipse cx="24" cy="12" rx="15" ry="6" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <path d="M16 17 L14 27 M32 17 L34 27 M24 18 L24 27" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'tv_console':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <rect x="12" y="4" width="24" height="13" rx="1.5" fill="#2A2623" stroke={stroke} strokeWidth="1.2" />
          <rect x="5" y="20" width="38" height="7" rx="2.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <line x1="18" y1="20" x2="18" y2="27" stroke={stroke} strokeWidth="1" />
          <line x1="30" y1="20" x2="30" y2="27" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'bed':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <rect x="8" y="6" width="32" height="10" rx="2.5" fill="#DFC39D" stroke={stroke} strokeWidth="1.4" />
          <rect x="11" y="10" width="11" height="5" rx="2" fill="#FAF7F2" stroke={stroke} strokeWidth="1.1" />
          <rect x="26" y="10" width="11" height="5" rx="2" fill="#FAF7F2" stroke={stroke} strokeWidth="1.1" />
          <rect x="6" y="15" width="36" height="11" rx="2.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    case 'wardrobe':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <rect x="11" y="3" width="26" height="26" rx="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <line x1="24" y1="3" x2="24" y2="29" stroke={stroke} strokeWidth="1.3" />
          <rect x="28" y="10" width="6" height="10" rx="1" fill="#DEC19A" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'rug':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <rect x="6" y="8" width="36" height="16" rx="3" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <rect x="10" y="11" width="28" height="10" rx="1.5" fill="none" stroke={stroke} strokeWidth="0.9" strokeDasharray="2 2" />
        </svg>
      );
    case 'lighting':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <polygon points="18,6 30,6 34,15 14,15" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <line x1="24" y1="15" x2="24" y2="27" stroke={stroke} strokeWidth="1.8" />
          <line x1="17" y1="27" x2="31" y2="27" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'decor':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <circle cx="24" cy="11" r="7" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <path d="M18 19 L30 19 L28 28 L20 28 Z" fill="#EFE9DF" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <rect x="8" y="10" width="32" height="5" rx="2" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <line x1="13" y1="15" x2="11" y2="27" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="35" y1="15" x2="37" y2="27" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
};

export const SelectionPopover: React.FC<SelectionPopoverProps> = ({
  instance,
  item,
}) => {
  const [showSwatches, setShowSwatches] = useState(true);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT_PX : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT_PX);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const plugins = useModelStore((s) => s.plugins);
  const catalogItems = useModelStore((s) => s.catalogItems);
  const catalogOpen = useModelStore((s) => s.catalogOpen);
  const snapRotationDeg = useModelStore((s) => s.snapRotationDeg);
  const rotateFurniture = useModelStore((s) => s.rotateFurniture);
  const updateFurnitureColor = useModelStore((s) => s.updateFurnitureColor);
  const swapFurnitureModel = useModelStore((s) => s.swapFurnitureModel);
  const removeFurniture = useModelStore((s) => s.removeFurniture);
  const selectFurniture = useModelStore((s) => s.selectFurniture);

  const enabledPluginIds = useMemo(
    () => new Set(plugins.filter((p) => p.enabled).map((p) => p.id)),
    [plugins]
  );

  const swapOptions = useMemo(() => {
    return catalogItems.filter(
      (c) =>
        c.category === item.category &&
        (enabledPluginIds.has(c.pluginId) || c.id === item.id)
    );
  }, [catalogItems, item.category, item.id, enabledPluginIds]);

  const stepDeg = snapRotationDeg > 0 ? snapRotationDeg : 15;
  const dimsText = `${Math.round(item.dimensions.width * 1000)} × ${Math.round(
    item.dimensions.depth * 1000
  )} × ${Math.round(item.dimensions.height * 1000)} mm`;

  // Anchor smoothly above the furniture without obscuring TV screens or flying off-screen for tall wardrobes
  const anchorY =
    item.category === 'rug'
      ? 0.28
      : item.category === 'tv_console'
        ? item.dimensions.height + 1.06
        : item.category === 'wardrobe'
          ? Math.min(item.dimensions.height - 0.15, 2.25)
          : item.dimensions.height + 0.28;

  const stopAll = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const popoverCard = (
    <div
      onPointerDown={stopAll}
      onTouchStart={stopAll}
      onClick={stopAll}
      onWheel={stopAll}
      className={
        isMobile
          ? 'fixed bottom-[76px] left-1/2 z-30 w-[min(340px,92vw)] -translate-x-1/2 select-none touch-manipulation rounded-2xl border border-white/80 bg-[#FAF7F2]/95 p-3 text-[#2C2621] shadow-2xl backdrop-blur-md'
          : 'relative w-[272px] select-none touch-manipulation rounded-2xl border border-white/75 bg-[#FAF7F2]/92 p-3 text-[#2C2621] shadow-xl backdrop-blur-md'
      }
    >
        {/* Header: Title + Dimensions + Close */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold tracking-tight text-[#2C2621]">
              {item.nameZh}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-[#7A6F64]">
              {dimsText}
            </div>
          </div>
          <button
            type="button"
            title="關閉"
            onClick={() => selectFurniture(null)}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#E5DDD0] bg-white/70 text-[#7A6F64] transition hover:bg-[#EFE8DC] hover:text-[#2C2621]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Action Pills Row */}
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() =>
              rotateFurniture(
                instance.instanceId,
                instance.rotationY + (stepDeg * Math.PI) / 180,
                true
              )
            }
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-[#E5DDD0]/90 bg-white/75 py-1.5 text-[10px] font-medium text-[#2C2621] transition hover:border-[#C89B6E] hover:bg-[#F5ECE0]"
          >
            <RotateCw className="h-3.5 w-3.5 text-[#8C6239]" />
            <span>旋轉 {stepDeg}°</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSwatches((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border py-1.5 text-[10px] font-medium transition ${
              showSwatches
                ? 'border-[#C89B6E] bg-[#F3E7D8] text-[#5C3A1E]'
                : 'border-[#E5DDD0]/90 bg-white/75 text-[#2C2621] hover:bg-[#F5ECE0]'
            }`}
          >
            <Palette className="h-3.5 w-3.5 text-[#8C6239]" />
            <span>顏色</span>
          </button>

          <button
            type="button"
            onClick={() => removeFurniture(instance.instanceId)}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-[#E5DDD0]/90 bg-white/75 py-1.5 text-[10px] font-medium text-[#9A342A] transition hover:border-red-300 hover:bg-red-50/90"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>刪除</span>
          </button>

          <button
            type="button"
            onClick={() => selectFurniture(null)}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-[#E5DDD0]/90 bg-white/75 py-1.5 text-[10px] font-medium text-[#7A6F64] transition hover:bg-[#EFE8DC] hover:text-[#2C2621]"
          >
            <X className="h-3.5 w-3.5" />
            <span>關閉</span>
          </button>
        </div>

        {/* Clickable Material Swatches */}
        {showSwatches && item.swatches.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#EAE2D6] bg-white/60 px-2 py-1.5">
            <span className="mr-0.5 text-[10px] font-medium text-[#7A6F64]">
              色板
            </span>
            {item.swatches.map((sw) => {
              const active =
                sw.hex.toLowerCase() === instance.colorHex.toLowerCase();
              return (
                <button
                  key={sw.id}
                  type="button"
                  title={sw.nameZh}
                  onClick={() => updateFurnitureColor(instance.instanceId, sw.hex)}
                  className={`group flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] transition ${
                    active
                      ? 'border-[#B5845A] bg-[#F5EAE0] font-medium text-[#2C2621]'
                      : 'border-[#E6DDD1] bg-white/80 text-[#6E6257] hover:border-[#C89B6E]'
                  }`}
                >
                  <span
                    className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-black/15"
                    style={{ backgroundColor: sw.hex }}
                  >
                    {active && <Check className="h-2.5 w-2.5 text-[#3B2B23]" />}
                  </span>
                  <span className="max-w-[66px] truncate">{sw.nameZh}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick-Swap Same-Category Row (一鍵換款) */}
        {swapOptions.length > 1 && (
          <div className="mt-2.5 border-t border-[#E6DDD1]/80 pt-2">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium text-[#7A6F64]">
              <span className="flex items-center gap-1">
                <ArrowLeftRight className="h-3 w-3 text-[#B5845A]" />
                一鍵換款（同類外掛）
              </span>
              <span>{swapOptions.length} 款</span>
            </div>
            <div className="flex touch-pan-x gap-1.5 overflow-x-auto pb-0.5">
              {swapOptions.map((opt) => {
                const isCurrent = opt.id === item.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isCurrent}
                    onClick={() =>
                      swapFurnitureModel(instance.instanceId, opt.id)
                    }
                    className={`flex w-[76px] shrink-0 flex-col items-center rounded-xl border px-1.5 py-1.5 text-center transition ${
                      isCurrent
                        ? 'border-[#B5845A] bg-[#F3E8DB] shadow-sm'
                        : 'border-[#E5DDD0] bg-white/80 hover:border-[#C89B6E] hover:bg-[#F8F2EA]'
                    }`}
                  >
                    <CategoryThumbSvg
                      category={opt.category}
                      colorHex={opt.defaultColor}
                    />
                    <span className="mt-1 line-clamp-1 w-full text-[10px] font-medium text-[#2C2621]">
                      {opt.nameZh}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom Pointer Caret (desktop in-world popover only) */}
        {!isMobile && (
          <div className="pointer-events-none absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-white/75 bg-[#FAF7F2]/92" />
        )}
      </div>
  );

  if (isMobile) {
    if (catalogOpen || typeof document === 'undefined') {
      return null;
    }
    return (
      <Html
        calculatePosition={() => [0, 0]}
        zIndexRange={[0, 0]}
        style={{ pointerEvents: 'none', width: 0, height: 0 }}
      >
        {createPortal(popoverCard, document.body)}
      </Html>
    );
  }

  return (
    <Html
      position={[0, anchorY, 0]}
      center
      zIndexRange={[15, 0]}
      style={{ pointerEvents: 'auto' }}
    >
      {popoverCard}
    </Html>
  );
};
