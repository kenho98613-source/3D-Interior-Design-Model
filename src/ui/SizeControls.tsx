import React, { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { bodyDimensionsOf, maxElevation, sizeLimitsOf } from '../furniture/placement';
import { windowsBehind } from '../furniture/wallMount';
import { useModelStore } from '../store/useModelStore';
import type {
  FurnitureCatalogItem,
  FurnitureDimensions,
  FurnitureInstance,
} from '../types/model';

const STEP_MM = 10;

const AXES: { axis: keyof FurnitureDimensions; label: string }[] = [
  { axis: 'width', label: '闊度' },
  { axis: 'depth', label: '深度' },
  { axis: 'height', label: '高度' },
];

const toMm = (metres: number) => Math.round(metres * 1000);

/** A size with a number field and a slider, in mm */
interface SizeRowProps {
  label: string;
  valueMm: number;
  minMm: number;
  maxMm: number;
  disabled: boolean;
  /** Let the slider grow to the left, for things whose far end is on the left of the screen */
  mirrored?: boolean;
  onChange: (mm: number) => void;
  /** The drag, key press or typing that `onChange` calls belong to is over */
  onGestureEnd: () => void;
}

export const SizeRow: React.FC<SizeRowProps> = ({
  label,
  valueMm,
  minMm,
  maxMm,
  disabled,
  mirrored = false,
  onChange,
  onGestureEnd,
}) => {
  /** Text being typed; null shows the real size */
  const [draft, setDraft] = useState<string | null>(null);

  const finishTyping = () => {
    const typed = Number(draft);
    if (draft?.trim() && Number.isFinite(typed)) {
      onChange(Math.round(Math.max(minMm, Math.min(maxMm, typed))));
    }
    setDraft(null);
    onGestureEnd();
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-cream-espresso">{label}</span>
        <span className="flex items-center gap-1">
          <input
            type="number"
            inputMode="numeric"
            min={minMm}
            max={maxMm}
            step={STEP_MM}
            disabled={disabled}
            value={draft ?? valueMm}
            aria-label={`${label}（毫米）`}
            onChange={(e) => {
              setDraft(e.target.value);
              const typed = Number(e.target.value);
              // Half-typed numbers are out of range; they wait for Enter or blur
              if (typed >= minMm && typed <= maxMm) onChange(Math.round(typed));
            }}
            onBlur={finishTyping}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            className="w-[70px] select-text rounded-lg border border-[#E6DDD1] bg-white px-1.5 py-1 text-right font-mono text-[11.5px] font-semibold tabular-nums text-cream-espresso disabled:opacity-50"
          />
          <span className="text-[10px] text-cream-taupe">mm</span>
        </span>
      </div>
      <input
        type="range"
        dir={mirrored ? 'rtl' : 'ltr'}
        min={minMm}
        max={maxMm}
        step={STEP_MM}
        disabled={disabled}
        value={valueMm}
        aria-label={`${label}滑桿`}
        aria-valuetext={`${valueMm} 毫米`}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onGestureEnd}
        onPointerCancel={onGestureEnd}
        onKeyUp={onGestureEnd}
        onBlur={onGestureEnd}
        className="mt-1 block h-6 w-full cursor-pointer accent-[#9E5834] disabled:cursor-not-allowed disabled:opacity-50"
      />
      <div className={`flex justify-between font-mono text-[9.5px] tabular-nums text-cream-taupe ${mirrored ? 'flex-row-reverse' : ''}`}>
        <span>{minMm.toLocaleString('en-US')}</span>
        <span>{maxMm.toLocaleString('en-US')}</span>
      </div>
    </div>
  );
};

/** Live size sliders for a placed piece; renders nothing when its size is fixed. */
export const SizeControls: React.FC<{
  instance: FurnitureInstance;
  /** The catalog item itself, not one already resized with `sizedItem` */
  item: FurnitureCatalogItem;
}> = ({ instance, item }) => {
  const resizeFurniture = useModelStore((s) => s.resizeFurniture);
  const setFurnitureElevation = useModelStore((s) => s.setFurnitureElevation);
  /** Whether the current gesture already has its undo step */
  const gestureSavedRef = useRef(false);

  const limits = sizeLimitsOf(item);
  if (!limits) return null;
  const dims = bodyDimensionsOf(item, instance);
  const locked = instance.locked === true;

  const change = (axis: keyof FurnitureDimensions, mm: number) => {
    if (mm === toMm(dims[axis])) return;
    resizeFurniture(instance.instanceId, { [axis]: mm / 1000 }, !gestureSavedRef.current);
    gestureSavedRef.current = true;
  };
  const elevation = instance.position[1];
  const raise = (mm: number) => {
    if (mm === toMm(elevation)) return;
    setFurnitureElevation(instance.instanceId, mm / 1000, !gestureSavedRef.current);
    gestureSavedRef.current = true;
  };
  const covered = item.mount === 'wall' ? windowsBehind(instance.position, dims) : [];
  const endGesture = () => {
    gestureSavedRef.current = false;
  };

  return (
    <section
      aria-label="即時調校尺寸"
      className="rounded-xl border border-[#E6DDD1] bg-white/85 p-2.5"
    >
      <div className="mb-1.5 flex items-center justify-between">
        <h4 className="text-[11px] font-semibold text-cream-espresso">即時調校尺寸</h4>
        {instance.size && !locked && (
          <button
            type="button"
            onClick={() => resizeFurniture(instance.instanceId, null, true)}
            style={{ touchAction: 'manipulation' }}
            className="flex items-center gap-1 text-[10.5px] font-medium text-cream-caramel hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            還原原本尺寸
          </button>
        )}
      </div>
      <div className="space-y-2">
        {item.mount === 'wall' && (
          <div>
            <SizeRow
              key={`${instance.instanceId}-elevation`}
              label="離地高度（櫃底）"
              valueMm={toMm(elevation)}
              minMm={0}
              maxMm={toMm(maxElevation(item, instance))}
              disabled={locked}
              onChange={raise}
              onGestureEnd={endGesture}
            />
            <p className="mt-1 text-[10.5px] tabular-nums text-cream-taupe">
              頂部離地 {toMm(elevation + dims.height).toLocaleString('en-US')} mm
            </p>
            {covered.length > 0 && (
              <p role="status" className="mt-1 text-[10.5px] font-semibold text-red-700">
                擋住窗 {covered.join('、')}，請移開或者改高度。
              </p>
            )}
          </div>
        )}
        {AXES.map(({ axis, label }) => {
          const range = limits[axis];
          if (!range) {
            return (
              <div key={axis} className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-cream-espresso">{label}</span>
                <span className="font-mono tabular-nums text-cream-taupe">
                  {toMm(dims[axis]).toLocaleString('en-US')} mm（
                  {item.mount === 'floor-to-ceiling' ? '跟天花' : '固定'}）
                </span>
              </div>
            );
          }
          return (
            <SizeRow
              key={`${instance.instanceId}-${axis}`}
              label={label}
              valueMm={toMm(dims[axis])}
              minMm={toMm(range[0])}
              maxMm={toMm(range[1])}
              disabled={locked}
              onChange={(mm) => change(axis, mm)}
              onGestureEnd={endGesture}
            />
          );
        })}
      </div>
      {item.mount && (
        <p className="mt-2 text-[10.5px] leading-relaxed text-cream-taupe">
          {item.mount === 'ceiling'
            ? '櫃頂永遠緊貼天花，改高度只會改變櫃底離地高度。'
            : item.mount === 'wall'
              ? '永遠貼住牆身。拖去另一幅牆會自動轉向；闊度最多去到牆尾或門邊。'
              : '貼地到頂，高度永遠跟天花高度。'}
        </p>
      )}
    </section>
  );
};
