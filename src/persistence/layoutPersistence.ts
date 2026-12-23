import { create } from 'zustand';
import { historyWith, useModelStore } from '../store/useModelStore';
import { loadGlb, saveGlb } from './glbStorage';
import { parseLayout, serializeLayout, type LayoutState } from './layoutSchema';
import { decodeShare, SHARE_HASH_PREFIX } from './shareLink';
import {
  LEGACY_LAYOUT_KEY,
  newSchemeId,
  parseSchemeFile,
  readSchemeFile,
  SCHEMES_KEY,
  uniqueName,
  writeSchemeFile,
  type Scheme,
  type SchemeFile,
} from './schemeStorage';

/** Last save that could not be fully read, kept so a bad load never destroys the only copy. */
const BACKUP_KEY = 'kohei304:layout-unreadable';
const SAVE_DELAY_MS = 400;
const FIRST_SCHEME_NAME = '我的方案';

/** Message about saving or loading that the user should see until they dismiss it. */
export const useLayoutNotice = create<{ message: string | null }>(() => ({ message: null }));

const notify = (message: string) => useLayoutNotice.setState({ message });

/** What the scheme menu shows. The layouts themselves stay in localStorage. */
export const useSchemes = create<{
  schemes: Pick<Scheme, 'id' | 'name' | 'updatedAt'>[];
  activeId: string;
  /** False while the browser refuses to store changes */
  saved: boolean;
}>(() => ({ schemes: [], activeId: '', saved: true }));

const currentLayout = () => serializeLayout(useModelStore.getState());
const currentJson = () => JSON.stringify(currentLayout());

/** The schemes as last read or written by this tab; the fallback when storage is blocked. */
let file: SchemeFile;
let lastSaved = '';
let timer: number | undefined;
let saveFailed = false;
/** Stored text that could not be read or backed up yet; it is not overwritten until it is. */
let unreadable: string | null = null;

/** True once no unreadable data would be lost by writing. */
function backUpUnreadable(): boolean {
  if (unreadable === null) return true;
  try {
    localStorage.setItem(BACKUP_KEY, unreadable);
    unreadable = null;
    return true;
  } catch {
    return false;
  }
}

function publish(saved = true) {
  useSchemes.setState({
    schemes: file.schemes.map(({ id, name, updatedAt }) => ({ id, name, updatedAt })),
    activeId: file.activeId,
    saved,
  });
}

/** Write the schemes, and say so once if the browser refuses. */
function store(next: SchemeFile) {
  file = next;
  const written = backUpUnreadable() && writeSchemeFile(next);
  if (!written && !saveFailed) {
    notify('瀏覽器未能自動儲存佈局。請用「佈局」選單匯出檔案，或複製分享連結，以免遺失改動。');
  }
  saveFailed = !written;
  publish(written);
}

/**
 * Schemes that another tab may have changed since this one last looked. After a refused save
 * the stored copy is behind this tab, so then this tab's own copy counts.
 */
const latest = (): SchemeFile => ({
  ...((saveFailed ? null : readSchemeFile()) ?? file),
  activeId: file.activeId,
});

/** Put unsaved edits into the active scheme now. */
export function flushSave() {
  window.clearTimeout(timer);
  timer = undefined;
  const layout = currentLayout();
  const json = JSON.stringify(layout);
  if (json === lastSaved) return;
  const base = latest();
  const name = file.schemes.find((s) => s.id === file.activeId)?.name ?? FIRST_SCHEME_NAME;
  const scheme: Scheme = { id: file.activeId, name, updatedAt: Date.now(), layout };
  const exists = base.schemes.some((s) => s.id === scheme.id);
  store({
    ...base,
    schemes: exists
      ? base.schemes.map((s) => (s.id === scheme.id ? { ...scheme, name: s.name } : s))
      : [...base.schemes, scheme],
  });
  // After a refusal the next edit tries again
  if (!saveFailed) lastSaved = json;
}

function applyLayout(layout: LayoutState, options: { undoable: boolean }) {
  useModelStore.setState((state) => {
    const customItemIds = new Set(layout.customItems.map((i) => i.id));
    const customPluginIds = new Set(layout.customPlugins.map((p) => p.id));
    const existingUrls = new Map(state.catalogItems.map((i) => [i.id, i.glbUrl]));
    return {
      furniture: layout.furniture,
      interior: layout.interior,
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
      selectedPart: null,
      historyPast: options.undoable ? historyWith(state) : [],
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
async function restoreGlbModels(prefix = '') {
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
      `${prefix}找不到 3D 模型檔案「${missing.join('」、「')}」，暫以方塊代替，位置不變。請重新匯入模型，再替換方塊。`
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

/** Show a stored scheme. Returns false, and changes nothing, if its layout cannot be read. */
function openScheme(scheme: Scheme): boolean {
  const parsed = parseLayout(scheme.layout);
  if (!parsed.ok) {
    notify(`未能打開方案「${scheme.name}」，資料仍然保留。原因：${parsed.error}`);
    return false;
  }
  if (parsed.skippedCount > 0) {
    try {
      localStorage.setItem(BACKUP_KEY, JSON.stringify(scheme.layout));
    } catch {
      // No room for a backup; the layout on screen is still usable.
    }
    notify(`有 ${parsed.skippedCount} 件傢俬或間隔的儲存資料無法讀取，已略過。`);
  }
  applyLayout(parsed.layout, { undoable: false });
  // Showing a scheme is not an edit, so it is only written back once the user changes something
  lastSaved = currentJson();
  void restoreGlbModels();
  return true;
}

const newScheme = (name: string, layout: unknown): Scheme => ({
  id: newSchemeId(),
  name,
  updatedAt: Date.now(),
  layout,
});

/** Schemes from storage; the single layout saved by older versions becomes a scheme of its own. */
function loadSchemes(): SchemeFile {
  const stored = readSchemeFile();
  if (stored) return stored;

  const first = newScheme(FIRST_SCHEME_NAME, currentLayout());
  const fresh: SchemeFile = { activeId: first.id, schemes: [first] };
  let legacy: string | null = null;
  try {
    unreadable = localStorage.getItem(SCHEMES_KEY);
    if (unreadable !== null) {
      notify(
        backUpUnreadable()
          ? '未能讀取已儲存的方案，現顯示預設佈局。原有資料已另外備份在瀏覽器內。'
          : '未能讀取已儲存的方案，亦沒有空間備份。為免覆蓋原有資料，暫時不會自動儲存，請匯出檔案備份。'
      );
      return fresh;
    }
    legacy = localStorage.getItem(LEGACY_LAYOUT_KEY);
  } catch {
    return fresh; // Storage is blocked; the first failed save tells the user.
  }
  if (legacy === null) return fresh;
  try {
    const layout: unknown = JSON.parse(legacy);
    if (!parseLayout(layout).ok) return fresh;
    notify(
      '模型已更新，現顯示新的預設佈局。你之前的擺位沒有遺失，可在「方案」選單打開「更新前的佈局」。'
    );
    return { ...fresh, schemes: [first, newScheme('更新前的佈局', layout)] };
  } catch {
    return fresh;
  }
}

/** Open the active scheme, then save every later change. Call once, before the first render. */
export function startLayoutPersistence(): void {
  file = loadSchemes();
  if (file.schemes.length > 1) writeSchemeFile(file);
  const active = file.schemes.find((s) => s.id === file.activeId);
  if (active && !openScheme(active)) {
    const replacement = newScheme(
      uniqueName(FIRST_SCHEME_NAME, file.schemes),
      currentLayout()
    );
    file = { activeId: replacement.id, schemes: [...file.schemes, replacement] };
  }
  lastSaved = currentJson();
  publish();

  useModelStore.subscribe((state, previous) => {
    if (
      state.furniture === previous.furniture &&
      state.interior === previous.interior &&
      state.lightingPreset === previous.lightingPreset &&
      state.catalogItems === previous.catalogItems &&
      state.plugins === previous.plugins
    ) {
      return;
    }
    window.clearTimeout(timer);
    timer = window.setTimeout(flushSave, SAVE_DELAY_MS);
  });

  // Do not lose a change made just before the page closes or a phone suspends the tab.
  const flush = () => {
    if (timer !== undefined) flushSave();
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });

  // Follow what another tab of this browser saves, unless this one has edits of its own.
  window.addEventListener('storage', (e) => {
    if (e.key !== SCHEMES_KEY || e.newValue === null) return;
    const next = parseSchemeFile(e.newValue);
    if (!next) return;
    const before = JSON.stringify(file.schemes.find((s) => s.id === file.activeId)?.layout);
    const scheme = next.schemes.find((s) => s.id === file.activeId);
    if (!scheme) {
      // Deleted in the other tab: keep showing it here, the next edit saves it again
      return;
    }
    file = { ...next, activeId: file.activeId };
    if (timer === undefined && JSON.stringify(scheme.layout) !== before) openScheme(scheme);
    publish();
  });

  void openSharedLink();
  window.addEventListener('hashchange', () => void openSharedLink());
}

/** Save the layout on screen as another scheme, and carry on in that one. */
export function saveAsNewScheme(name: string): string {
  flushSave();
  const base = latest();
  const scheme = newScheme(uniqueName(name, base.schemes), currentLayout());
  store({ activeId: scheme.id, schemes: [...base.schemes, scheme] });
  return scheme.name;
}

export function switchScheme(id: string) {
  flushSave();
  const base = latest();
  const scheme = base.schemes.find((s) => s.id === id);
  if (scheme && openScheme(scheme)) store({ ...base, activeId: id });
}

export function renameScheme(id: string, name: string) {
  const base = latest();
  const others = base.schemes.filter((s) => s.id !== id);
  store({
    ...base,
    schemes: base.schemes.map((s) =>
      s.id === id ? { ...s, name: uniqueName(name, others) } : s
    ),
  });
}

/** Delete a scheme. The last one cannot be deleted. */
export function deleteScheme(id: string) {
  flushSave();
  const base = latest();
  const remaining = base.schemes.filter((s) => s.id !== id);
  if (remaining.length === 0) return;
  if (id !== base.activeId) {
    store({ ...base, schemes: remaining });
    return;
  }
  const next = remaining.find(openScheme);
  if (next) store({ activeId: next.id, schemes: remaining });
}

/** If the address holds a shared layout, keep it as a scheme on this device and show it. */
async function openSharedLink() {
  if (!window.location.hash.startsWith(SHARE_HASH_PREFIX)) return;
  const payload = window.location.hash.slice(SHARE_HASH_PREFIX.length);
  // Clear the address first, so that a reload shows later edits and not the shared original
  window.history.replaceState(null, '', window.location.pathname + window.location.search);

  const shared = await decodeShare(payload);
  const parsed = shared ? parseLayout(shared.layout) : null;
  if (!shared || !parsed?.ok) {
    notify(
      `這條分享連結不完整或已損壞，未能打開。請對方重新複製一次連結。${
        parsed && !parsed.ok ? `原因：${parsed.error}` : ''
      }`
    );
    return;
  }

  flushSave();
  const base = latest();
  // The same link opened twice shows the same scheme, unless it was edited in between
  const known = base.schemes.find((s) => s.sharedFrom === payload);
  const scheme: Scheme = known ?? {
    ...newScheme(uniqueName(`${shared.name}（分享）`, base.schemes), shared.layout),
    sharedFrom: payload,
  };
  applyLayout(parsed.layout, { undoable: false });
  lastSaved = currentJson();
  store({
    activeId: scheme.id,
    schemes: known ? base.schemes : [...base.schemes, scheme],
  });
  const message = `已打開分享方案「${scheme.name}」並儲存在這部裝置。你在這裡的改動不會影響對方，原有方案亦沒有改變。`;
  notify(message);
  await restoreGlbModels(message);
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
  source: Blob
): Promise<{ ok: true; skippedCount: number } | { ok: false; error: string }> {
  let raw: unknown;
  try {
    raw = JSON.parse(await source.text());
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
