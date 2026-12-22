import { create } from 'zustand';
import { useModelStore } from '../store/useModelStore';
import { loadGlb, saveGlb } from './glbStorage';
import { parseLayout, serializeLayout, type LayoutState } from './layoutSchema';

const STORAGE_KEY = 'kohei304:layout';
/** Last save that could not be fully read, kept so a bad load never destroys the only copy. */
const BACKUP_KEY = 'kohei304:layout-unreadable';
const SAVE_DELAY_MS = 400;

/** Message about saving or loading that the user should see until they dismiss it. */
export const useLayoutNotice = create<{ message: string | null }>(() => ({ message: null }));

const notify = (message: string) => useLayoutNotice.setState({ message });

const currentJson = () => JSON.stringify(serializeLayout(useModelStore.getState()));

function applyLayout(layout: LayoutState, options: { undoable: boolean }) {
  useModelStore.setState((state) => {
    const customItemIds = new Set(layout.customItems.map((i) => i.id));
    const customPluginIds = new Set(layout.customPlugins.map((p) => p.id));
    const existingUrls = new Map(state.catalogItems.map((i) => [i.id, i.glbUrl]));
    return {
      furniture: layout.furniture,
      helperVariant: layout.helperVariant,
      lightingPreset: layout.lightingPreset,
      // Items added on this device stay available, also when the loaded layout lacks them.
      catalogItems: [
        ...layout.customItems.map((i) => ({ ...i, glbUrl: existingUrls.get(i.id) })),
        ...state.catalogItems.filter((i) => !customItemIds.has(i.id)),
      ],
      plugins: [
        ...state.plugins.filter((p) => !customPluginIds.has(p.id)),
        ...layout.customPlugins,
      ],
      selectedFurnitureId: null,
      historyPast: options.undoable
        ? [...state.historyPast.slice(-29), state.furniture]
        : [],
      historyFuture: [],
    };
  });
}

function attachGlb(itemId: string, file: Blob) {
  const glbUrl = URL.createObjectURL(file);
  useModelStore.setState((state) => ({
    catalogItems: state.catalogItems.map((i) => (i.id === itemId ? { ...i, glbUrl } : i)),
  }));
}

/** Give GLB items a fresh blob URL from IndexedDB; ones with no stored file stay placeholders. */
async function restoreGlbModels() {
  const pending = useModelStore
    .getState()
    .catalogItems.filter((i) => i.sourceType === 'glb' && !i.glbUrl);
  const missing: string[] = [];
  for (const item of pending) {
    const file = await loadGlb(item.id).catch(() => null);
    if (file) {
      attachGlb(item.id, file);
    } else if (useModelStore.getState().furniture.some((f) => f.catalogId === item.id)) {
      missing.push(item.nameZh);
    }
  }
  if (missing.length > 0) {
    notify(
      `找不到 3D 模型檔案「${missing.join('」、「')}」，暫以方塊代替，位置不變。請重新匯入模型，再替換方塊。`
    );
  }
}

/** Keep an imported model file so that it survives a reload. */
export async function persistGlbFile(itemId: string, file: Blob): Promise<void> {
  try {
    await saveGlb(itemId, file);
  } catch {
    notify('瀏覽器未能儲存這個 3D 模型，重新載入後會以方塊代替。請匯出佈局檔案作備份。');
  }
}

/** Restore the saved layout, then save every later change. Call once, before the first render. */
export function startLayoutPersistence(): void {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is blocked; the first failed save tells the user.
  }

  if (raw !== null) {
    let parsed: ReturnType<typeof parseLayout>;
    try {
      parsed = parseLayout(JSON.parse(raw));
    } catch {
      parsed = { ok: false, error: '佈局資料已損壞' };
    }
    if (parsed.ok) applyLayout(parsed.layout, { undoable: false });
    if (!parsed.ok || parsed.skippedCount > 0) {
      try {
        localStorage.setItem(BACKUP_KEY, raw);
      } catch {
        // No room for a backup; the layout on screen is still usable.
      }
      notify(
        parsed.ok
          ? `有 ${parsed.skippedCount} 件傢俬的儲存資料無法讀取，已略過。`
          : `未能還原上次的佈局，現顯示預設佈局。原因：${parsed.error}`
      );
    }
    void restoreGlbModels();
  }

  // Loading alone never writes, so an unreadable save is only replaced once the user edits.
  let lastSaved = currentJson();
  let timer: number | undefined;
  let saveFailed = false;

  const save = () => {
    window.clearTimeout(timer);
    timer = undefined;
    const json = currentJson();
    if (json === lastSaved) return;
    try {
      localStorage.setItem(STORAGE_KEY, json);
      lastSaved = json;
      saveFailed = false;
    } catch {
      if (!saveFailed) {
        notify('瀏覽器未能自動儲存佈局。請用「佈局」選單匯出檔案，以免遺失改動。');
      }
      saveFailed = true;
    }
  };

  useModelStore.subscribe((state, previous) => {
    if (
      state.furniture === previous.furniture &&
      state.helperVariant === previous.helperVariant &&
      state.lightingPreset === previous.lightingPreset &&
      state.catalogItems === previous.catalogItems &&
      state.plugins === previous.plugins
    ) {
      return;
    }
    window.clearTimeout(timer);
    timer = window.setTimeout(save, SAVE_DELAY_MS);
  });

  // Do not lose a change made just before the page closes or a phone suspends the tab.
  const flush = () => {
    if (timer !== undefined) save();
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}

function toBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function fromBase64(base64: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: 'model/gltf-binary' });
}

/** Download the layout as one file, with imported GLB models embedded so it works elsewhere. */
export async function exportLayoutFile(): Promise<{ missingModels: string[] }> {
  const layout = serializeLayout(useModelStore.getState());
  const glbFiles: Record<string, string> = {};
  const missingModels: string[] = [];
  for (const item of useModelStore.getState().catalogItems) {
    if (item.sourceType !== 'glb') continue;
    try {
      if (!item.glbUrl) throw new Error('Model file unavailable');
      glbFiles[item.id] = await toBase64(await (await fetch(item.glbUrl)).blob());
    } catch {
      missingModels.push(item.nameZh);
    }
  }

  const json = JSON.stringify(
    { ...layout, exportedAt: new Date().toISOString(), glbFiles },
    null,
    2
  );
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `ko-hei-304-layout-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return { missingModels };
}

/** Load a layout file. The current layout is untouched unless the file is valid. */
export async function importLayoutFile(
  file: Blob
): Promise<{ ok: true; skippedCount: number } | { ok: false; error: string }> {
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: '檔案已損壞，或不是佈局 JSON 檔案' };
  }
  const parsed = parseLayout(raw);
  if (!parsed.ok) return parsed;

  applyLayout(parsed.layout, { undoable: true });

  const glbFiles = (raw as { glbFiles?: unknown }).glbFiles;
  for (const item of parsed.layout.customItems) {
    const base64 =
      typeof glbFiles === 'object' && glbFiles !== null && Object.prototype.hasOwnProperty.call(glbFiles, item.id)
        ? (glbFiles as Record<string, unknown>)[item.id]
        : undefined;
    const alreadyLoaded = useModelStore
      .getState()
      .catalogItems.some((i) => i.id === item.id && i.glbUrl);
    if (item.sourceType !== 'glb' || alreadyLoaded || typeof base64 !== 'string') continue;
    try {
      const model = fromBase64(base64);
      attachGlb(item.id, model);
      await persistGlbFile(item.id, model);
    } catch {
      // Damaged model data: restoreGlbModels below reports it as missing.
    }
  }
  await restoreGlbModels();
  return { ok: true, skippedCount: parsed.skippedCount };
}
