import React from 'react';
import { X } from 'lucide-react';
import { useLayoutNotice } from '../persistence/layoutPersistence';

/** Dismissible message for save and restore problems, which must not vanish like a toast. */
export const LayoutNotice: React.FC = () => {
  const message = useLayoutNotice((s) => s.message);
  if (!message) return null;
  return (
    <div
      role="alert"
      className="absolute left-1/2 top-32 z-30 flex w-[min(92%,460px)] -translate-x-1/2 items-start gap-2 rounded-2xl border border-amber-400 bg-amber-50/95 px-3.5 py-2.5 text-xs font-medium text-amber-950 shadow-xl"
    >
      <span className="flex-1 leading-relaxed">{message}</span>
      <button
        type="button"
        onClick={() => useLayoutNotice.setState({ message: null })}
        aria-label="關閉提示"
        className="shrink-0 rounded-full p-1 transition hover:bg-amber-200/70"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
