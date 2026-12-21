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
      {/* Main dimension line */}
      <Line
        points={[
          [start[0], y, start[1]],
          [end[0], y, end[1]],
        ]}
        color="#7A6A58"
        lineWidth={1.3}
      />
      {/* End ticks */}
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
  const showSwingArcs = is2D || showLockOverlay;

  const swingArcs = useMemo(() => {
    // 1. DOOR_MAIN: hinge at (6.165, 1.486), r = 0.862, closed along +Z (PI/2) -> open along -X (PI)
    const mainArc = buildArcPoints(6.165, 1.486, 0.862, Math.PI / 2, Math.PI, 0.025);
    const mainLeaf: [number, number, number][] = [
      [6.165, 0.025, 1.486],
      [6.165 - 0.862, 0.025, 1.486],
    ];

    // 2. DOOR_KITCHEN: hinge at (4.62, 0.69), r = 0.68, closed along +X (0) -> open along -Z (-PI/2)
    const kitchenArc = buildArcPoints(4.62, 0.69, 0.68, 0, -Math.PI / 2, 0.025);
    const kitchenLeaf: [number, number, number][] = [
      [4.62, 0.025, 0.69],
      [4.62, 0.025, 0.69 - 0.68],
    ];

    // 3. DOOR_BATH: hinge at (4.43, 1.94), r = 0.78, closed along -Z (-PI/2) -> open along -X (-PI)
    const bathArc = buildArcPoints(4.43, 1.94, 0.78, -Math.PI / 2, -Math.PI, 0.025);
    const bathLeaf: [number, number, number][] = [
      [4.43, 0.025, 1.94],
      [4.43 - 0.78, 0.025, 1.94],
    ];

    return { mainArc, mainLeaf, kitchenArc, kitchenLeaf, bathArc, bathLeaf };
  }, []);

  if (!is2D && !showLockOverlay) return null;

  return (
    <group name="plan-2d-and-lock-overlay">
      {/* 1. Architectural 2D Door Swing Arcs */}
      {showSwingArcs && (
        <group name="door-swing-arcs">
          {/* Main Entrance Door inward-up swing arc */}
          <Line
            points={swingArcs.mainArc}
            color={showLockOverlay ? '#C2410C' : '#6B5A49'}
            lineWidth={1.6}
            dashed
            dashSize={0.08}
            gapSize={0.05}
          />
          <Line
            points={swingArcs.mainLeaf}
            color={showLockOverlay ? '#C2410C' : '#6B5A49'}
            lineWidth={1.8}
          />

          {/* Kitchen Fire-Rated Door swing arc */}
          <Line
            points={swingArcs.kitchenArc}
            color={showLockOverlay ? '#D97706' : '#7A6A58'}
            lineWidth={1.4}
            dashed
            dashSize={0.07}
            gapSize={0.04}
          />
          <Line
            points={swingArcs.kitchenLeaf}
            color={showLockOverlay ? '#D97706' : '#7A6A58'}
            lineWidth={1.4}
          />

          {/* Bathroom Door swing arc */}
          <Line
            points={swingArcs.bathArc}
            color={showLockOverlay ? '#D97706' : '#7A6A58'}
            lineWidth={1.4}
            dashed
            dashSize={0.07}
            gapSize={0.04}
          />
          <Line
            points={swingArcs.bathLeaf}
            color={showLockOverlay ? '#D97706' : '#7A6A58'}
            lineWidth={1.4}
          />
        </group>
      )}

      {/* 2. Subtle Lock Overlay Floor Zones (Main Door Clearance + VBK Bathroom & Kitchen) */}
      {showLockOverlay && (
        <group name="lock-overlay-zones">
          {/* Main Door Clearance No-Placement Zone */}
          <mesh position={[5.74, 0.015, 1.9]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.84, 0.94]} />
            <meshBasicMaterial color="#EA580C" transparent opacity={0.14} depthWrite={false} />
          </mesh>
          {/* VBK Bathroom Locked Zone */}
          <mesh position={[3.695, 0.015, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.45, 1.98]} />
            <meshBasicMaterial color="#D97706" transparent opacity={0.1} depthWrite={false} />
          </mesh>
          {/* VBK Kitchen Locked Zone */}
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
                  ? '方案 A 落地牆櫃房'
                  : '方案 B 閣樓牆櫃'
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
