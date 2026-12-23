import type { FramingPlanSpec, WallSegment, WindowOpening } from '../types/model';

/**
 * Turns the hand-edited `pendingSurveyParams` JSON block into values the scene and UI can use.
 *
 * Only heights, finishes and the MCB position come from the survey block. The plan (X/Z)
 * position of every wall, window and door is locked and never touched here.
 */

type WindowId = 'W1' | 'W2' | 'W3' | 'W4' | 'W5';

/** Design.md §3.2: Option B is not feasible once the beam is deeper than 300 mm */
export const LOFT_MAX_BEAM_DROP_M = 0.3;
/** Design.md §3.2: lower end of the 950–990 mm seated headroom Option B was designed for */
export const LOFT_MIN_HEADROOM_M = 0.95;

const MIN_GLAZING_HEIGHT_M = 0.3;
const MAX_BEAM_DROP_M = 1.2;
const MAX_PLASTER_MM = 80;

/**
 * Concrete walls that receive wet plaster, with the direction of the room they face.
 * VBK precast and tiled faces are excluded; `runMax` stops the north wall at the bathroom.
 */
const PLASTERED_FACES: Readonly<
  Record<string, { readonly normal: readonly [number, number]; readonly runMax?: number }>
> = {
  wall_ext_left: { normal: [1, 0] },
  wall_ext_left_pier: { normal: [1, 0] },
  wall_struct_north: { normal: [0, 1], runMax: 2.875 },
  wall_struct_south: { normal: [0, -1] },
  wall_struct_right_hall: { normal: [-1, 0] },
};

export interface PlasterFace {
  readonly normal: readonly [number, number];
  /** Upper X limit of the plastered run, in metres */
  readonly runMax?: number;
}

export interface DropBeamBox {
  readonly id: string;
  readonly labelZh: string;
  readonly wallId: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export type LoftStatus = 'ok' | 'unverified' | 'reduced' | 'infeasible';

export interface SurveyGeometry {
  readonly beamDropM: number;
  readonly beams: readonly DropBeamBox[];
  /** Plaster thickness actually modelled; 0 until `plasterToleranceMm.verified` is true */
  readonly plasterM: number;
  readonly mcb: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly visible: boolean;
  };
  readonly loft: {
    readonly status: LoftStatus;
    readonly headroomM: number;
    readonly messageZh: string;
  };
  /** Values that were out of range and therefore not applied as typed */
  readonly issuesZh: readonly string[];
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const toMm = (m: number) => Math.round(m * 1000);

export function getPlasterFace(wallId: string): PlasterFace | null {
  return PLASTERED_FACES[wallId] ?? null;
}

/** The survey gives sill heights only, so the window head stays put and the glazing height follows. */
function resolveWindows(raw: FramingPlanSpec, issues: string[]): WindowOpening[] {
  const sills = raw.pendingSurveyParams.windowSillsM;
  return raw.windows.map((win) => {
    const sill = sills[win.id as WindowId];
    if (sill === win.sillHeight) return win;
    const head = win.sillHeight + win.height;
    if (!isNum(sill) || sill < 0 || sill > head - MIN_GLAZING_HEIGHT_M) {
      issues.push(
        `${win.id} 窗台高度 ${sill} m 不合理（須為 0 至 ${(head - MIN_GLAZING_HEIGHT_M).toFixed(2)} m），已沿用 ${win.sillHeight} m。`
      );
      return win;
    }
    return { ...win, sillHeight: sill, height: head - sill };
  });
}

function buildBeamBox(
  beam: FramingPlanSpec['pendingSurveyParams']['dropBeams']['beams'][number],
  wall: WallSegment,
  envelope: FramingPlanSpec['envelope']
): DropBeamBox | null {
  const face = getPlasterFace(wall.id);
  if (!face) return null;
  const [nx, nz] = face.normal;
  const inner = wall.thickness * 0.5;
  const outer = inner + beam.widthM;
  const xs = [wall.start[0], wall.end[0]].flatMap((x) => [x + nx * inner, x + nx * outer]);
  const zs = [wall.start[1], wall.end[1]].flatMap((z) => [z + nz * inner, z + nz * outer]);
  return {
    id: beam.id,
    labelZh: beam.labelZh,
    wallId: wall.id,
    minX: Math.max(envelope.minX, Math.min(...xs)),
    maxX: Math.min(envelope.maxX, Math.max(...xs)),
    minZ: Math.max(envelope.hallMinZ, Math.min(...zs)),
    maxZ: Math.min(envelope.hallMaxZ, Math.max(...zs)),
  };
}

export function resolveSurvey(raw: FramingPlanSpec): {
  plan: FramingPlanSpec;
  survey: SurveyGeometry;
} {
  const { dropBeams, plasterToleranceMm, mcbAndGasCoordinates } = raw.pendingSurveyParams;
  const { envelope } = raw;
  const issues: string[] = [];

  const windows = resolveWindows(raw, issues);

  let beamDropM = dropBeams.assumedDropM;
  const depthValid = isNum(beamDropM) && beamDropM >= 0 && beamDropM <= MAX_BEAM_DROP_M;
  if (!depthValid) {
    issues.push(
      `橫樑深度 ${beamDropM} m 不合理（須為 0 至 ${MAX_BEAM_DROP_M} m，單位為米），模型未有顯示橫樑。`
    );
    beamDropM = 0;
  }
  const beams: DropBeamBox[] = [];
  for (const beam of dropBeams.beams) {
    const wall = raw.walls.find((w) => w.id === beam.wallId);
    const box = wall && isNum(beam.widthM) && beam.widthM > 0 ? buildBeamBox(beam, wall, envelope) : null;
    if (box) beams.push(box);
    else issues.push(`橫樑「${beam.labelZh}」的牆身編號或闊度無效，模型未有顯示。`);
  }

  let plasterMm = plasterToleranceMm.estimatedMm;
  if (!isNum(plasterMm) || plasterMm < 0 || plasterMm > MAX_PLASTER_MM) {
    issues.push(`批盪厚度 ${plasterMm} mm 不合理（須為 0 至 ${MAX_PLASTER_MM} mm），模型未有套用。`);
    plasterMm = 0;
  }
  const plasterM = plasterToleranceMm.verified ? plasterMm / 1000 : 0;

  const { assumedMcbX, assumedMcbY, assumedMcbZ } = mcbAndGasCoordinates;
  const mcbFits =
    isNum(assumedMcbX) && assumedMcbX >= envelope.maxX - 0.3 && assumedMcbX <= envelope.maxX &&
    isNum(assumedMcbY) && assumedMcbY >= 0 && assumedMcbY <= raw.netCeilingHeightM &&
    isNum(assumedMcbZ) && assumedMcbZ >= 0.775 && assumedMcbZ <= envelope.hallMaxZ;
  if (!mcbFits) {
    issues.push('電箱座標不在大門側牆範圍內，模型未有顯示電箱；請覆核 X／Y／Z（單位為米）。');
  }

  // Beam positions are only indicative until verified, so assume the worst case for the loft.
  const room = raw.helperRoom.bounds;
  const overLoft =
    !dropBeams.verified ||
    beams.some(
      (b) => b.minX < room.maxX && b.maxX > room.minX && b.minZ < room.maxZ && b.maxZ > room.minZ
    );
  const loftDrop = overLoft ? beamDropM : 0;
  const { lowerPantryHeightM, deckThicknessM } = raw.helperRoom.optionB;
  const headroomM = raw.netCeilingHeightM - lowerPantryHeightM - deckThicknessM - loftDrop;
  const basis = dropBeams.verified ? '實測' : '估算';

  let status: LoftStatus;
  let messageZh: string;
  if (loftDrop > LOFT_MAX_BEAM_DROP_M) {
    status = 'infeasible';
    messageZh = `方案 B 不可行：${basis}橫樑深 ${toMm(loftDrop)} mm，超過 ${toMm(LOFT_MAX_BEAM_DROP_M)} mm 上限，上層淨高只剩 ${toMm(headroomM)} mm。建議採用方案 A。`;
  } else if (headroomM < LOFT_MIN_HEADROOM_M) {
    status = 'reduced';
    messageZh = `方案 B 淨高不足：${basis}橫樑深 ${toMm(loftDrop)} mm，樑下上層淨高 ${toMm(headroomM)} mm，低於設計所需的 ${toMm(LOFT_MIN_HEADROOM_M)} mm。`;
  } else if (!dropBeams.verified || !depthValid) {
    status = 'unverified';
    messageZh = `方案 B 上層淨高估算為 ${toMm(headroomM)} mm，橫樑深度未核實，訂造前必須實測。`;
  } else {
    status = 'ok';
    messageZh = `方案 B 上層淨高 ${toMm(headroomM)} mm，符合設計要求。`;
  }

  return {
    plan: { ...raw, windows },
    survey: {
      beamDropM,
      beams,
      plasterM,
      mcb: { x: assumedMcbX, y: assumedMcbY, z: assumedMcbZ, visible: mcbFits },
      loft: { status, headroomM, messageZh },
      issuesZh: issues,
    },
  };
}
