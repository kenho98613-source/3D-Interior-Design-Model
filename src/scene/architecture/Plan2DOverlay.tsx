import React, { useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import { FRAMING_PLAN, useModelStore } from '../../store/useModelStore';

function buildArcPoints(
  hx: number,
  hz: number,
  radius: number,
  startRad: number,
  endRad: number,
  y = 0.022,
  steps = 20
): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = startRad + (endRad - startRad) * (i / steps);
    pts.push([hx + Math.cos(t) * radius, y, hz + Math.sin(t) * radius]);
  }
  return pts;
}

const DimensionLine: React.FC<{
  start: [number, number];
  end: [number, number];
  label: string;
  y?: number;
}> = ({ start, end, label, y = 0.05 }) => {
  const dx = end[0] - start[0];
  const dz = end[1] - start[1];
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len;
  const nz = dx / len;
  const tick = 0.09;
  const mx = (start[0] + end[0]) * 0.5;
  const mz = (start[1] + end[1]) * 0.5;

  return (
    <group>
      <Line
        points={[
          [start[0], y, start[1]],
          [end[0], y, end[1]],
        ]}
        color="#7A6A58"
        lineWidth={1.3}
      />
      <Line
        points={[
          [start[0] - nx * tick, y, start[1] - nz * tick],
          [start[0] + nx * tick, y, start[1] + nz * tick],
        ]}
        color="#7A6A58"
        lineWidth={1.3}
      />
      <Line
        points={[
          [end[0] - nx * tick, y, end[1] - nz * tick],
          [end[0] + nx * tick, y, end[1] + nz * tick],
        ]}
        color="#7A6A58"
        lineWidth={1.3}
      />
      <Html position={[mx, y + 0.02, mz]} center zIndexRange={[8, 0]}>
        <div className="pointer-events-none select-none whitespace-nowrap rounded bg-[#F7F2EA]/92 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-tight text-[#594A3B] shadow-sm ring-1 ring-[#D9CBB9]">
          {label}
        </div>
      </Html>
    </group>
  );
};

export const Plan2DOverlay: React.FC = () => {
  const cameraMode = useModelStore((s) => s.cameraMode);
  const showLockOverlay = useModelStore((s) => s.showLockOverlay);
  const helperVariant = useModelStore((s) => s.helperVariant);

  const is2D = cameraMode === '2d';
  const showDoorSymbols = is2D || showLockOverlay;

  const { mainArc, mainLeaf, isKitchenSliding, isBathSliding } = useMemo(() => {
    const kitchenDoor = FRAMING_PLAN.doors.find((d) => d.id === 'DOOR_KITCHEN');
    const bathDoor = FRAMING_PLAN.doors.find((d) => d.id === 'DOOR_BATH');

    // DOOR_MAIN: hinged inward-up swing arc at (6.165, 1.486), r = 0.862
    const mArc = buildArcPoints(6.165, 1.486, 0.862, Math.PI / 2, Math.PI, 0.025);
    const mLeaf: [number, number, number][] = [
      [6.165, 0.025, 1.486],
      [6.165 - 0.862, 0.025, 1.486],
    ];

    return {
      mainArc: mArc,
      mainLeaf: mLeaf,
      isKitchenSliding: kitchenDoor?.doorStyle === 'glass-sliding',
      isBathSliding: bathDoor?.doorStyle === 'wood-sliding',
    };
  }, []);

  if (!is2D && !showLockOverlay) return null;

  const slideColor = showLockOverlay ? '#D97706' : '#6B5A49';
  const yPlan = 0.03;

  return (
    <group name="plan-2d-and-lock-overlay">
      {/* 1. Architectural 2D Door Symbols (Hinged Swing Arc for Main Door; Sliding Tracks for Kitchen & Bathroom) */}
      {showDoorSymbols && (
        <group name="door-plan-symbols">
          {/* Main Entrance Door inward-up swing arc */}
          <Line
            points={mainArc}
            color={showLockOverlay ? '#C2410C' : '#6B5A49'}
            lineWidth={1.6}
            dashed
            dashSize={0.08}
            gapSize={0.05}
          />
          <Line
            points={mainLeaf}
            color={showLockOverlay ? '#C2410C' : '#6B5A49'}
            lineWidth={1.8}
          />

          {/* Kitchen Glass Sliding Door CAD Track + Offset Panel + Arrow Symbol */}
          {isKitchenSliding && (
            <group name="plan-symbol-kitchen-sliding">
              {/* Track rail line */}
              <Line
                points={[
                  [4.6, yPlan, 0.805],
                  [6.02, yPlan, 0.805],
                ]}
                color={slideColor}
                lineWidth={1.4}
                dashed
                dashSize={0.08}
                gapSize={0.04}
              />
              {/* Offset sliding glass door leaf indicator */}
              <Line
                points={[
                  [5.28, yPlan + 0.005, 0.785],
                  [5.98, yPlan + 0.005, 0.785],
                  [5.98, yPlan + 0.005, 0.825],
                  [5.28, yPlan + 0.005, 0.825],
                  [5.28, yPlan + 0.005, 0.785],
                ]}
                color={showLockOverlay ? '#B45309' : '#4E7A7D'}
                lineWidth={1.8}
              />
              {/* Directional slide arrow inside opening */}
              <Line
                points={[
                  [4.74, yPlan, 0.855],
                  [5.18, yPlan, 0.855],
                  [5.1, yPlan, 0.83],
                ]}
                color={slideColor}
                lineWidth={1.3}
              />
            </group>
          )}

          {/* Bathroom Wood Sliding Door CAD Track + Offset Panel + Arrow Symbol */}
          {isBathSliding && (
            <group name="plan-symbol-bath-sliding">
              {/* Track rail line along foyer east face */}
              <Line
                points={[
                  [4.545, yPlan, 0.36],
                  [4.545, yPlan, 1.94],
                ]}
                color={slideColor}
                lineWidth={1.4}
                dashed
                dashSize={0.08}
                gapSize={0.04}
              />
              {/* Offset sliding oak wood panel indicator */}
              <Line
                points={[
                  [4.525, yPlan + 0.005, 0.4],
                  [4.565, yPlan + 0.005, 0.4],
                  [4.565, yPlan + 0.005, 1.2],
                  [4.525, yPlan + 0.005, 1.2],
                  [4.525, yPlan + 0.005, 0.4],
                ]}
                color={showLockOverlay ? '#B45309' : '#8C6239'}
                lineWidth={1.8}
              />
              {/* Directional slide arrow along doorway */}
              <Line
                points={[
                  [4.605, yPlan, 1.8],
                  [4.605, yPlan, 1.32],
                  [4.58, yPlan, 1.4],
                ]}
                color={slideColor}
                lineWidth={1.3}
              />
            </group>
          )}
        </group>
      )}

      {/* 2. Subtle Lock Overlay Floor Zones (Main Door Clearance + VBK Bathroom & Kitchen) */}
      {showLockOverlay && (
        <group name="lock-overlay-zones">
          <mesh position={[5.74, 0.015, 1.9]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.84, 0.94]} />
            <meshBasicMaterial color="#EA580C" transparent opacity={0.14} depthWrite={false} />
          </mesh>
          <mesh position={[3.695, 0.015, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.45, 1.98]} />
            <meshBasicMaterial color="#D97706" transparent opacity={0.1} depthWrite={false} />
          </mesh>
          <mesh position={[5.327, 0.015, -0.34]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.65, 2.04]} />
            <meshBasicMaterial color="#D97706" transparent opacity={0.1} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* 3. Crisp 2D Architectural Room Labels & Dimension Ticks (cameraMode === '2d' ONLY) */}
      {is2D && (
        <group name="plan-2d-annotations">
          {FRAMING_PLAN.rooms.map((room) => {
            const cx = (room.bounds.minX + room.bounds.maxX) * 0.5;
            const cz = (room.bounds.minZ + room.bounds.maxZ) * 0.5;
            const subLabel =
              room.id === 'helper'
                ? helperVariant === 'optionA'
                  ? '方案 A 可移動模組'
                  : '方案 B 可移動閣樓'
                : room.nameEn;

            return (
              <Html key={room.id} position={[cx, 2.65, cz]} center zIndexRange={[8, 0]}>
                <div className="pointer-events-none select-none rounded-lg border border-[#D8CBB8]/90 bg-[#FCF9F4]/88 px-2.5 py-1 text-center shadow-sm backdrop-blur-[2px]">
                  <div className="whitespace-nowrap text-[11px] font-semibold tracking-wide text-[#3D3127]">
                    {room.locked ? '🔒 ' : ''}
                    {room.nameZh}
                  </div>
                  <div className="whitespace-nowrap text-[9px] font-medium text-[#7B6B5B]">
                    {subLabel} · {room.areaSqft} ft²
                  </div>
                </div>
              </Html>
            );
          })}

          {/* Architectural Dimension Ticks */}
          <DimensionLine start={[0, 5.08]} end={[6.165, 5.08]} label="6,165 mm" />
          <DimensionLine start={[-0.98, 0]} end={[-0.98, 4.525]} label="4,525 mm" />
          <DimensionLine start={[0, -0.52]} end={[2.875, -0.52]} label="2,875 mm" />
          <DimensionLine start={[4.49, -1.78]} end={[6.165, -1.78]} label="1,675 mm (VBK 梗廚)" />
          <DimensionLine start={[6.75, 2.348]} end={[6.75, 4.525]} label="2,177 mm 實牆" />
        </group>
      )}
    </group>
  );
};
