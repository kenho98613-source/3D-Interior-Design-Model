import type { FurnitureInstance } from '../types/model';
import { serializeLayout, type LayoutSource } from './layoutSchema';
import { MAX_NAME_LENGTH } from './schemeStorage';

/**
 * A layout packed into the address after `#`. Browsers never send that part to the web server,
 * but it is only packed, not encrypted: whoever has the link can open the layout.
 */
export const SHARE_HASH_PREFIX = '#s=';

/** First character of the payload: how the rest is packed. */
const PLAIN = '0.';
const DEFLATED = '1.';

const MAX_PAYLOAD_CHARS = 400_000;
const MAX_JSON_BYTES = 4_000_000;

/** [catalogId, x mm, y mm, z mm, rotation in 1/10000 rad, colour, everything less common] */
type PackedPiece = [
  string,
  number,
  number,
  number,
  number,
  string,
  Pick<FurnitureInstance, 'size' | 'options' | 'scale' | 'locked'>?,
];

const mm = (metres: number) => Math.round(metres * 1000);

function packPiece(f: FurnitureInstance): PackedPiece {
  const [x, y, z] = f.position;
  const piece: PackedPiece = [
    f.catalogId,
    mm(x),
    mm(y),
    mm(z),
    Math.round(f.rotationY * 10_000),
    f.colorHex,
  ];
  if (f.size || f.options || f.scale !== undefined || f.locked) {
    piece.push({ size: f.size, options: f.options, scale: f.scale, locked: f.locked });
  }
  return piece;
}

/** Back to the saved-layout shape, which `parseLayout` then checks field by field. */
function unpackPiece(raw: unknown, index: number): unknown {
  if (!Array.isArray(raw)) return null;
  const [catalogId, x, y, z, rotation, colorHex, extra] = raw as PackedPiece;
  return {
    ...(typeof extra === 'object' ? extra : {}),
    instanceId: `inst-shared-${index + 1}`,
    catalogId,
    position: [x / 1000, y / 1000, z / 1000],
    rotationY: rotation / 10_000,
    colorHex,
  };
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function pipe(
  bytes: Uint8Array<ArrayBuffer>,
  through: CompressionStream | DecompressionStream
): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Blob([bytes]).stream().pipeThrough(through).getReader();
  const chunks: BlobPart[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > MAX_JSON_BYTES) throw new Error('Shared layout is too large');
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

/** Build the link for the layout on screen. `missingModels`: imported GLB files it cannot carry. */
export async function createShareLink(
  state: LayoutSource,
  name: string
): Promise<{ url: string; missingModels: string[] }> {
  const layout = serializeLayout(state);
  const used = new Set(layout.furniture.map((f) => f.catalogId));
  const customItems = layout.customItems.filter((i) => used.has(i.id));
  const pluginIds = new Set(customItems.map((i) => i.pluginId));
  const json = JSON.stringify({
    ...layout,
    name,
    furniture: layout.furniture.map(packPiece),
    customItems,
    customPlugins: layout.customPlugins.filter((p) => pluginIds.has(p.id)),
  });
  const bytes = new TextEncoder().encode(json);
  let payload: string;
  try {
    payload = DEFLATED + toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw')));
  } catch {
    payload = PLAIN + toBase64Url(bytes); // Older browsers: longer link, same content
  }
  const { origin, pathname, search } = window.location;
  return {
    url: `${origin}${pathname}${search}${SHARE_HASH_PREFIX}${payload}`,
    missingModels: customItems.filter((i) => i.sourceType === 'glb').map((i) => i.nameZh),
  };
}

/** Unpack a link. The result is untrusted: pass `layout` to `parseLayout`. */
export async function decodeShare(
  payload: string
): Promise<{ name: string; layout: unknown } | null> {
  if (payload.length > MAX_PAYLOAD_CHARS) return null;
  try {
    const packed = fromBase64Url(payload.slice(2));
    const bytes = payload.startsWith(DEFLATED)
      ? await pipe(packed, new DecompressionStream('deflate-raw'))
      : payload.startsWith(PLAIN)
        ? packed
        : null;
    if (!bytes) return null;
    const raw = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    if (!Array.isArray(raw.furniture)) return null;
    const { name, ...layout } = raw;
    return {
      name: typeof name === 'string' && name ? name.slice(0, MAX_NAME_LENGTH) : '家人方案',
      layout: { ...layout, furniture: raw.furniture.map(unpackPiece) },
    };
  } catch {
    return null;
  }
}

/** Why a link made here would not open on another person's phone, or null if it would. */
export function shareLinkProblem(): string | null {
  const { protocol, hostname } = window.location;
  if (protocol === 'file:') {
    return '你正在用本機檔案打開模型，家人打不開這條連結。請用網上版本再複製。';
  }
  const local =
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(hostname);
  return local ? '你正在用本機測試網址，家人打不開這條連結。請用網上版本再複製。' : null;
}
