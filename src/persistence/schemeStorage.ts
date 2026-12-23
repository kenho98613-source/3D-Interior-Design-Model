/** Where named layouts ("schemes") live in this browser. */
export const SCHEMES_KEY = 'kohei304:schemes';
/** The single layout that versions before schemes saved. It is read once and never deleted. */
export const LEGACY_LAYOUT_KEY = 'kohei304:layout';

const FILE_VERSION = 1;
export const MAX_NAME_LENGTH = 30;

export interface Scheme {
  id: string;
  name: string;
  updatedAt: number;
  /** Serialized layout; untrusted until `parseLayout` has read it */
  layout: unknown;
  /** The share link this came from; dropped at the first edit */
  sharedFrom?: string;
}

export interface SchemeFile {
  activeId: string;
  schemes: Scheme[];
}

let idCounter = 0;
export const newSchemeId = () => `scheme-${Date.now().toString(36)}-${(idCounter += 1)}`;

/** `name`, trimmed, with a number added when another scheme already has it. */
export function uniqueName(name: string, others: readonly Pick<Scheme, 'name'>[]): string {
  const base = name.trim().slice(0, MAX_NAME_LENGTH) || '未命名方案';
  const taken = new Set(others.map((s) => s.name));
  let candidate = base;
  for (let n = 2; taken.has(candidate); n += 1) candidate = `${base} ${n}`;
  return candidate;
}

function parseScheme(raw: unknown): Scheme | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { id, name, updatedAt, layout, sharedFrom } = raw as Record<string, unknown>;
  if (typeof id !== 'string' || !id || typeof name !== 'string') return null;
  return {
    id,
    name,
    updatedAt: typeof updatedAt === 'number' ? updatedAt : 0,
    layout,
    ...(typeof sharedFrom === 'string' ? { sharedFrom } : {}),
  };
}

/** Read the stored text, or null when it is not a scheme file this version understands. */
export function parseSchemeFile(json: string): SchemeFile | null {
  try {
    const raw = JSON.parse(json) as Record<string, unknown> | null;
    if (!raw || raw.version !== FILE_VERSION || !Array.isArray(raw.schemes)) return null;
    const schemes = raw.schemes.map(parseScheme).filter((s): s is Scheme => s !== null);
    if (schemes.length === 0) return null;
    const activeId = schemes.some((s) => s.id === raw.activeId)
      ? (raw.activeId as string)
      : schemes[0].id;
    return { activeId, schemes };
  } catch {
    return null;
  }
}

export function readSchemeFile(): SchemeFile | null {
  try {
    const json = localStorage.getItem(SCHEMES_KEY);
    return json === null ? null : parseSchemeFile(json);
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses (storage blocked or full). */
export function writeSchemeFile(file: SchemeFile): boolean {
  try {
    localStorage.setItem(SCHEMES_KEY, JSON.stringify({ version: FILE_VERSION, ...file }));
    return true;
  } catch {
    return false;
  }
}
