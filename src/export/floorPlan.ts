import { doorStyleOf, type DoorFinish } from '../data/doorStyles';
import { FRAMING_PLAN } from '../data/plan';
import { doorSymbol } from '../interior/doorSymbol';
import { doorFrame, wallRect, type Rect } from '../interior/geometry';
import type { LivePlan } from '../interior/livePlan';
import type {
  DoorOpening,
  FurnitureCatalogItem,
  FurnitureInstance,
  RoomId,
  RoomZone,
  Vec2Tuple,
} from '../types/model';
import type { BomLine } from './bom';

/** A3 landscape. All drawing units below are paper millimetres; plan coordinates are metres. */
export const SHEET = { width: 420, height: 297 } as const;
const SCALE = 30;
const MM_PER_M = 1000 / SCALE;
const ORIGIN = { x: 56, y: 76 };
const PANEL = { x: 297, width: 115 };

const FONT =
  "'PingFang HK','PingFang TC','Microsoft JhengHei','Noto Sans TC','Noto Sans CJK TC','Noto Sans HK',sans-serif";
const INK = '#2B2927';
const DIM = '#5E5144';

/** Leaf fill and line colour of a door, shared with the 2D view and the mini-map */
export const DOOR_COLOURS: Readonly<Record<DoorFinish, { fill: string; line: string }>> = {
  glass: { fill: '#CBE6F5', line: '#4F7A94' },
  wood: { fill: '#DFC39D', line: '#8A623C' },
  cream: { fill: '#F4EDE0', line: '#8E8173' },
};

type Point = [number, number];

export interface TvMillworkFootprint {
  spanMinX: number;
  spanMaxX: number;
  wallBackZ: number;
  frontZ: number;
}

export interface FloorPlanInput {
  plan: LivePlan;
  lines: readonly BomLine[];
  tvMillwork: TvMillworkFootprint;
  dateLabel: string;
}

const px = (x: number) => ORIGIN.x + x * MM_PER_M;
const pz = (z: number) => ORIGIN.y + z * MM_PER_M;
const n = (v: number) => Number(v.toFixed(3));
const mm = (meters: number) => Math.round(meters * 1000);
const fmt = (millimetres: number) => millimetres.toLocaleString('en-US');

function esc(text: string): string {
  return text
    // Control characters are not allowed in XML and would make the whole image fail to load.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Approximate text width: CJK glyphs are one em wide, the rest a little over half. */
function textWidth(text: string, size: number): number {
  let em = 0;
  for (const ch of text) em += ch.charCodeAt(0) > 0x2e7f ? 1 : 0.58;
  return em * size;
}

function truncate(text: string, size: number, maxWidth: number): string {
  if (textWidth(text, size) <= maxWidth) return text;
  let out = '';
  for (const ch of text) {
    if (textWidth(`${out}${ch}…`, size) > maxWidth) break;
    out += ch;
  }
  return `${out}…`;
}

interface TextOptions {
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  fill?: string;
  rotate?: number;
  halo?: boolean;
}

/** `y` is the vertical centre of the text. */
function text(x: number, y: number, value: string, o: TextOptions = {}): string {
  const { size = 2.6, anchor = 'start', weight = 400, fill = INK, rotate = 0, halo = false } = o;
  const transform = rotate ? ` transform="rotate(${rotate} ${n(x)} ${n(y)})"` : '';
  const stroke = halo
    ? ' stroke="#FFFFFF" stroke-width="0.9" stroke-linejoin="round" paint-order="stroke"'
    : '';
  return `<text x="${n(x)}" y="${n(y + size * 0.35)}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}"${stroke}${transform}>${esc(value)}</text>`;
}

function line(x1: number, y1: number, x2: number, y2: number, stroke: string, width: number, dash = ''): string {
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
}

function planRect(r: Rect, attrs: string): string {
  return `<rect x="${n(px(r.minX))}" y="${n(pz(r.minZ))}" width="${n((r.maxX - r.minX) * MM_PER_M)}" height="${n((r.maxZ - r.minZ) * MM_PER_M)}" ${attrs}/>`;
}

/** Opening span along its wall, extended through the full wall thickness. */
function openingRect(o: { start: readonly [number, number]; end: readonly [number, number] }, wall: Rect): Rect {
  return o.start[0] === o.end[0]
    ? { ...wall, minZ: Math.min(o.start[1], o.end[1]), maxZ: Math.max(o.start[1], o.end[1]) }
    : { ...wall, minX: Math.min(o.start[0], o.end[0]), maxX: Math.max(o.start[0], o.end[0]) };
}

/** A run of dimensions between consecutive coordinates, along x (horizontal) or z (vertical). */
function dimensionChain(axis: 'x' | 'z', at: number, coords: readonly number[], extendTo: number): string {
  const stops = [...new Set(coords.map(mm))].sort((a, b) => a - b).map((v) => v / 1000);
  const horizontal = axis === 'x';
  const pos = (v: number): Point => (horizontal ? [px(v), pz(at)] : [px(at), pz(v)]);
  const out: string[] = [];
  const [sx, sy] = pos(stops[0]);
  const [ex, ey] = pos(stops[stops.length - 1]);
  out.push(line(sx, sy, ex, ey, DIM, 0.2));
  let narrowCount = 0;
  stops.forEach((v, i) => {
    const [x, y] = pos(v);
    out.push(
      horizontal
        ? line(x, y, x, pz(extendTo), '#C9BFB3', 0.1)
        : line(x, y, px(extendTo), y, '#C9BFB3', 0.1)
    );
    out.push(line(x - 0.9, y + 0.9, x + 0.9, y - 0.9, DIM, 0.35));
    if (i === 0) return;
    const label = fmt(mm(v) - mm(stops[i - 1]));
    const length = (v - stops[i - 1]) * MM_PER_M;
    const [mx, my] = pos((v + stops[i - 1]) / 2);
    // Labels that do not fit their segment go to the other side of the line, staggered.
    const narrow = length < textWidth(label, 2.5) + 1.6;
    const offset = narrow ? 2 + (narrowCount++ % 2) * 2.3 : -1.9;
    const size = narrow ? 2.1 : 2.5;
    out.push(
      horizontal
        ? text(mx, my + offset, label, { size, anchor: 'middle', fill: DIM, halo: true })
        : text(mx + offset, my, label, { size, anchor: 'middle', fill: DIM, rotate: -90, halo: true })
    );
  });
  return out.join('');
}

const ROUND_GENERATORS = new Set(['rug_round', 'table_pedestal']);

/** L-shaped footprints, using the same proportions as the 3D builders in expandedBuilders.ts. */
function lShape(item: FurnitureCatalogItem): { mainD: number; wingW: number; side: 1 | -1 } | null {
  const { width: w, depth: d } = item.dimensions;
  switch (item.generatorKey) {
    case 'sofa_l_left':
    case 'sofa_oak_l_corner':
      return { mainD: Math.min(0.84, d * 0.6), wingW: Math.min(0.68, w * 0.33), side: 1 };
    case 'sofa_l_right':
      return { mainD: Math.min(0.84, d * 0.6), wingW: Math.min(0.68, w * 0.33), side: -1 };
    case 'desk_pc_l_corner':
      return { mainD: Math.min(0.54, d * 0.56), wingW: Math.min(0.46, w * 0.36), side: 1 };
    case 'wardrobe_l_corner':
    case 'wardrobe_l_corner_hanging': {
      const wing = Math.min(0.56, d * 0.5, w * 0.42);
      return { mainD: wing, wingW: wing, side: -1 };
    }
    default:
      return null;
  }
}

/** Outline in plan coordinates. */
function footprint(inst: FurnitureInstance, item: FurnitureCatalogItem): Point[] {
  const { width: w, depth: d } = item.dimensions;
  const l = lShape(item);
  let local: Point[];
  if (
    ROUND_GENERATORS.has(item.generatorKey ?? '') ||
    item.category === 'lighting' ||
    item.category === 'decor'
  ) {
    local = Array.from({ length: 36 }, (_, i): Point => {
      const a = (i / 36) * Math.PI * 2;
      return [(Math.cos(a) * w) / 2, (Math.sin(a) * d) / 2];
    });
  } else if (l) {
    const inner = l.side * (w / 2 - l.wingW);
    local = [
      [(-l.side * w) / 2, -d / 2],
      [(l.side * w) / 2, -d / 2],
      [(l.side * w) / 2, d / 2],
      [inner, d / 2],
      [inner, -d / 2 + l.mainD],
      [(-l.side * w) / 2, -d / 2 + l.mainD],
    ];
  } else {
    local = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  }
  const s = inst.scale ?? 1;
  const cos = Math.cos(inst.rotationY);
  const sin = Math.sin(inst.rotationY);
  return local.map(([x, z]) => [
    inst.position[0] + s * (x * cos + z * sin),
    inst.position[2] + s * (-x * sin + z * cos),
  ]);
}

function boundsOf(points: readonly Readonly<Vec2Tuple>[]): Rect {
  const xs = points.map((p) => p[0]);
  const zs = points.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

function contains(points: readonly Point[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, zi] = points[i];
    const [xj, zj] = points[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function overlapArea(a: Rect, b: Rect): number {
  return (
    Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX)) *
    Math.max(0, Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ))
  );
}

function centred(x: number, z: number, widthMm: number, heightMm: number): Rect {
  const hw = widthMm / MM_PER_M / 2;
  const hh = heightMm / MM_PER_M / 2;
  return { minX: x - hw, maxX: x + hw, minZ: z - hh, maxZ: z + hh };
}

/** Lowest-scoring point on a 50 mm grid inside `area`. */
function bestPoint(area: Rect, score: (x: number, z: number) => number): Point {
  let best: Point = [(area.minX + area.maxX) / 2, (area.minZ + area.maxZ) / 2];
  let bestScore = score(...best);
  for (let x = area.minX; x <= area.maxX; x += 0.05) {
    for (let z = area.minZ; z <= area.maxZ; z += 0.05) {
      const s = score(x, z);
      if (s < bestScore) {
        bestScore = s;
        best = [x, z];
      }
    }
  }
  return best;
}

const points = (outline: readonly Readonly<Vec2Tuple>[]) =>
  outline.map(([x, z]) => `${n(px(x))},${n(pz(z))}`).join(' ');

/** Leaves of a door where they stand when open, with the swing of a hinged one and any rail */
function doorDrawing(door: DoorOpening, thickness: number): { svg: string; leaves: Rect[] } {
  const { leaves, arc, track } = doorSymbol(door, thickness);
  if (!door.leaf) return { svg: '', leaves: [] };
  const colour = DOOR_COLOURS[doorStyleOf(door.leaf.style).finish];
  const dashed = (path: readonly Vec2Tuple[]) =>
    path.length
      ? `<polyline points="${points(path)}" fill="none" stroke="${colour.line}" stroke-width="0.25" stroke-dasharray="1.2 0.8"/>`
      : '';
  const panels = leaves.map(
    (leaf) => `<polygon points="${points(leaf)}" fill="${colour.fill}" stroke="${colour.line}" stroke-width="0.2"/>`
  );
  return { svg: dashed(track) + dashed(arc) + panels.join(''), leaves: leaves.map(boundsOf) };
}

/** A room as dimensioned and listed: its largest clear rectangle and its clear area */
interface SheetRoom {
  id: string;
  name: string;
  clear: Rect;
  areaSqm: number;
}

const rectArea = (r: Rect) => (r.maxX - r.minX) * (r.maxZ - r.minZ);

/** Rooms that still stand on their own, any new closed space, and the entrance */
function sheetRooms(plan: LivePlan, foyer: Rect): SheetRoom[] {
  // Zones the walls leave as built carry brochure areas: take theirs from the drawn size instead.
  const asBuilt = (r: RoomZone) => FRAMING_PLAN.rooms.includes(r);
  return [
    ...plan.rooms
      .filter((r) => !r.mergedWith)
      .map((r) => ({
        id: r.id,
        name: r.nameZh,
        clear: r.bounds,
        areaSqm: asBuilt(r) ? rectArea(r.bounds) : r.areaSqm,
      })),
    ...plan.extraZones.map((z) => ({ id: z.id, name: z.nameZh, clear: z.bounds, areaSqm: z.areaSqm })),
    { id: 'foyer', name: '玄關', clear: foyer, areaSqm: rectArea(foyer) },
  ];
}

interface PlacedPiece {
  no: number;
  points: Point[];
  box: Rect;
  fill: string;
  isRug: boolean;
  /** Hangs from the ceiling: drawn dashed, over what stands below it */
  isHung: boolean;
}

export function buildFloorPlanSvg({ plan, lines, tvMillwork, dateLabel }: FloorPlanInput): string {
  const out: string[] = [];
  const wallRects = new Map(plan.walls.map((w) => [w.id, wallRect(w)]));
  const wallOf = (id: string): Rect => {
    const r = wallRects.get(id);
    if (!r) throw new Error(`Framing Plan 缺少牆身 ${id}`);
    return r;
  };
  const { envelope } = plan;

  const kitchenSouth = wallOf('wall_vbk_kitchen_south');
  const bathEast = wallOf('wall_vbk_bath_east');
  const rooms = sheetRooms(plan, {
    minX: bathEast.maxX,
    maxX: envelope.maxX,
    minZ: kitchenSouth.maxZ,
    maxZ: wallOf('wall_vbk_bath_south').maxZ,
  });
  const roomOf = (id: RoomId) => plan.rooms.find((r) => r.id === id)!;
  const kitchen = roomOf('kitchen').bounds;
  const bath = roomOf('bath').bounds;

  // ---- Floor and fixed millwork ----
  out.push(planRect({ minX: 0, maxX: envelope.maxX, minZ: 0, maxZ: envelope.hallMaxZ }, 'fill="#FBF9F5"'));
  out.push(planRect(kitchen, 'fill="#F3EFE8"'));
  out.push(planRect(bath, 'fill="#F3EFE8"'));
  const tv: Rect = {
    minX: tvMillwork.spanMinX,
    maxX: tvMillwork.spanMaxX,
    minZ: tvMillwork.wallBackZ,
    maxZ: tvMillwork.frontZ,
  };
  out.push(planRect(tv, 'fill="#EFE7DB" stroke="#A08B73" stroke-width="0.2" stroke-dasharray="1.2 0.8"'));

  // ---- Furniture: rugs at the bottom, then large pieces before small ones ----
  const pieces: PlacedPiece[] = lines
    .flatMap((l) => {
      const { item } = l;
      if (!item) return [];
      return l.instances.map((inst) => {
        const points = footprint(inst, item);
        return { no: l.no, points, box: boundsOf(points), fill: l.colorHex, isRug: item.category === 'rug', isHung: item.mount === 'ceiling' };
      });
    })
    .sort(
      (a, b) =>
        Number(b.isRug) - Number(a.isRug) ||
        Number(a.isHung) - Number(b.isHung) ||
        overlapArea(b.box, b.box) - overlapArea(a.box, a.box)
    );
  for (const p of pieces) {
    out.push(
      `<polygon points="${points(p.points)}" fill="${esc(p.fill)}" fill-opacity="${p.isHung ? 0.25 : p.isRug ? 0.4 : 0.85}" stroke="#6E5C4D" stroke-width="0.25" stroke-linejoin="round"${p.isRug || p.isHung ? ' stroke-dasharray="1 0.6"' : ''}/>`
    );
  }

  // ---- Walls, windows, doors ----
  for (const w of plan.walls) {
    const fill =
      w.category === 'vbk_wet_zone'
        ? '#6A5F55'
        : w.category === 'interior_partition'
          ? '#B9AC9D'
          : w.category === 'glass_sliding_partition'
            ? '#A9CBDD'
            : INK;
    out.push(planRect(wallOf(w.id), `fill="${fill}"`));
  }

  const obstacles: Rect[] = [tv];
  const label = (x: number, z: number, value: string, vertical = false, fill = INK) => {
    const size = 2.3;
    const w = textWidth(value, size) + 1;
    obstacles.push(vertical ? centred(x, z, size + 1, w) : centred(x, z, w, size + 1));
    return text(px(x), pz(z), value, { size, anchor: 'middle', rotate: vertical ? -90 : 0, fill, halo: true });
  };
  const labels: string[] = [];

  for (const win of plan.windows) {
    const wall = wallOf(win.wallId);
    const r = openingRect(win, wall);
    const colour = win.isFixedStatutory ? '#B45309' : '#3E718F';
    out.push(planRect(r, `fill="${win.isFixedStatutory ? '#FDE9C8' : '#E3F1F8'}" stroke="${colour}" stroke-width="0.25"`));
    const vertical = win.start[0] === win.end[0];
    const cx = (r.minX + r.maxX) / 2;
    const cz = (r.minZ + r.maxZ) / 2;
    out.push(
      vertical
        ? line(px(cx), pz(r.minZ), px(cx), pz(r.maxZ), colour, 0.25)
        : line(px(r.minX), pz(cz), px(r.maxX), pz(cz), colour, 0.25)
    );
    const caption = `${win.id}${win.isFixedStatutory ? ' 固定窗' : ''} ${fmt(mm(win.width))}`;
    const ac = win.acPlatformBounds;
    if (ac) {
      out.push(planRect(ac, 'fill="#F4F1EC" stroke="#8E8173" stroke-width="0.2" stroke-dasharray="1 0.7"'));
      labels.push(label((ac.minX + ac.maxX) / 2, (ac.minZ + ac.maxZ) / 2, '冷氣機台', false, '#7B6F62'));
    }
    if (vertical) {
      // Centre the caption on the longer part of the window that is clear of the AC platform.
      const after = ac ? r.maxZ - ac.maxZ : 0;
      const before = ac ? ac.minZ - r.minZ : 0;
      const z = !ac ? cz : after >= before ? (ac.maxZ + r.maxZ) / 2 : (r.minZ + ac.minZ) / 2;
      labels.push(label(r.minX - 0.09, z, caption, true, colour));
    } else {
      labels.push(label(cx, r.minZ - 0.09, caption, false, colour));
    }
  }

  for (const door of plan.doors) {
    const r = openingRect(door, wallOf(door.wallId));
    const cx = (r.minX + r.maxX) / 2;
    const cz = (r.minZ + r.maxZ) / 2;
    const width = fmt(mm(door.width));
    out.push(planRect(r, 'fill="#FFFFFF"'));
    if (!door.leaf) {
      // The main door, which cannot be changed
      const [hx, hz] = door.start;
      const rad = door.width * MM_PER_M;
      out.push(
        `<path d="M ${n(px(hx) - rad)} ${n(pz(hz))} A ${n(rad)} ${n(rad)} 0 0 0 ${n(px(hx))} ${n(pz(hz) + rad)}" fill="none" stroke="#8A6D50" stroke-width="0.25" stroke-dasharray="1.2 0.8"/>`
      );
      out.push(line(px(hx), pz(hz), px(hx) - rad, pz(hz), '#6E5843', 0.6));
      obstacles.push({ minX: hx - door.width, maxX: hx, minZ: hz - 0.03, maxZ: hz + 0.03 });
      labels.push(label(r.maxX + 0.1, cz, `大門 ${width}`, true));
      continue;
    }
    const drawing = doorDrawing(door, plan.walls.find((w) => w.id === door.wallId)!.thickness);
    out.push(drawing.svg);
    obstacles.push(...drawing.leaves);
    const name =
      door.id === 'DOOR_KITCHEN' ? '廚房門' : door.id === 'DOOR_BATH' ? '浴室門' : doorStyleOf(door.leaf.style).nameZh;
    // Captions go on the side of the wall that the leaf leaves clear.
    const { normal } = doorFrame(door);
    const away = -door.leaf.side;
    const vertical = door.start[0] === door.end[0];
    const x = vertical ? (normal[0] * away < 0 ? r.minX - 0.09 : r.maxX + 0.09) : cx;
    const z = vertical ? cz : normal[1] * away < 0 ? r.minZ - 0.09 : r.maxZ + 0.09;
    labels.push(label(x, z, `${name} ${width}`, vertical));
  }
  labels.push(label((tv.minX + tv.maxX) / 2, tv.minZ + 0.07, `電視牆訂造櫃 ${fmt(mm(tv.maxX - tv.minX))} × ${fmt(mm(tv.maxZ - tv.minZ))}`, false, '#7A654D'));

  // ---- Room labels: the spot in each room that hides the least furniture ----
  const roomLabels: string[] = [];
  for (const room of rooms) {
    const c = room.clear;
    const size = `${fmt(mm(c.maxX - c.minX))} × ${fmt(mm(c.maxZ - c.minZ))}`;
    const w = Math.max(textWidth(room.name, 2.9), textWidth(size, 2.6)) + 2.4;
    const h = 8;
    const hw = w / MM_PER_M / 2;
    const hh = h / MM_PER_M / 2;
    const area: Rect = { minX: c.minX + hw, maxX: c.maxX - hw, minZ: c.minZ + hh, maxZ: c.maxZ - hh };
    const mid: Point = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
    const [x, z] = bestPoint(area, (cx, cz) => {
      const box = centred(cx, cz, w, h);
      let s = Math.hypot(cx - mid[0], cz - mid[1]) * 0.02;
      for (const p of pieces) s += overlapArea(box, p.box) * (p.isRug ? 0.2 : 1);
      for (const o of obstacles) s += overlapArea(box, o) * 20;
      return s;
    });
    const box = centred(x, z, w, h);
    obstacles.push(box);
    roomLabels.push(planRect(box, 'rx="1" fill="#FFFFFF" fill-opacity="0.9" stroke="#D8CBB8" stroke-width="0.15"'));
    roomLabels.push(text(px(x), pz(z) - 1.8, room.name, { size: 2.9, anchor: 'middle', weight: 700 }));
    roomLabels.push(text(px(x), pz(z) + 1.9, size, { size: 2.6, anchor: 'middle' }));
  }

  // ---- Numbered markers, kept off labels, other markers and overlapping smaller pieces ----
  const markers: string[] = [];
  const markerSize = 4.4;
  pieces.forEach((p, i) => {
    const mid: Point = [(p.box.minX + p.box.maxX) / 2, (p.box.minZ + p.box.maxZ) / 2];
    const [x, z] = bestPoint(p.box, (cx, cz) => {
      const box = centred(cx, cz, markerSize, markerSize);
      let s = Math.hypot(cx - mid[0], cz - mid[1]) * 0.2;
      if (!contains(p.points, cx, cz)) s += 50;
      const half = markerSize / MM_PER_M / 2;
      const samples: Point[] = [[cx, cz], [cx - half, cz], [cx + half, cz], [cx, cz - half], [cx, cz + half]];
      s += samples.filter(([sx, sz]) => pieces.some((q, j) => j > i && contains(q.points, sx, sz))).length;
      for (const o of obstacles) s += overlapArea(box, o) * 2000;
      return s;
    });
    obstacles.push(centred(x, z, markerSize, markerSize));
    markers.push(`<circle cx="${n(px(x))}" cy="${n(pz(z))}" r="2" fill="#B86B35" stroke="#FFFFFF" stroke-width="0.3"/>`);
    markers.push(text(px(x), pz(z), String(p.no), { size: 2.5, anchor: 'middle', weight: 700, fill: '#FFFFFF' }));
  });

  // ---- Dimension chains, measured between wall faces ----
  const w1 = plan.windows.find((w) => w.id === 'W1')!;
  const w2 = plan.windows.find((w) => w.id === 'W2')!;
  const mainDoor = plan.doors.find((d) => d.id === 'DOOR_MAIN')!;
  const { minX, maxX, minZ, hallMinZ, hallMaxZ } = envelope;
  /** A room edge as a dimension stop; rooms that no wall sets apart have none */
  const edge = (id: RoomId, side: keyof Rect) => rooms.filter((r) => r.id === id).map((r) => r.clear[side]);
  const chains = [
    dimensionChain('x', -1.72, [minX, ...edge('master', 'maxX'), wallOf('wall_vbk_bath_west').minX, bath.minX, bath.maxX, kitchen.minX, maxX], minZ - 0.12),
    dimensionChain('x', -1.94, [minX, maxX], -1.72),
    dimensionChain('x', 5.04, [minX, ...edge('single', 'maxX'), ...edge('living', 'minX'), ...edge('living', 'maxX'), ...edge('helper', 'minX'), maxX], hallMaxZ + 0.27),
    dimensionChain('x', 5.3, [minX, maxX], 5.04),
    dimensionChain('z', -0.92, [hallMinZ, w1.start[1], w1.end[1], w2.start[1], w2.end[1], hallMaxZ], -0.17),
    dimensionChain('z', -1.18, [hallMinZ, ...edge('master', 'maxZ'), ...edge('single', 'minZ'), hallMaxZ], -0.92),
    dimensionChain('z', -1.4, [hallMinZ, hallMaxZ], -1.18),
    dimensionChain('z', 6.76, [minZ, kitchen.maxZ, kitchenSouth.maxZ, mainDoor.start[1], mainDoor.end[1], hallMaxZ], 6.43),
    dimensionChain('z', 7.02, [minZ, hallMaxZ], 6.76),
  ];

  out.push(...chains, ...labels, ...roomLabels, ...markers);

  // ---- Title and tables ----
  const { x: tx, width: tw } = PANEL;
  const right = tx + tw;
  out.push(text(tx, 13, plan.unitNameZh, { size: 5.6, weight: 700 }));
  out.push(text(tx, 20, '傢俬佈置及平面尺寸圖', { size: 4.2, weight: 700 }));
  out.push(
    text(tx, 26, `日期 ${dateLabel}　·　單位：毫米 (mm)`, { size: 2.7, fill: DIM })
  );
  out.push(text(tx, 30.5, `比例 1:${SCALE}（以 A3 原尺寸列印）`, { size: 2.7, fill: DIM }));

  let y = 38;
  out.push(text(tx, y, '房間淨尺寸（牆面至牆面）', { size: 3.1, weight: 700 }));
  out.push(text(right, y, '闊 × 深　／　面積', { size: 2.5, anchor: 'end', fill: DIM }));
  y += 2.8;
  out.push(line(tx, y, right, y, INK, 0.25));
  for (const room of rooms) {
    const w = mm(room.clear.maxX - room.clear.minX);
    const d = mm(room.clear.maxZ - room.clear.minZ);
    y += 2.8;
    out.push(text(tx, y, room.name));
    out.push(text(right - 19, y, `${fmt(w)} × ${fmt(d)}`, { anchor: 'end' }));
    out.push(text(right, y, `${room.areaSqm.toFixed(2)} m²`, { anchor: 'end' }));
    y += 2;
    out.push(line(tx, y, right, y, '#E3DACE', 0.12));
  }

  y += 7;
  const totalPieces = lines.reduce((sum, l) => sum + l.instances.length, 0);
  out.push(text(tx, y, `傢俬（編號與傢俬清單項次相同，共 ${totalPieces} 件）`, { size: 3.1, weight: 700 }));
  y += 2.8;
  out.push(line(tx, y, right, y, INK, 0.25));
  // Long lists shrink to stay on the sheet.
  const rowH = Math.min(4.8, (SHEET.height - 10 - y) / Math.max(1, lines.length));
  const rowText = Math.min(2.6, rowH * 0.62);
  for (const l of lines) {
    const mid = y + rowH / 2;
    const size = l.sizeMm
      ? `${fmt(l.sizeMm.width)} × ${fmt(l.sizeMm.depth)} × ${fmt(l.sizeMm.height)}`
      : '尺寸不詳（圖上未顯示）';
    const name = l.item?.nameZh ?? l.catalogId;
    out.push(text(tx + 4, mid, String(l.no), { size: rowText, anchor: 'end', weight: 700, fill: '#B86B35' }));
    out.push(text(tx + 6, mid, truncate(name, rowText, tw - 52), { size: rowText }));
    out.push(text(right - 9, mid, size, { size: rowText, anchor: 'end' }));
    out.push(text(right, mid, `× ${l.instances.length}`, { size: rowText, anchor: 'end' }));
    y += rowH;
    out.push(line(tx, y, right, y, '#E3DACE', 0.12));
  }

  // ---- Legend, scale bar and notes ----
  const ly = 264;
  let lx = 10;
  for (const [fill, name] of [
    [INK, '結構牆／外牆（不可改動）'],
    ['#6A5F55', '廚廁預製牆 VBK（不可改動）'],
    ['#B9AC9D', '輕間隔牆（可移動）'],
    ['#A9CBDD', '玻璃間隔（可移動）'],
    ['#E3F1F8', '窗（不可改動）'],
  ]) {
    out.push(`<rect x="${n(lx)}" y="${ly - 1.5}" width="5" height="3" fill="${fill}" stroke="#8E8173" stroke-width="0.12"/>`);
    out.push(text(lx + 6.5, ly, name, { size: 2.6 }));
    lx += 11.5 + textWidth(name, 2.6);
  }
  for (let i = 0; i < 4; i++) {
    out.push(`<rect x="${n(10 + (i * MM_PER_M) / 2)}" y="270" width="${n(MM_PER_M / 2)}" height="1.6" fill="${i % 2 ? '#FFFFFF' : INK}" stroke="${INK}" stroke-width="0.15"/>`);
  }
  for (const m of [0, 1, 2]) out.push(text(10 + m * MM_PER_M, 274, m === 2 ? '2 m' : String(m), { size: 2.4, anchor: 'middle' }));
  // The helper's corner stays as built until partitions close it in.
  const helperNote = FRAMING_PLAN.rooms.includes(roomOf('helper'))
    ? '工人姐姐區為開放位置，沒有間牆，尺寸只作分區參考。'
    : '';
  [
    '1. 尺寸取自 3D 模型（根據官方售樓說明書），不包括批盪及飾面；落單或訂造前必須以收樓後現場度尺為準。',
    '2. 房間尺寸為牆面至牆面的最大長方形，面積為淨面積（非長方形房間會較闊 × 深大），玄關分開列出。',
    `3. ${helperNote}虛線框為貼天花吊櫃。圖上未畫出廚櫃、嵌入式電器及潔具；門以打開位置表示。`,
  ].forEach((note, i) => out.push(text(10, 280 + i * 4.2, note, { size: 2.6, fill: DIM })));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET.width}mm" height="${SHEET.height}mm" viewBox="0 0 ${SHEET.width} ${SHEET.height}" font-family="${FONT}"><rect width="${SHEET.width}" height="${SHEET.height}" fill="#FFFFFF"/>${out.join('')}</svg>`;
}
