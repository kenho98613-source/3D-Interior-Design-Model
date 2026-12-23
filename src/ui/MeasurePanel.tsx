import React from 'react';
import { Magnet, MoveHorizontal, Trash2, Undo2 } from 'lucide-react';
import { answerMm, deltaText, formatHkFeetInches, formatMm } from '../scene/measure/format';
import { useModelStore } from '../store/useModelStore';

/** Object snap and ortho switches, for people without an F3 or F8 key */
export const MeasureToggles: React.FC = () => {
  const snap = useModelStore((s) => s.measureSnapEnabled);
  const ortho = useModelStore((s) => s.measureOrthoEnabled);
  const setSnap = useModelStore((s) => s.setMeasureSnapEnabled);
  const setOrtho = useModelStore((s) => s.setMeasureOrthoEnabled);

  const toggle = (
    on: boolean,
    set: (on: boolean) => void,
    label: string,
    title: string,
    Icon: typeof Magnet
  ) => (
    <button
      type="button"
      onClick={() => set(!on)}
      aria-pressed={on}
      title={title}
      style={{ touchAction: 'manipulation' }}
      className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
        on
          ? 'bg-[#0B7A3B] text-white'
          : 'bg-white text-cream-taupe ring-1 ring-cream-sand hover:text-cream-espresso'
      }`}
    >
      <Icon className="h-3 w-3" />
      {label}
    </button>
  );

  return (
    <div className="flex items-center gap-1">
      {toggle(snap, setSnap, '捕捉', '物件捕捉 (F3)', Magnet)}
      {toggle(ortho, setOrtho, '正交', '正交：只走直線 (F8，或按住 Shift)', MoveHorizontal)}
    </div>
  );
};

/** The measuring tab of the item information dock */
export const MeasurePanel: React.FC = () => {
  const measureMode = useModelStore((s) => s.measureMode);
  const setMeasureMode = useModelStore((s) => s.setMeasureMode);
  const with3D = useModelStore((s) => s.measureVerticalEnabled);
  const setWith3D = useModelStore((s) => s.setMeasureVerticalEnabled);
  const measurements = useModelStore((s) => s.measurements);
  const pendingStart = useModelStore((s) => s.pendingMeasureStart);
  const setPendingStart = useModelStore((s) => s.setPendingMeasureStart);
  const removeMeasurement = useModelStore((s) => s.removeMeasurement);
  const undoMeasurement = useModelStore((s) => s.undoMeasurement);
  const clearMeasurements = useModelStore((s) => s.clearMeasurements);

  const smallButton =
    'inline-flex items-center gap-1 rounded-md border border-[#E6DDD1] bg-white/85 px-2 py-0.5 text-[10.5px] font-medium transition';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DDD1] bg-white/90 p-2.5">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-cream-espresso">
            {!measureMode ? '度尺' : pendingStart ? '請點選第二點' : '請點選第一點'}
          </p>
          <p className="mt-0.5 text-[10.5px] text-cream-taupe">
            {pendingStart ? '按 Esc 重選第一點' : '鍵盤輸入 DI 開始，Esc 結束'}
          </p>
        </div>
        {pendingStart ? (
          <button
            type="button"
            onClick={() => setPendingStart(null)}
            className="shrink-0 rounded-full border border-[#D4A476] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#7A3B14]"
          >
            重選
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMeasureMode(!measureMode)}
            style={{ touchAction: 'manipulation' }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white transition ${
              measureMode ? 'bg-[#B86B35] hover:bg-[#9E5929]' : 'bg-cream-espresso hover:bg-[#3F352E]'
            }`}
          >
            {measureMode ? '結束度尺' : '開始度尺'}
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="量度方式"
        className="grid grid-cols-2 gap-1 rounded-xl bg-[#EAE2D6]/75 p-1"
      >
        {[
          { value: false, label: '平面距離' },
          { value: true, label: '3D 距離（連高度）' },
        ].map(({ value, label }) => (
          <button
            key={label}
            type="button"
            onClick={() => setWith3D(value)}
            aria-pressed={with3D === value}
            style={{ touchAction: 'manipulation' }}
            className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
              with3D === value
                ? 'bg-white text-cream-espresso shadow-sm'
                : 'text-cream-taupe hover:text-cream-espresso'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div>
        <MeasureToggles />
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-cream-taupe">
          移近牆角、傢俬角、中點或邊線會自動捕捉，綠色標記就是量度的位置。F3 開關捕捉，F8 或按住
          Shift 只走直線。
        </p>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-cream-espresso">
            已記錄量度 ({measurements.length})
          </span>
          {measurements.length > 0 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={undoMeasurement}
                className={`${smallButton} text-cream-espresso hover:bg-white`}
              >
                <Undo2 className="h-3 w-3 text-cream-caramel" />
                復原
              </button>
              <button
                type="button"
                onClick={clearMeasurements}
                className={`${smallButton} text-cream-terracotta hover:bg-amber-50`}
              >
                <Trash2 className="h-3 w-3" />
                清除
              </button>
            </div>
          )}
        </div>

        {measurements.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#DDD2C2] bg-white/55 px-3 py-4 text-center text-[11px] text-cream-taupe">
            未有記錄。編號會同時顯示在圖上和這裡。
          </p>
        ) : (
          <ol className="space-y-1.5">
            {measurements.map((m, index) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DDD1] bg-white/90 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-[11px] font-semibold text-[#9E5220]">
                      #{index + 1}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-cream-espresso">
                      {formatMm(answerMm(m))} mm
                    </span>
                    <span className="text-[10.5px] text-cream-taupe">
                      {formatHkFeetInches(answerMm(m))}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] tabular-nums text-cream-taupe">
                    {deltaText(m.start, m.end, m.planar)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeMeasurement(m.id)}
                  aria-label={`刪除量度 #${index + 1}`}
                  className="shrink-0 rounded-lg p-1.5 text-cream-taupe transition hover:bg-amber-50 hover:text-cream-terracotta"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-1.5 text-[10px] text-cream-taupe">ΔX 為東西、ΔY 為南北、ΔZ 為高度 (mm)</p>
      </div>
    </div>
  );
};
