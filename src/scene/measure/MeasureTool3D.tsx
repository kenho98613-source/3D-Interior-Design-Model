import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useModelStore } from '../../store/useModelStore';
import type { MeasurementItem, Vec3Tuple } from '../../types/model';
import { answerMm, deltaText, formatHkFeetInches, formatMm } from './format';
import { pickPoint, type Pick, type SnapKind } from './snapping';

const TAP_MAX_PX = 6;
const TOUCH_TAP_MAX_PX = 12;
const MOUSE_TOLERANCE_PX = 14;
const TOUCH_TOLERANCE_PX = 26;
/** Shorter than this is a double tap on the same spot, not a measurement */
const MIN_LENGTH_M = 0.001;
const COMMAND_TIMEOUT_MS = 1200;

const SNAP_LABEL: Record<SnapKind, string> = {
  endpoint: '端點',
  intersection: '交點',
  midpoint: '中點',
  quadrant: '象限點',
  perpendicular: '垂直點',
  nearest: '最近點',
};

/** The marker shapes that AutoCAD uses for the same snaps */
const SNAP_PATH: Record<SnapKind, string> = {
  endpoint: 'M4 4H20V20H4Z',
  intersection: 'M4 4L20 20M20 4L4 20',
  midpoint: 'M12 4L21 19H3Z',
  quadrant: 'M12 3L21 12L12 21L3 12Z',
  perpendicular: 'M4 3V20H21M4 12H12V20',
  nearest: 'M4 4H20L4 20H20Z',
};

const SNAP_COLOR = '#0B7A3B';
const LINE_COLOR = '#B8481F';

const noRaycast = () => null;

/** Line that stays visible through walls and furniture */
const OverlayLine: React.FC<{ points: Vec3Tuple[]; dashed?: boolean; width?: number }> = ({
  points,
  dashed = false,
  width = 2.5,
}) => (
  <Line
    points={points}
    color={LINE_COLOR}
    lineWidth={width}
    dashed={dashed}
    dashSize={0.06}
    gapSize={0.04}
    depthTest={false}
    transparent
    renderOrder={999}
    raycast={noRaycast}
  />
);

/** Fixed-size cross on the exact measured point */
const PointMarker: React.FC<{ position: Vec3Tuple }> = ({ position }) => (
  <Html position={position} center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
    <svg width="18" height="18" viewBox="0 0 18 18" className="block" aria-hidden="true">
      <path d="M9 1V17M1 9H17" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M9 1V17M1 9H17" stroke={LINE_COLOR} strokeWidth="1.8" />
      <circle cx="9" cy="9" r="3" fill="#FFFFFF" stroke={LINE_COLOR} strokeWidth="1.6" />
    </svg>
  </Html>
);

const SnapMarker: React.FC<{ pick: Pick }> = ({ pick }) =>
  pick.snap === null ? (
    <PointMarker position={pick.point} />
  ) : (
    <Html position={pick.point} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
      <div className="relative" data-snap={pick.snap}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="block" aria-hidden="true">
          <path d={SNAP_PATH[pick.snap]} stroke="#FFFFFF" strokeWidth="5" strokeLinejoin="round" />
          <path d={SNAP_PATH[pick.snap]} stroke={SNAP_COLOR} strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
        <span
          className="absolute bottom-6 left-5 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold text-white"
          style={{ backgroundColor: SNAP_COLOR }}
        >
          {SNAP_LABEL[pick.snap]}
        </span>
      </div>
    </Html>
  );

/**
 * The dimension line between two points. On plan the length is horizontal, so it is
 * drawn level, with a dashed upright to a second point at another height.
 */
const DimensionLine: React.FC<{ start: Vec3Tuple; end: Vec3Tuple; planar: boolean }> = ({
  start,
  end,
  planar,
}) => {
  const differentHeight = Math.abs(end[1] - start[1]) > 0.005;
  const elbow: Vec3Tuple = [end[0], start[1], end[2]];
  if (!differentHeight) return <OverlayLine points={[start, end]} />;
  if (planar) {
    return (
      <>
        <OverlayLine points={[start, elbow]} />
        <OverlayLine points={[elbow, end]} dashed width={1.4} />
      </>
    );
  }
  return (
    <>
      <OverlayLine points={[start, end]} />
      <OverlayLine points={[start, elbow]} dashed width={1.4} />
      <OverlayLine points={[elbow, end]} dashed width={1.4} />
    </>
  );
};

const middleOf = (start: Vec3Tuple, end: Vec3Tuple, planar: boolean): Vec3Tuple => [
  (start[0] + end[0]) / 2,
  planar ? start[1] : (start[1] + end[1]) / 2,
  (start[2] + end[2]) / 2,
];

const CommittedMeasurement: React.FC<{ item: MeasurementItem; no: number }> = ({ item, no }) => {
  const { start, end, planar } = item;
  return (
    <group name={`measurement-${item.id}`}>
      <DimensionLine start={start} end={end} planar={planar} />
      <PointMarker position={start} />
      <PointMarker position={end} />
      <Html
        position={middleOf(start, end, planar)}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="flex items-center gap-1 whitespace-nowrap rounded-full border border-[#D4A476] bg-[#FAF7F2] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#5C3418] shadow-sm">
          <span className="text-[#9E5220]">#{no}</span>
          <span>{formatMm(answerMm(item))} mm</span>
        </div>
      </Html>
    </group>
  );
};

/** Live answer next to the pointer while the second point is being chosen */
const LiveReadout: React.FC<{ start: Vec3Tuple; end: Vec3Tuple; planar: boolean }> = ({
  start,
  end,
  planar,
}) => {
  const dy = planar ? 0 : end[1] - start[1];
  const mm = Math.hypot(end[0] - start[0], dy, end[2] - start[2]) * 1000;
  return (
    <Html position={end} zIndexRange={[13, 0]} style={{ pointerEvents: 'none' }}>
      <div
        data-measure-live
        className="ml-4 mt-4 w-max rounded-lg border border-[#D98A4E] bg-[#FFF8EE] px-2.5 py-1.5 font-mono text-[#5C3418] shadow-md"
      >
        <div className="text-[13px] font-bold">
          {formatMm(mm)} mm
          <span className="ml-1.5 text-[11px] font-medium">{formatHkFeetInches(mm)}</span>
        </div>
        <div className="text-[10.5px]">{deltaText(start, end, planar)}</div>
      </div>
    </Html>
  );
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable);

/**
 * Two-point measuring that works like AutoCAD's DI command, in 2D, 3D and first person:
 * - snaps to corners, midpoints, intersections, perpendiculars and edges (F3 turns it off)
 * - F8 or holding Shift keeps the line straight along one axis
 * - typing DI starts it, Esc drops the first point, a second Esc ends it
 * Taps are told apart from orbit drags and pinches, and saved lines stay after leaving the mode.
 */
export const MeasureTool3D: React.FC = () => {
  const { camera, gl, scene } = useThree();
  const measureMode = useModelStore((s) => s.measureMode);
  const planar = useModelStore((s) => !s.measureVerticalEnabled);
  const osnap = useModelStore((s) => s.measureSnapEnabled);
  const ortho = useModelStore((s) => s.measureOrthoEnabled);
  const measurements = useModelStore((s) => s.measurements);
  const start = useModelStore((s) => s.pendingMeasureStart);

  const [hover, setHover] = useState<Pick | null>(null);
  /** Runs the last pointer position again after a setting or Shift changed */
  const refreshRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!measureMode) return;
    const dom = gl.domElement;
    const previousCursor = dom.style.cursor;
    dom.style.cursor = 'crosshair';

    const pressed = new Set<number>();
    let tap: { id: number; x: number; y: number } | null = null;
    let last: { x: number; y: number; shift: boolean } | null = null;
    let frame = 0;

    const pick = (x: number, y: number, shift: boolean, touch: boolean) => {
      const s = useModelStore.getState();
      return pickPoint({
        clientX: x,
        clientY: y,
        camera,
        dom,
        scene,
        start: s.pendingMeasureStart,
        planar: !s.measureVerticalEnabled,
        osnap: s.measureSnapEnabled,
        ortho: s.measureOrthoEnabled !== shift,
        tolerancePx: touch ? TOUCH_TOLERANCE_PX : MOUSE_TOLERANCE_PX,
      });
    };

    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (last) setHover(pick(last.x, last.y, last.shift, false));
      });
    };
    refreshRef.current = refresh;

    const onPointerDown = (ev: PointerEvent) => {
      pressed.add(ev.pointerId);
      const isTap = pressed.size === 1 && (ev.pointerType !== 'mouse' || ev.button === 0);
      tap = isTap ? { id: ev.pointerId, x: ev.clientX, y: ev.clientY } : null;
    };

    const onPointerMove = (ev: PointerEvent) => {
      // No preview while orbiting; a finger has no hover
      if (pressed.size > 0 || ev.pointerType === 'touch') return;
      last = { x: ev.clientX, y: ev.clientY, shift: ev.shiftKey };
      refresh();
    };

    const onPointerUp = (ev: PointerEvent) => {
      pressed.delete(ev.pointerId);
      const started = tap;
      if (pressed.size === 0) tap = null;
      if (!started || started.id !== ev.pointerId || pressed.size > 0) return;
      const touch = ev.pointerType === 'touch';
      const moved = Math.hypot(ev.clientX - started.x, ev.clientY - started.y);
      if (moved > (touch ? TOUCH_TAP_MAX_PX : TAP_MAX_PX)) return;

      const result = pick(ev.clientX, ev.clientY, ev.shiftKey, touch);
      if (!result) return;
      const state = useModelStore.getState();
      const first = state.pendingMeasureStart;
      if (!first) {
        state.setPendingMeasureStart(result.point);
        setHover(result);
        return;
      }
      const onPlan = !state.measureVerticalEnabled;
      const [x, y, z] = result.point.map((v, i) => v - first[i]);
      if (Math.hypot(x, onPlan ? 0 : y, z) < MIN_LENGTH_M) return;
      state.addMeasurement(first, result.point, onPlan);
      setHover(touch ? null : result);
    };

    const onPointerCancel = (ev: PointerEvent) => {
      pressed.delete(ev.pointerId);
      tap = null;
    };

    const onPointerLeave = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return; // lifting a finger; keep showing what it snapped to
      cancelAnimationFrame(frame);
      last = null;
      setHover(null);
    };

    const onShift = (ev: KeyboardEvent) => {
      if (ev.key !== 'Shift' || !last) return;
      last.shift = ev.type === 'keydown';
      refresh();
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerCancel);
    dom.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('keydown', onShift);
    window.addEventListener('keyup', onShift);
    return () => {
      cancelAnimationFrame(frame);
      refreshRef.current = () => {};
      setHover(null);
      dom.style.cursor = previousCursor;
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerCancel);
      dom.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onShift);
      window.removeEventListener('keyup', onShift);
    };
  }, [measureMode, camera, gl, scene]);

  useEffect(() => refreshRef.current(), [planar, osnap, ortho]);

  useEffect(() => {
    let dTypedAt = -Infinity;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (isTyping(ev.target) || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const state = useModelStore.getState();
      const key = ev.key.toLowerCase();

      if (!state.measureMode) {
        // D walks sideways in first person, so the command is only typed in 2D and 3D
        if (state.cameraMode === 'fp') return;
        if (key === 'i' && ev.timeStamp - dTypedAt < COMMAND_TIMEOUT_MS) state.setMeasureMode(true);
        dTypedAt = key === 'd' ? ev.timeStamp : -Infinity;
        return;
      }
      if (key === 'escape') {
        if (state.pendingMeasureStart) state.setPendingMeasureStart(null);
        else state.setMeasureMode(false);
      } else if (key === 'f3') {
        state.setMeasureSnapEnabled(!state.measureSnapEnabled);
      } else if (key === 'f8') {
        state.setMeasureOrthoEnabled(!state.measureOrthoEnabled);
      } else {
        return;
      }
      ev.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showLive = useMemo(
    () =>
      measureMode &&
      start !== null &&
      hover !== null &&
      hover.point.some((v, i) => Math.abs(v - start[i]) > MIN_LENGTH_M),
    [measureMode, start, hover]
  );

  if (!measureMode && measurements.length === 0) return null;

  return (
    <group name="measure-tool-3d">
      {measurements.map((m, i) => (
        <CommittedMeasurement key={m.id} item={m} no={i + 1} />
      ))}
      {measureMode && start && <PointMarker position={start} />}
      {measureMode && hover && <SnapMarker pick={hover} />}
      {showLive && start && hover && (
        <>
          <DimensionLine start={start} end={hover.point} planar={planar} />
          <LiveReadout start={start} end={hover.point} planar={planar} />
        </>
      )}
    </group>
  );
};
