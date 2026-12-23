import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Copy, FolderHeart, MessageCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { useModelStore } from '../store/useModelStore';
import {
  deleteScheme,
  renameScheme,
  saveAsNewScheme,
  switchScheme,
  useSchemes,
} from '../persistence/layoutPersistence';
import { MAX_NAME_LENGTH } from '../persistence/schemeStorage';
import { createShareLink, shareLinkProblem } from '../persistence/shareLink';

const NAME_IDEAS = ['爸爸版', '媽媽版'];

const formatTime = (ms: number) =>
  new Date(ms).toLocaleString('zh-HK', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Named layouts on this device, and a link that carries one to someone else. */
export const SchemesMenu: React.FC<{
  onToast: (text: string, tone?: 'ok' | 'err') => void;
}> = ({ onToast }) => {
  const { schemes, activeId, saved } = useSchemes();
  const active = schemes.find((s) => s.id === activeId);

  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  /** Shown for copying by hand when the browser blocks the clipboard */
  const [manualUrl, setManualUrl] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [maxHeight, setMaxHeight] = useState<number>();

  // On a phone the 3D pane can be much shorter than the window
  useLayoutEffect(() => {
    const button = containerRef.current?.getBoundingClientRect();
    const pane = containerRef.current?.closest('[data-hud]')?.getBoundingClientRect();
    if (open && button && pane) setMaxHeight(pane.bottom - button.bottom - 16);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open) return;
    setEditing(null);
    setConfirmDeleteId(null);
    setManualUrl(null);
  }, [open]);

  const problem = shareLinkProblem();
  const schemeName = active?.name ?? '我的方案';

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const name = saveAsNewScheme(newName);
    setNewName('');
    onToast(`已另存為「${name}」，之後的改動會儲存在這個方案`);
  };

  const handleRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing?.name.trim()) renameScheme(editing.id, editing.name);
    setEditing(null);
  };

  const makeLink = async () => {
    const link = await createShareLink(useModelStore.getState(), schemeName);
    if (link.missingModels.length > 0) {
      onToast(`連結不包括匯入的 3D 模型「${link.missingModels.join('」、「')}」，對方會見到方塊`, 'err');
    }
    return link;
  };

  const handleCopy = async () => {
    const { url, missingModels } = await makeLink();
    if (await copyText(url)) {
      setManualUrl(null);
      if (missingModels.length === 0) onToast(`已複製「${schemeName}」的分享連結`);
    } else {
      setManualUrl(url);
    }
  };

  const handleWhatsApp = async () => {
    // Opened before the link is ready, because browsers block windows opened after a wait
    const target = window.open('', '_blank');
    const { url } = await makeLink();
    const message = `高曦苑 304 室佈局「${schemeName}」：\n${url}`;
    const href = `https://wa.me/?text=${encodeURIComponent(message)}`;
    if (target) {
      target.opener = null;
      target.location.href = href;
    } else {
      setManualUrl(url);
    }
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={(e) => e.stopPropagation()}
      className="pointer-events-auto relative shrink-0"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`方案：${schemeName}，按此切換、另存或分享`}
        title="切換、另存或分享方案"
        className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition ${
          open
            ? 'bg-cream-espresso text-white'
            : 'spatial-glass text-cream-espresso hover:bg-white/90'
        }`}
      >
        <FolderHeart className="h-3.5 w-3.5 shrink-0" />
        <span className="max-w-[4.5rem] truncate sm:max-w-[8rem]">{schemeName}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="方案"
          style={{ maxHeight }}
          className="absolute left-0 mt-2 w-72 overflow-y-auto rounded-2xl border border-cream-sand bg-[#FFFCF7] p-3 text-xs text-cream-espresso shadow-xl"
        >
          <p className={saved ? 'text-cream-taupe' : 'font-semibold text-red-700'} role="status">
            {saved
              ? '每次移位、旋轉或改尺寸都會自動儲存在這個瀏覽器。'
              : '瀏覽器未能儲存最新改動，請複製分享連結或匯出檔案備份。'}
          </p>

          <ul className="mt-2 space-y-1">
            {schemes.map((s) => {
              const isActive = s.id === activeId;
              if (editing?.id === s.id) {
                return (
                  <li key={s.id}>
                    <form onSubmit={handleRename} className="flex gap-1">
                      <input
                        autoFocus
                        value={editing.name}
                        maxLength={MAX_NAME_LENGTH}
                        onChange={(e) => setEditing({ id: s.id, name: e.target.value })}
                        aria-label="方案名稱"
                        className="min-w-0 flex-1 rounded-lg border border-cream-oak bg-white px-2 py-1.5"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-cream-espresso px-2.5 font-semibold text-white"
                      >
                        確定
                      </button>
                    </form>
                  </li>
                );
              }
              if (confirmDeleteId === s.id) {
                return (
                  <li
                    key={s.id}
                    className="flex items-center gap-1 rounded-xl bg-red-50 px-2 py-1.5"
                  >
                    <span className="min-w-0 flex-1 truncate">刪除「{s.name}」？不能復原</span>
                    <button
                      type="button"
                      onClick={() => {
                        deleteScheme(s.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-lg bg-red-700 px-2 py-1 font-semibold text-white"
                    >
                      刪除
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg px-2 py-1 hover:bg-white"
                    >
                      取消
                    </button>
                  </li>
                );
              }
              return (
                <li
                  key={s.id}
                  className={`flex items-center rounded-xl ${
                    isActive ? 'bg-[#F4EAD8]' : 'hover:bg-cream-sand/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => !isActive && switchScheme(s.id)}
                    aria-current={isActive}
                    className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left"
                  >
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-cream-caramel' : 'invisible'}`}
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{s.name}</span>
                      <span className="block text-[10.5px] text-cream-taupe">
                        {formatTime(s.updatedAt)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing({ id: s.id, name: s.name })}
                    aria-label={`改名：${s.name}`}
                    className="rounded-lg p-2 text-cream-taupe hover:text-cream-espresso"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {schemes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(s.id)}
                      aria-label={`刪除：${s.name}`}
                      className="rounded-lg p-2 text-cream-taupe hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <form onSubmit={handleCreate} className="mt-3 border-t border-cream-sand pt-3">
            <label htmlFor="new-scheme-name" className="font-semibold">
              把目前佈局另存為新方案
            </label>
            <div className="mt-1.5 flex gap-1">
              <input
                id="new-scheme-name"
                value={newName}
                maxLength={MAX_NAME_LENGTH}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="例如：媽媽版"
                className="min-w-0 flex-1 rounded-lg border border-cream-sand bg-white px-2 py-1.5"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="flex items-center gap-1 rounded-lg bg-cream-espresso px-2.5 font-semibold text-white disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                另存
              </button>
            </div>
            <div className="mt-1.5 flex gap-1">
              {NAME_IDEAS.filter((n) => !schemes.some((s) => s.name === n)).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNewName(n)}
                  className="rounded-full bg-cream-sand/70 px-2.5 py-1 text-[11px] hover:bg-cream-sand"
                >
                  {n}
                </button>
              ))}
            </div>
          </form>

          <div className="mt-3 border-t border-cream-sand pt-3">
            <p className="font-semibold">分享「{schemeName}」給家人</p>
            {problem && <p className="mt-1 text-red-700">{problem}</p>}
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-cream-caramel py-2 font-semibold text-white hover:bg-[#A3734B]"
              >
                <Copy className="h-3.5 w-3.5" />
                複製連結
              </button>
              <button
                type="button"
                onClick={() => void handleWhatsApp()}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-[#1F7A4D] py-2 font-semibold text-white hover:bg-[#19633E]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </button>
            </div>
            {manualUrl && (
              <label className="mt-2 block">
                <span className="text-cream-taupe">瀏覽器不准自動複製，請長按或全選後複製：</span>
                <input
                  readOnly
                  value={manualUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="mt-1 w-full rounded-lg border border-cream-sand bg-white px-2 py-1.5 font-mono text-[10.5px]"
                />
              </label>
            )}
            <p className="mt-2 leading-relaxed text-cream-taupe">
              連結載有複製一刻的佈局，之後再改要重新傳一次。任何人有連結都能打開。
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
