import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Lock, Map as MapIcon, Maximize2 } from 'lucide-react';
import {
  cameraPoseRef,
  FRAMING_PLAN,
  inferRoomFromPosition,
  useModelStore,
} from '../store/useModelStore';
import type { RoomId } from '../types/model';

const VIEWBOX_MIN_X = -0.84;
const VIEWBOX_MIN_Z = -1.62;
const VIEWBOX_W = 7.46;
const VIEWBOX_H = 6.56;

const ROOM_SHORT_LABEL: Record<RoomId, string> = {
  living: '客廳',
  master: '主人房',
  single: '單人房',
  helper: '工人房',
  kitchen: '廚',
  bath: '浴',
};

interface RipplePoint {
  id: number;
  x: number;
  z: number;
}

/**
 * Interactive 2D Framing Plan Mini-Map (Style 3 Spatial Glass)
 * - Renders exact Flat 304 locked walls, VBK wet zones, W1-W5 windows (W3 highlight),
 *   Main Door swing arc, dynamic Helper Room Option A/B footprint, and live furniture.
 * - Updates the camera / First-Person FOV cone at 60 FPS via requestAnimationFrame
 *   directly on an SVG <g> ref with ZERO React re-renders.
 * - Click anywhere inside Flat 304 to teleport / glide smoothly to that exact (x, z).
 */
export const MiniMap2D: React.FC = () => {
  const furniture = useModelStore((s) => s.furniture);
  const catalogItems = useModelStore((s) => s.catalogItems);
  const selectedFurnitureId = useModelStore((s) => s.selectedFurnitureId);
  const activeRoom = useModelStore((s) => s.activeRoom);
  const helperVariant = useModelStore((s) => s.helperVariant);
  const showLockOverlay = useModelStore((s) => s.showLockOverlay);
  const catalogOpen = useModelStore((s) => s.catalogOpen);
  const requestTeleport = useModelStore((s) => s.requestTeleport);
  const setCameraMode = useModelStore((s) => s.setCameraMode);

  const [collapsed, setCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [ripple, setRipple] = useState<RipplePoint | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const poseGroupRef = useRef<SVGGElement | null>(null);
  const fovConeRef = useRef<SVGPathElement | null>(null);

  const catalogById = useMemo(() => {
    const map = new Map<string, (typeof catalogItems)[number]>();
    for (const item of catalogItems) {
      map.set(item.id, item);
    }
    return map;
  }, [catalogItems]);

  // Zero-rerender 60 FPS live camera pose & FOV cone updater
  useEffect(() => {
    if (collapsed) return;
    let rafId = 0;

    const tick = () => {
      const group = poseGroupRef.current;
      if (group) {
        const pose = cameraPoseRef.current;
        const clampedX = Math.max(
          VIEWBOX_MIN_X + 0.35,
          Math.min(VIEWBOX_MIN_X + VIEWBOX_W - 0.35, pose.x)
        );
        const clampedZ = Math.max(
          VIEWBOX_MIN_Z + 0.35,
          Math.min(VIEWBOX_MIN_Z + VIEWBOX_H - 0.35, pose.z)
        );

        // Yaw convention (model.ts): 0 -> -Z (SVG up), +PI/2 -> -X (left), -PI/2 -> +X (right)
        // If camera is far outside the flat in 3D orbit, aim cone cleanly toward flat center if yaw isn't pointing inward.
        let deg = (-pose.yaw * 180) / Math.PI;
        if (pose.mode === '3d') {
          const isOutside =
            pose.x < -0.1 ||
            pose.x > FRAMING_PLAN.envelope.maxX + 0.1 ||
            pose.z < FRAMING_PLAN.envelope.minZ - 0.1 ||
            pose.z > FRAMING_PLAN.envelope.maxZ + 0.1;
          if (isOutside) {
            const dx = 3.1 - clampedX;
            const dz = 2.1 - clampedZ;
            const angleRad = Math.atan2(dx, -dz);
            deg = (angleRad * 180) / Math.PI;
          }
        }

        group.setAttribute(
          'transform',
          `translate(${clampedX.toFixed(3)}, ${clampedZ.toFixed(3)}) rotate(${deg.toFixed(1)})`
        );

        if (fovConeRef.current) {
          fovConeRef.current.style.opacity = pose.mode === '2d' ? '0.28' : '0.88';
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [collapsed]);

  // Auto-clear click ripple after animation
  useEffect(() => {
    if (!ripple) return;
    const timer = window.setTimeout(() => setRipple(null), 650);
    return () => window.clearTimeout(timer);
  }, [ripple]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;

    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const worldPt = pt.matrixTransform(ctm.inverse());

    // Determine whether click is in kitchen wing or main envelope and clamp cleanly inside interior
    const inKitchenWing = worldPt.x >= 4.42 && worldPt.y < 0.72;
    let targetX: number;
    let targetZ: number;

    if (inKitchenWing) {
      targetX = Math.max(4.72, Math.min(5.92, worldPt.x));
      targetZ = Math.max(-1.12, Math.min(0.55, worldPt.y));
    } else {
      targetX = Math.max(0.28, Math.min(5.88, worldPt.x));
      targetZ = Math.max(0.28, Math.min(4.26, worldPt.y));
    }

    const roomId = inferRoomFromPosition(targetX, targetZ);
    setRipple({ id: Date.now(), x: targetX, z: targetZ });

    requestTeleport({
      roomId,
      position: [targetX, 1.58, targetZ],
    });
  };

  const handleSvgDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;

    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const worldPt = pt.matrixTransform(ctm.inverse());

    const inKitchenWing = worldPt.x >= 4.42 && worldPt.y < 0.72;
    const targetX = inKitchenWing
      ? Math.max(4.72, Math.min(5.92, worldPt.x))
      : Math.max(0.28, Math.min(5.88, worldPt.x));
    const targetZ = inKitchenWing
      ? Math.max(-1.12, Math.min(0.55, worldPt.y))
      : Math.max(0.28, Math.min(4.26, worldPt.y));

    const roomId = inferRoomFromPosition(targetX, targetZ);
    setRipple({ id: Date.now(), x: targetX, z: targetZ });

    requestTeleport({
      targetMode: 'fp',
      roomId,
      position: [targetX, 1.58, targetZ],
    });
  };

  const helperBounds = FRAMING_PLAN.helperRoom.bounds;
  const helperOptA = FRAMING_PLAN.helperRoom.optionA;
  const helperOptB = FRAMING_PLAN.helperRoom.optionB;

  return (
    <div
      className={`pointer-events-none absolute bottom-3 z-20 transition-all duration-300 ease-out sm:bottom-4 ${
        catalogOpen ? 'right-3 sm:right-4 lg:right-[396px]' : 'right-3 sm:right-4'
      }`}
    >
      {collapsed ? (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          style={{ touchAction: 'manipulation' }}
          className="pointer-events-auto spatial-glass flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-cream-espresso transition active:scale-95 hover:bg-white/90 sm:gap-2 sm:px-3.5"
          title="展開 2D Framing Plan 小地圖"
          aria-label="展開 2D Framing Plan 小地圖"
        >
          <MapIcon className="h-3.5 w-3.5 text-cream-caramel" />
          <span className="sm:hidden">2D</span>
          <span className="hidden sm:inline">2D 小地圖</span>
          <Lock className="h-3 w-3 text-cream-taupe" />
        </button>
      ) : (
        <div
          onTouchStart={(e) => e.stopPropagation()}
          className="pointer-events-auto spatial-glass w-[214px] overflow-hidden rounded-2xl p-2.5 select-none sm:w-[228px]"
        >
          {/* Header */}
          <div className="mb-1.5 flex items-center justify-between px-0.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold tracking-tight text-cream-espresso">
                2D Framing Plan
              </span>
              <span
                className="inline-flex items-center gap-0.5 rounded-full bg-cream-sand/75 px-1.5 py-0.5 text-[9px] font-medium text-cream-taupe"
                title="結構牆身、窗戶及大門已按售樓書鎖定"
              >
                <Lock className="h-2.5 w-2.5 text-cream-caramel" />
                304
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCameraMode('2d')}
                style={{ touchAction: 'manipulation' }}
                className="rounded-md p-1 text-cream-taupe transition hover:bg-cream-sand/70 hover:text-cream-espresso"
                title="切換全屏 2D 平面圖"
              >
                <Maximize2 className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                style={{ touchAction: 'manipulation' }}
                className="rounded-md p-1 text-cream-taupe transition hover:bg-cream-sand/70 hover:text-cream-espresso"
                title="收合小地圖"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive SVG Plan */}
          <div className="relative overflow-hidden rounded-xl border border-cream-sand/80 bg-[#F7F3EC]/85">
            <svg
              ref={svgRef}
              viewBox={`${VIEWBOX_MIN_X} ${VIEWBOX_MIN_Z} ${VIEWBOX_W} ${VIEWBOX_H}`}
              style={{ touchAction: 'none' }}
              className="block h-[168px] w-full cursor-crosshair sm:h-[182px]"
              onClick={handleSvgClick}
              onDoubleClick={handleSvgDoubleClick}
              role="img"
              aria-label="高曦苑 304 室 2D Framing Plan 互動小地圖，點擊即可傳送"
            >
              <defs>
                <radialGradient id="minimapFovGrad" cx="50%" cy="100%" r="100%">
                  <stop offset="0%" stopColor="#E8A85A" stopOpacity="0.62" />
                  <stop offset="70%" stopColor="#E8A85A" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#E8A85A" stopOpacity="0" />
                </radialGradient>
                <pattern
                  id="loftHatch"
                  width="0.22"
                  height="0.22"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="0.22"
                    stroke="#B5845A"
                    strokeOpacity="0.32"
                    strokeWidth="0.045"
                  />
                </pattern>
              </defs>

              {/* Main flat interior base slab */}
              <rect
                x={0}
                y={0}
                width={6.165}
                height={4.525}
                fill="#FAF7F2"
              />
              {/* Kitchen wing slab */}
              <rect
                x={4.49}
                y={-1.375}
                width={6.165 - 4.49}
                height={2.12}
                fill="#F0EAE0"
              />

              {/* Room Zones + Active Room Tint */}
              {FRAMING_PLAN.rooms.map((room) => {
                const isActive = activeRoom === room.id;
                const w = room.bounds.maxX - room.bounds.minX;
                const h = room.bounds.maxZ - room.bounds.minZ;
                const isWet = room.id === 'kitchen' || room.id === 'bath';
                return (
                  <g key={room.id}>
                    <rect
                      x={room.bounds.minX}
                      y={room.bounds.minZ}
                      width={w}
                      height={h}
                      fill={
                        isActive
                          ? 'rgba(211, 174, 132, 0.30)'
                          : isWet
                            ? 'rgba(229, 221, 208, 0.42)'
                            : 'transparent'
                      }
                      stroke={isActive ? 'rgba(181, 132, 90, 0.55)' : 'none'}
                      strokeWidth={0.04}
                    />
                  </g>
                );
              })}

              {/* Dynamic Helper's Room Option A / Option B Footprint */}
              <g>
                <rect
                  x={helperBounds.minX}
                  y={helperBounds.minZ}
                  width={helperBounds.maxX - helperBounds.minX}
                  height={helperBounds.maxZ - helperBounds.minZ}
                  fill={
                    helperVariant === 'optionA'
                      ? 'rgba(235, 221, 202, 0.65)'
                      : 'url(#loftHatch)'
                  }
                  stroke="#B5845A"
                  strokeWidth={0.06}
                  strokeDasharray={helperVariant === 'optionB' ? '0.14 0.08' : undefined}
                />
                {helperVariant === 'optionA' ? (
                  <>
                    {/* Sliding pocket doorway opening on west face */}
                    <line
                      x1={helperBounds.minX}
                      y1={helperOptA.doorwayZ[0]}
                      x2={helperBounds.minX}
                      y2={helperOptA.doorwayZ[1]}
                      stroke="#FAF7F2"
                      strokeWidth={0.09}
                    />
                    <line
                      x1={helperBounds.minX - 0.04}
                      y1={helperOptA.doorwayZ[0] + 0.06}
                      x2={helperBounds.minX - 0.04}
                      y2={helperOptA.doorwayZ[1] - 0.06}
                      stroke="#B5845A"
                      strokeWidth={0.045}
                    />
                    {/* Built-in platform bed silhouette */}
                    <rect
                      x={helperBounds.minX + 0.14}
                      y={helperOptA.coffeeNicheZ[0] + 0.04}
                      width={0.86}
                      height={1.06}
                      rx={0.05}
                      fill="#E7D4BA"
                      stroke="#A17A54"
                      strokeWidth={0.035}
                    />
                  </>
                ) : (
                  <>
                    {/* Option B vertical access ladder rungs */}
                    <g stroke="#7A5737" strokeWidth={0.045}>
                      <line
                        x1={helperBounds.minX - 0.12}
                        y1={helperOptB.ladderCenterZ - 0.22}
                        x2={helperBounds.minX - 0.12}
                        y2={helperOptB.ladderCenterZ + 0.22}
                      />
                      <line
                        x1={helperBounds.minX - 0.12}
                        y1={helperOptB.ladderCenterZ - 0.14}
                        x2={helperBounds.minX}
                        y2={helperOptB.ladderCenterZ - 0.14}
                      />
                      <line
                        x1={helperBounds.minX - 0.12}
                        y1={helperOptB.ladderCenterZ}
                        x2={helperBounds.minX}
                        y2={helperOptB.ladderCenterZ}
                      />
                      <line
                        x1={helperBounds.minX - 0.12}
                        y1={helperOptB.ladderCenterZ + 0.14}
                        x2={helperBounds.minX}
                        y2={helperOptB.ladderCenterZ + 0.14}
                      />
                    </g>
                    {/* Coffee bar niche on south-west face */}
                    <rect
                      x={helperBounds.minX}
                      y={helperOptB.coffeeNicheZ[0]}
                      width={0.45}
                      height={helperOptB.coffeeNicheZ[1] - helperOptB.coffeeNicheZ[0]}
                      fill="#DFC6A6"
                      stroke="#A17A54"
                      strokeWidth={0.035}
                    />
                  </>
                )}
              </g>

              {/* Live Furniture Footprints */}
              {furniture.map((inst) => {
                const item = catalogById.get(inst.catalogId);
                if (!item) return null;
                const isSelected = inst.instanceId === selectedFurnitureId;
                const isRug = item.category === 'rug';
                const isRound =
                  item.generatorKey === 'rug_round' ||
                  item.generatorKey === 'table_pedestal' ||
                  item.category === 'lighting' ||
                  item.category === 'decor';
                const deg = (-inst.rotationY * 180) / Math.PI;
                const w = item.dimensions.width;
                const d = item.dimensions.depth;

                return (
                  <g
                    key={inst.instanceId}
                    transform={`translate(${inst.position[0]}, ${inst.position[2]}) rotate(${deg})`}
                  >
                    {isRound ? (
                      <ellipse
                        cx={0}
                        cy={0}
                        rx={w * 0.5}
                        ry={d * 0.5}
                        fill={inst.colorHex}
                        fillOpacity={isRug ? 0.45 : 0.85}
                        stroke={isSelected ? '#C26A27' : '#6E5C4D'}
                        strokeWidth={isSelected ? 0.08 : 0.035}
                      />
                    ) : (
                      <rect
                        x={-w * 0.5}
                        y={-d * 0.5}
                        width={w}
                        height={d}
                        rx={0.05}
                        fill={inst.colorHex}
                        fillOpacity={isRug ? 0.42 : 0.85}
                        stroke={isSelected ? '#C26A27' : '#6E5C4D'}
                        strokeWidth={isSelected ? 0.08 : 0.035}
                      />
                    )}
                  </g>
                );
              })}

              {/* AC Platforms #1 & #2 */}
              {FRAMING_PLAN.windows.map((win) =>
                win.hasAcPlatform && win.acPlatformBounds ? (
                  <rect
                    key={`ac-${win.id}`}
                    x={win.acPlatformBounds.minX}
                    y={win.acPlatformBounds.minZ}
                    width={win.acPlatformBounds.maxX - win.acPlatformBounds.minX}
                    height={win.acPlatformBounds.maxZ - win.acPlatformBounds.minZ}
                    fill="rgba(180, 170, 158, 0.25)"
                    stroke="#8E8173"
                    strokeWidth={0.04}
                    strokeDasharray="0.1 0.08"
                  />
                ) : null
              )}

              {/* Framing Plan Walls (Locked Structural, VBK, Interior, Glass) */}
              {FRAMING_PLAN.walls.map((wall) => {
                const isGlass = wall.category === 'glass_sliding_partition';
                const isPartition = wall.category === 'interior_partition';
                const isVbk = wall.category === 'vbk_wet_zone';

                let strokeColor = '#2B2927';
                if (isVbk) strokeColor = showLockOverlay ? '#B45309' : '#4A4038';
                else if (wall.locked && showLockOverlay) strokeColor = '#9A4A12';
                else if (isPartition) strokeColor = '#9C8E7F';
                else if (isGlass) strokeColor = '#7FA5B8';

                return (
                  <line
                    key={wall.id}
                    x1={wall.start[0]}
                    y1={wall.start[1]}
                    x2={wall.end[0]}
                    y2={wall.end[1]}
                    stroke={strokeColor}
                    strokeWidth={Math.max(0.06, wall.thickness)}
                    strokeLinecap="square"
                    strokeDasharray={isGlass ? '0.16 0.1' : undefined}
                  />
                );
              })}

              {/* Windows W1-W5 (with W3 Statutory Fixed Window Highlight) */}
              {FRAMING_PLAN.windows.map((win) => {
                const isW3 = win.isFixedStatutory;
                const isVertical = Math.abs(win.start[0] - win.end[0]) < 0.05;
                const offsetX = isVertical
                  ? win.wallId === 'wall_ext_left'
                    ? -0.075
                    : -0.09
                  : 0;
                const offsetZ = !isVertical ? -0.125 : 0;

                return (
                  <g key={win.id}>
                    <line
                      x1={win.start[0] + offsetX}
                      y1={win.start[1] + offsetZ}
                      x2={win.end[0] + offsetX}
                      y2={win.end[1] + offsetZ}
                      stroke={isW3 ? '#F59E0B' : '#CFE6F5'}
                      strokeWidth={isW3 ? 0.2 : 0.14}
                      strokeLinecap="butt"
                    />
                    <line
                      x1={win.start[0] + offsetX}
                      y1={win.start[1] + offsetZ}
                      x2={win.end[0] + offsetX}
                      y2={win.end[1] + offsetZ}
                      stroke={isW3 ? '#9A3412' : '#4F7A94'}
                      strokeWidth={0.045}
                    />
                    {isW3 && (
                      <text
                        x={(win.start[0] + win.end[0]) * 0.5}
                        y={-0.36}
                        textAnchor="middle"
                        fill="#B45309"
                        fontSize="0.30"
                        fontWeight="700"
                      >
                        W3固
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Doors & Swing Arcs */}
              {/* Main Entrance Door (inward_up at right corridor wall) */}
              <g>
                <line
                  x1={6.29}
                  y1={1.486}
                  x2={6.29}
                  y2={2.348}
                  stroke="#FAF7F2"
                  strokeWidth={0.28}
                />
                {/* Door leaf open 90deg inward */}
                <line
                  x1={6.165}
                  y1={1.486}
                  x2={6.165 - 0.862}
                  y2={1.486}
                  stroke={showLockOverlay ? '#B45309' : '#6E5843'}
                  strokeWidth={0.06}
                />
                {/* Swing arc */}
                <path
                  d={`M ${6.165 - 0.862} 1.486 A 0.862 0.862 0 0 0 6.165 2.348`}
                  fill="rgba(181, 132, 90, 0.12)"
                  stroke={showLockOverlay ? '#D97706' : '#B5845A'}
                  strokeWidth={0.045}
                  strokeDasharray="0.1 0.08"
                />
              </g>

              {/* Kitchen Fire Door (inward_up into kitchen) */}
              <g>
                <line
                  x1={4.62}
                  y1={0.7325}
                  x2={5.3}
                  y2={0.7325}
                  stroke="#FAF7F2"
                  strokeWidth={0.12}
                />
                <path
                  d="M 4.62 0.0525 A 0.68 0.68 0 0 1 5.3 0.7325"
                  fill="none"
                  stroke="#9C8E7F"
                  strokeWidth={0.04}
                  strokeDasharray="0.09 0.07"
                />
              </g>

              {/* Bathroom Door (inward_left into bath) */}
              <g>
                <line
                  x1={4.4725}
                  y1={1.16}
                  x2={4.4725}
                  y2={1.94}
                  stroke="#FAF7F2"
                  strokeWidth={0.12}
                />
                <path
                  d="M 3.6925 1.16 A 0.78 0.78 0 0 0 4.4725 1.94"
                  fill="none"
                  stroke="#9C8E7F"
                  strokeWidth={0.04}
                  strokeDasharray="0.09 0.07"
                />
              </g>

              {/* Master & Single Doorway Openings */}
              <line
                x1={2.08}
                y1={2.045}
                x2={2.84}
                y2={2.045}
                stroke="#FAF7F2"
                strokeWidth={0.12}
              />
              <line
                x1={2.1}
                y1={2.2}
                x2={2.1}
                y2={3.1}
                stroke="#FAF7F2"
                strokeWidth={0.1}
              />

              {/* Room Labels */}
              {FRAMING_PLAN.rooms.map((room) => {
                const cx = (room.bounds.minX + room.bounds.maxX) * 0.5;
                const cz = (room.bounds.minZ + room.bounds.maxZ) * 0.5;
                return (
                  <text
                    key={`lbl-${room.id}`}
                    x={cx}
                    y={cz + 0.1}
                    textAnchor="middle"
                    fill={activeRoom === room.id ? '#5C3D24' : '#7A6F64'}
                    fontSize={room.id === 'helper' ? '0.32' : '0.38'}
                    fontWeight={activeRoom === room.id ? '700' : '500'}
                    className="pointer-events-none select-none"
                  >
                    {ROOM_SHORT_LABEL[room.id]}
                  </text>
                );
              })}

              {/* Teleport Click Ripple */}
              {ripple && (
                <circle
                  key={ripple.id}
                  cx={ripple.x}
                  cy={ripple.z}
                  r={0.34}
                  fill="rgba(232, 168, 90, 0.25)"
                  stroke="#C26A27"
                  strokeWidth={0.06}
                />
              )}

              {/* 60 FPS Live Camera / First-Person FOV Cone (Zero React Re-renders) */}
              <g
                ref={poseGroupRef}
                transform={`translate(${cameraPoseRef.current.x}, ${cameraPoseRef.current.z}) rotate(${(-cameraPoseRef.current.yaw * 180) / Math.PI})`}
                className="pointer-events-none"
              >
                {/* Warm Amber ~62° Directional FOV Cone pointing toward -Z (SVG up) */}
                <path
                  ref={fovConeRef}
                  d="M 0 0 L -0.92 -1.52 A 1.78 1.78 0 0 1 0.92 -1.52 Z"
                  fill="url(#minimapFovGrad)"
                />
                {/* Player / Camera Position Dot */}
                <circle
                  cx={0}
                  cy={0}
                  r={0.18}
                  fill="#FFFFFF"
                  stroke="#C26A27"
                  strokeWidth={0.06}
                />
                <circle cx={0} cy={0} r={0.085} fill="#E8A85A" />
              </g>
            </svg>
          </div>

          {/* Footer Micro-Hint */}
          <div className="mt-1.5 flex items-center justify-between px-0.5 text-[10px] text-cream-taupe">
            <span>點擊地圖即時傳送</span>
            <span className="font-medium text-cream-caramel">
              {helperVariant === 'optionA' ? '方案 A' : '方案 B'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
