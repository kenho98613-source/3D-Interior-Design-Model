import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { bodyDimensionsOf, optionValueOf } from '../furniture/placement';
import { useModelStore } from '../store/useModelStore';
import type { FurnitureInstance, ItemOption } from '../types/model';

const STEP_BUTTON =
  'flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DDD1] bg-white text-cream-espresso transition hover:border-cream-caramel disabled:cursor-not-allowed disabled:opacity-40';

/** Shelf count, table position and the like; renders nothing for a piece without options. */
export const OptionControls: React.FC<{
  instance: FurnitureInstance;
}> = ({ instance }) => {
  const item = useModelStore((s) => s.catalogItems.find((c) => c.id === instance.catalogId));
  const setFurnitureOption = useModelStore((s) => s.setFurnitureOption);
  if (!item?.options?.length) return null;

  const body = bodyDimensionsOf(item, instance);
  const locked = instance.locked === true;

  const control = (option: ItemOption) => {
    const value = optionValueOf(option, instance);
    const choose = (next: number) => setFurnitureOption(instance.instanceId, option.id, next);

    if (option.kind === 'choice') {
      return (
        <div key={option.id} role="group" aria-label={option.labelZh}>
          <div className="mb-1 text-[11px] font-semibold text-cream-espresso">{option.labelZh}</div>
          <div className="flex gap-1">
            {option.choices.map((choice, i) => (
              <button
                key={choice.labelZh}
                type="button"
                disabled={locked}
                aria-pressed={i === value}
                onClick={() => i !== value && choose(i)}
                style={{ touchAction: 'manipulation' }}
                className={`flex-1 rounded-lg border px-1 py-1.5 text-[11px] font-semibold transition disabled:opacity-50 ${
                  i === value
                    ? 'border-cream-espresso bg-cream-espresso text-white'
                    : 'border-[#E6DDD1] bg-white text-cream-espresso hover:border-cream-caramel'
                }`}
              >
                {choice.labelZh}
              </button>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div key={option.id} role="group" aria-label={option.labelZh}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-cream-espresso">{option.labelZh}</span>
          <span className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={locked || value <= option.min}
              onClick={() => choose(value - 1)}
              aria-label={`減少${option.labelZh}`}
              style={{ touchAction: 'manipulation' }}
              className={STEP_BUTTON}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <output className="min-w-[40px] text-center text-[12px] font-bold tabular-nums text-cream-espresso">
              {value} {option.unitZh}
            </output>
            <button
              type="button"
              disabled={locked || value >= option.max}
              onClick={() => choose(value + 1)}
              aria-label={`增加${option.labelZh}`}
              style={{ touchAction: 'manipulation' }}
              className={STEP_BUTTON}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>
        {option.noteZh && (
          <p className="mt-1 text-[10.5px] tabular-nums text-cream-taupe">{option.noteZh(body, value)}</p>
        )}
      </div>
    );
  };

  return (
    <section
      aria-label="款式選項"
      className="space-y-2 rounded-xl border border-[#E6DDD1] bg-white/85 p-2.5"
    >
      {item.options.map(control)}
    </section>
  );
};
