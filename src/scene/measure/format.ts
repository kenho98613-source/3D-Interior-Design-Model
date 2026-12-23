import type { MeasurementItem, Vec3Tuple } from '../../types/model';

// `|| 0` turns -0 into 0, which would print as "-0"
export const formatMm = (mm: number) => (Math.round(mm) || 0).toLocaleString('en-US');

/** Convert millimeters to Hong Kong imperial feet & inches (e.g. `5呎 5.4吋`) */
export function formatHkFeetInches(mm: number): string {
  const tenths = Math.round((Math.max(0, mm) / 25.4) * 10);
  const feet = Math.floor(tenths / 120);
  const inches = `${((tenths - feet * 120) / 10).toFixed(1)}吋`;
  return feet > 0 ? `${feet}呎 ${inches}` : inches;
}

/** The number a measurement answers with: on plan heights do not count. */
export const answerMm = (m: Pick<MeasurementItem, 'planar' | 'horizontalMm' | 'distanceMm'>) =>
  m.planar ? m.horizontalMm : m.distanceMm;

/** What AutoCAD's DI prints. X is east, Y is north and Z is up, as on a drawing. */
export function deltasOf(start: Vec3Tuple, end: Vec3Tuple) {
  const x = Math.round((end[0] - start[0]) * 1000);
  const y = Math.round((start[2] - end[2]) * 1000);
  const z = Math.round((end[1] - start[1]) * 1000);
  const degrees = (Math.atan2(start[2] - end[2], end[0] - start[0]) * 180) / Math.PI;
  return { x, y, z, angle: Number(((degrees + 360) % 360).toFixed(1)) % 360 };
}

export function deltaText(start: Vec3Tuple, end: Vec3Tuple, planar: boolean): string {
  const d = deltasOf(start, end);
  const parts = [`ΔX ${formatMm(d.x)}`, `ΔY ${formatMm(d.y)}`];
  if (!planar) parts.push(`ΔZ ${formatMm(d.z)}`);
  if (d.x !== 0 || d.y !== 0) parts.push(`∠ ${d.angle}°`);
  return parts.join('　');
}
