import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useModelStore } from '../../store/useModelStore';
import type { MeasurementItem, Vec3Tuple } from '../../types/model';

const MEASURE_FLOOR_Y = 0.015;
const MEASURE_FLOOR_PLANE = new THREE.Plane(
  new THREE.Vector3(0, 1, 0),
  -MEASURE_FLOOR_Y
);
const TAP_MAX_PX = 6;
const SNAP_STEP_M = 0.005; // 5 mm architectural precision

const FLAT_PICK_BOUNDS = {
  minX: -1.1,
  maxX: 6.8,
  minZ: -1.8,
  maxZ: 5.2,
};

function snap5mm(v: number): number {
  return Math.round(v / SNAP_STEP_M) * SNAP_STEP_M;
}

/**
 * Formats millimeters into Hong Kong imperial feet & inches, e.g. `7'1.7"` or `9.8"`.
 */
export function formatHkFeetInches(mm: number): string {
  const totalInches = Math.max(0, mm) / 25.4;
  let feet = Math.floor(totalInches / 12);
  let inches = totalInches - feet * 12;
  if (Number(inches.toFixed(1)) >= 12) {
    feet += 1;
    inches = 0;
  }
  const inStr = inches.toFixed(1);
  return feet > 0 ? `${feet}'${inStr}"` : `${inStr}"`;
}

export function formatMeasureDistance(mm: number): string {
  const rounded = Math.round(mm);
  return `${rounded.toLocaleString('en-US')} mm · ${formatHkFeetInches(rounded)}`;
}

function isInsideIgnoredSubtree(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (
      cur.name === 'measure-tool-3d' ||
      cur.name === 'furniture-selection-gizmo'
    ) {
      return true;
    }
    if (!cur.visible) return true;
    cur = cur.parent;
  }
  return false;
}

function computePerpTick(
  a: Vec3Tuple,
  b: Vec3Tuple,
  halfLen = 0.055
): [Vec3Tuple, Vec3Tuple] {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const horiz = Math.hypot(dx, dz);
  let px = 1;
  let pz = 0;
  if (horiz > 1e-4) {
    px = -dz / horiz;
    pz = dx / horiz;
  }
  return [
    [a[0] - px * halfLen, a[1], a[2] - pz * halfLen],
    [a[0] + px * halfLen, a[1], a[2] + pz * halfLen],
  ];
}

const MeasurePin: React.FC<{
  position: Vec3Tuple;
  color?: string;
  radius?: number;
}> = ({ position, color = '#B86B35', radius = 0.026 }) => (
  <group position={position}>
    <mesh raycast={() => null}>
      <sphereGeometry args={[radius, 14, 12]} />
      <meshBasicMaterial color={color} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} raycast={() => null}>
      <ringGeometry args={[radius * 1.15, radius * 1.75, 24]} />
      <meshBasicMaterial
        color="#FAF7F2"
        transparent
        opacity={0.92}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  </group>
);

const PulsingStartPin: React.FC<{ position: Vec3Tuple }> = ({ position }) => {
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const t = (clock.getElapsedTime() * 1.9) % 1;
    const s = 1 + t * 1.35;
    pulseRef.current.scale.set(s, s, 1);
    const mat = pulseRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - t) * 0.72;
  });

  return (
    <group position={position}>
      <MeasurePin position={[0, 0, 0]} color="#B86B35" radius={0.03} />
      <mesh
        ref={pulseRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, 0]}
        raycast={() => null}
      >
        <ringGeometry args={[0.042, 0.062, 28]} />
        <meshBasicMaterial
          color="#D98A4E"
          transparent
          opacity={0.7}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

const CommittedMeasurement: React.FC<{ item: MeasurementItem }> = ({ item }) => {
  const { start, end, distanceMm, verticalMm } = item;

  const midpoint = useMemo<Vec3Tuple>(
    () => [
      (start[0] + end[0]) * 0.5,
      (start[1] + end[1]) * 0.5 + 0.055,
      (start[2] + end[2]) * 0.5,
    ],
    [start, end]
  );

  const startTick = useMemo(() => computePerpTick(start, end, 0.055), [start, end]);
  const endTick = useMemo(() => computePerpTick(end, start, 0.055), [start, end]);
  const showVerticalLegs = verticalMm > 15;
  const cornerPt = useMemo<Vec3Tuple>(
    () => [end[0], start[1], end[2]],
    [start, end]
  );

  return (
    <group name={`measurement-${item.id}`}>
      {/* Primary architectural dimension line */}
      <Line
        points={[start, end]}
        color="#B86B35"
        lineWidth={2.5}
        raycast={() => null}
      />

      {/* Perpendicular CAD end ticks */}
      <Line points={startTick} color="#B86B35" lineWidth={1.8} raycast={() => null} />
      <Line points={endTick} color="#B86B35" lineWidth={1.8} raycast={() => null} />

      {/* Optional 3D vertical/horizontal projection guide legs when measuring height */}
      {showVerticalLegs && (
        <>
          <Line
            points={[start, cornerPt]}
            color="#C99668"
            lineWidth={1.3}
            dashed
            dashSize={0.05}
            gapSize={0.04}
            raycast={() => null}
          />
          <Line
            points={[cornerPt, end]}
            color="#C99668"
            lineWidth={1.3}
            dashed
            dashSize={0.05}
            gapSize={0.04}
            raycast={() => null}
          />
        </>
      )}

      {/* Start & End Pins */}
      <MeasurePin position={start} />
      <MeasurePin position={end} />

      {/* Non-blocking Midpoint Dimension Pill */}
      <Html
        position={midpoint}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="flex items-center gap-1 whitespace-nowrap rounded-full border border-[#D4A476]/85 bg-[#FAF7F2]/94 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#5C3418] shadow-sm backdrop-blur-md">
          <span>{formatMeasureDistance(distanceMm)}</span>
          {showVerticalLegs && (
            <span className="rounded bg-[#F2E3D2] px-1 py-0.2 text-[10px] font-medium text-[#8C4D1E]">
              ΔH {Math.round(verticalMm)}mm
            </span>
          )}
        </div>
      </Html>
    </group>
  );
};

/**
 * Interactive 3D & 2D Two-Point Measurement / Ruler Tool (`度尺功能`)
 * - Distinguishes clean taps (<= 6px, single pointer) from orbit drags & 2-finger pinch-zoom
 * - Supports horizontal floor/plan measuring and 3D spatial measuring (including height ΔH)
 * - Keeps saved dimension lines visible even after exiting Measure Mode
 */
export const MeasureTool3D: React.FC = () => {
  const { camera, gl, scene } = useThree();

  const measureMode = useModelStore((s) => s.measureMode);
  const measureVerticalEnabled = useModelStore((s) => s.measureVerticalEnabled);
  const measurements = useModelStore((s) => s.measurements);
  const pendingMeasureStart = useModelStore((s) => s.pendingMeasureStart);

  const [hoverPoint, setHoverPoint] = useState<Vec3Tuple | null>(null);

  const raycasterRef = useRef(new THREE.Raycaster());
  const ndcRef = useRef(new THREE.Vector2());
  const floorHitRef = useRef(new THREE.Vector3());

  // Clear hover reticle whenever measureMode turns off
  useEffect(() => {
    if (!measureMode) {
      setHoverPoint(null);
    }
  }, [measureMode]);

  const pickPointFromClient = useCallback(
    (clientX: number, clientY: number, allow3DVertical: boolean): Vec3Tuple | null => {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      ndcRef.current.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycasterRef.current.setFromCamera(ndcRef.current, camera);

      if (allow3DVertical) {
        const hits = raycasterRef.current.intersectObjects(scene.children, true);
        for (const hit of hits) {
          const obj = hit.object;
          if (!(obj instanceof THREE.Mesh)) continue;
          if (isInsideIgnoredSubtree(obj)) continue;
          // Skip invisible hit volumes / shadow catchers
          const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          if (mat && 'opacity' in mat && mat.transparent && (mat as THREE.Material).opacity < 0.05) {
            continue;
          }
          const p = hit.point;
          if (
            p.x >= FLAT_PICK_BOUNDS.minX &&
            p.x <= FLAT_PICK_BOUNDS.maxX &&
            p.z >= FLAT_PICK_BOUNDS.minZ &&
            p.z <= FLAT_PICK_BOUNDS.maxZ &&
            p.y >= -0.05 &&
            p.y <= 3.0
          ) {
            return [
              snap5mm(p.x),
              Math.max(MEASURE_FLOOR_Y, snap5mm(p.y)),
              snap5mm(p.z),
            ];
          }
        }
      }

      // Horizontal floor plane intersection (primary for plan/floor mode, fallback for 3D)
      const hitFloor = raycasterRef.current.ray.intersectPlane(
        MEASURE_FLOOR_PLANE,
        floorHitRef.current
      );
      if (!hitFloor) return null;
      if (
        hitFloor.x < FLAT_PICK_BOUNDS.minX ||
        hitFloor.x > FLAT_PICK_BOUNDS.maxX ||
        hitFloor.z < FLAT_PICK_BOUNDS.minZ ||
        hitFloor.z > FLAT_PICK_BOUNDS.maxZ
      ) {
        return null;
      }

      return [snap5mm(hitFloor.x), MEASURE_FLOOR_Y, snap5mm(hitFloor.z)];
    },
    [camera, gl, scene]
  );

  // Attach non-blocking canvas pointer listeners while measureMode is active
  useEffect(() => {
    if (!measureMode) return;

    const dom = gl.domElement;
    const prevCursor = dom.style.cursor;
    dom.style.cursor = 'crosshair';

    const activePointers = new Set<number>();
    let downPointerId: number | null = null;
    let downX = 0;
    let downY = 0;
    let wasMultiTouch = false;

    const onPointerDown = (ev: PointerEvent) => {
      activePointers.add(ev.pointerId);
      if (activePointers.size > 1) {
        wasMultiTouch = true;
        downPointerId = null;
        return;
      }
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      wasMultiTouch = false;
      downPointerId = ev.pointerId;
      downX = ev.clientX;
      downY = ev.clientY;
    };

    const onPointerMove = (ev: PointerEvent) => {
      // Live preview reticle & dashed line when hovering with mouse/pen (avoid moving during orbit drag)
      if (activePointers.size > 0) return;
      const state = useModelStore.getState();
      if (!state.measureMode) return;
      const pt = pickPointFromClient(
        ev.clientX,
        ev.clientY,
        state.measureVerticalEnabled
      );
      setHoverPoint(pt);
    };

    const onPointerUp = (ev: PointerEvent) => {
      activePointers.delete(ev.pointerId);

      const isTrackedTap =
        !wasMultiTouch &&
        activePointers.size === 0 &&
        downPointerId === ev.pointerId &&
        (ev.pointerType !== 'mouse' || ev.button === 0) &&
        Math.hypot(ev.clientX - downX, ev.clientY - downY) <= TAP_MAX_PX;

      if (activePointers.size === 0) {
        downPointerId = null;
        wasMultiTouch = false;
      }

      if (!isTrackedTap) return;

      const state = useModelStore.getState();
      if (!state.measureMode) return;

      const pt = pickPointFromClient(
        ev.clientX,
        ev.clientY,
        state.measureVerticalEnabled
      );
      if (!pt) return;

      if (!state.pendingMeasureStart) {
        state.setPendingMeasureStart(pt);
        setHoverPoint(pt);
      } else {
        const start = state.pendingMeasureStart;
        const dist = Math.hypot(
          pt[0] - start[0],
          pt[1] - start[1],
          pt[2] - start[2]
        );
        // Ignore accidental double-tap on the exact same spot (< 10 mm)
        if (dist < 0.01) return;
        state.addMeasurement(start, pt);
        setHoverPoint(null);
      }
    };

    const onPointerCancel = (ev: PointerEvent) => {
      activePointers.delete(ev.pointerId);
      if (activePointers.size === 0) {
        downPointerId = null;
        wasMultiTouch = false;
      }
    };

    const onPointerLeave = () => {
      setHoverPoint(null);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      const state = useModelStore.getState();
      if (!state.measureMode) return;
      if (state.pendingMeasureStart) {
        ev.preventDefault();
        state.setPendingMeasureStart(null);
        setHoverPoint(null);
      } else {
        ev.preventDefault();
        state.setMeasureMode(false);
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerCancel);
    dom.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      dom.style.cursor = prevCursor;
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerCancel);
      dom.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [measureMode, gl, pickPointFromClient]);

  // Compute live preview distance metrics
  const previewMetrics = useMemo(() => {
    if (!measureMode || !pendingMeasureStart || !hoverPoint) return null;
    const dx = hoverPoint[0] - pendingMeasureStart[0];
    const dy = hoverPoint[1] - pendingMeasureStart[1];
    const dz = hoverPoint[2] - pendingMeasureStart[2];
    const distM = Math.hypot(dx, dy, dz);
    if (distM < 0.01) return null;
    const distanceMm = Math.round(distM * 1000);
    const verticalMm = Math.round(Math.abs(dy) * 1000);
    const mid: Vec3Tuple = [
      (pendingMeasureStart[0] + hoverPoint[0]) * 0.5,
      (pendingMeasureStart[1] + hoverPoint[1]) * 0.5 + 0.06,
      (pendingMeasureStart[2] + hoverPoint[2]) * 0.5,
    ];
    return { distanceMm, verticalMm, mid };
  }, [measureMode, pendingMeasureStart, hoverPoint]);

  if (!measureMode && measurements.length === 0) {
    return null;
  }

  return (
    <group name="measure-tool-3d">
      {/* Committed Measurement Lines (remain visible even after exiting Measure Mode) */}
      {measurements.map((m) => (
        <CommittedMeasurement key={m.id} item={m} />
      ))}

      {/* Active Pending Start Pin */}
      {measureMode && pendingMeasureStart && (
        <PulsingStartPin position={pendingMeasureStart} />
      )}

      {/* Subtle Hover Aim Reticle before first point or while aiming second point */}
      {measureMode && hoverPoint && (
        <MeasurePin
          position={hoverPoint}
          color={measureVerticalEnabled ? '#C87234' : '#D98A4E'}
          radius={0.02}
        />
      )}

      {/* Live Dashed Preview Line + Live Distance Pill */}
      {measureMode && pendingMeasureStart && hoverPoint && previewMetrics && (
        <group name="measure-live-preview">
          <Line
            points={[pendingMeasureStart, hoverPoint]}
            color="#D98A4E"
            lineWidth={2}
            dashed
            dashSize={0.08}
            gapSize={0.05}
            raycast={() => null}
          />
          <Html
            position={previewMetrics.mid}
            center
            zIndexRange={[11, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <div className="flex items-center gap-1 whitespace-nowrap rounded-full border border-[#D98A4E]/90 bg-[#FFF8EE]/95 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7A3B14] shadow-sm backdrop-blur-md">
              <span>{formatMeasureDistance(previewMetrics.distanceMm)}</span>
              {previewMetrics.verticalMm > 15 && (
                <span className="rounded bg-[#F5E0C7] px-1 text-[10px] font-medium">
                  ΔH {previewMetrics.verticalMm}mm
                </span>
              )}
            </div>
          </Html>
        </group>
      )}
    </group>
  );
};
