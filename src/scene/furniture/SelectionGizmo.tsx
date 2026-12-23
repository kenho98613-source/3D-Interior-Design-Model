import React, { useEffect, useMemo } from 'react';
import { Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

interface SelectionGizmoProps {
  width: number;
  depth: number;
  height: number;
  elevationY: number;
  isDragging: boolean;
  isRotating: boolean;
  blockedBy: string | null;
  /** Left out for a piece that always faces away from its wall */
  onStartRotate?: (e: ThreeEvent<PointerEvent>) => void;
}

/**
 * Refined Warm Cream Atelier Floor Gizmo Ring (matching Style 1 & Style 3 concepts):
 * - Subtle glowing footprint & 3D wireframe corner outline
 * - 15-degree radial tick ring
 * - 4 directional move arrows
 * - Interactive draggable front rotation handle knob
 * - Warm terracotta-red wall-bump feedback when clamped by a locked Framing Plan wall
 */
export const SelectionGizmo: React.FC<SelectionGizmoProps> = ({
  width,
  depth,
  height,
  elevationY,
  isDragging,
  isRotating,
  blockedBy,
  onStartRotate,
}) => {
  const floorY = -elevationY + 0.015;
  const ringRadius = Math.max(0.46, Math.hypot(width, depth) * 0.5 + 0.12);
  const accentColor = blockedBy ? '#D9534F' : isDragging || isRotating ? '#B5845A' : '#C99B6D';
  const softGlowColor = blockedBy ? '#F5A69E' : '#F3E5D0';

  // Wireframe edges for subtle glowing 3D selection box
  const boxEdgesGeo = useMemo(() => {
    const boxH = Math.max(0.06, height);
    const box = new THREE.BoxGeometry(width + 0.03, boxH + 0.02, depth + 0.03);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [width, depth, height]);

  useEffect(() => {
    return () => {
      boxEdgesGeo.dispose();
    };
  }, [boxEdgesGeo]);

  // 24 radial tick marks (every 15 degrees)
  const ticks = useMemo(() => {
    const arr: Array<{ angle: number; major: boolean }> = [];
    for (let deg = 0; deg < 360; deg += 15) {
      arr.push({ angle: (deg * Math.PI) / 180, major: deg % 90 === 0 });
    }
    return arr;
  }, []);

  // 4 cardinal directional move arrows
  const arrows = useMemo(
    () => [
      { pos: [0, 0, ringRadius + 0.1] as [number, number, number], rotY: 0 },
      { pos: [0, 0, -(ringRadius + 0.1)] as [number, number, number], rotY: Math.PI },
      { pos: [ringRadius + 0.1, 0, 0] as [number, number, number], rotY: Math.PI / 2 },
      { pos: [-(ringRadius + 0.1), 0, 0] as [number, number, number], rotY: -Math.PI / 2 },
    ],
    [ringRadius]
  );

  // Subtle floor arrow head geometry
  const arrowHeadGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.055);
    shape.lineTo(-0.036, -0.025);
    shape.lineTo(0, -0.01);
    shape.lineTo(0.036, -0.025);
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  useEffect(() => {
    return () => {
      arrowHeadGeo.dispose();
    };
  }, [arrowHeadGeo]);

  return (
    <group name="furniture-selection-gizmo">
      {/* Subtle 3D glowing bounding wireframe around the piece */}
      <lineSegments
        geometry={boxEdgesGeo}
        position={[0, Math.max(0.06, height) * 0.5, 0]}
        raycast={() => null}
      >
        <lineBasicMaterial
          color={accentColor}
          transparent
          opacity={blockedBy ? 0.92 : 0.45}
        />
      </lineSegments>

      {/* Floor-hugging selection & rotation ring group */}
      <group position={[0, floorY, 0]}>
        {/* Soft glowing outer halo disc */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[ringRadius - 0.035, ringRadius + 0.035, 64]} />
          <meshBasicMaterial
            color={softGlowColor}
            transparent
            opacity={blockedBy ? 0.55 : 0.32}
            depthWrite={false}
          />
        </mesh>

        {/* Crisp primary ring stroke */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} raycast={() => null}>
          <ringGeometry args={[ringRadius - 0.01, ringRadius + 0.01, 64]} />
          <meshBasicMaterial
            color={accentColor}
            transparent
            opacity={0.9}
            depthWrite={false}
          />
        </mesh>

        {/* 15-degree tick marks around the perimeter */}
        {ticks.map((t, idx) => {
          const tickLen = t.major ? 0.055 : 0.028;
          const rMid = ringRadius + tickLen * 0.5 + 0.008;
          const tx = Math.sin(t.angle) * rMid;
          const tz = Math.cos(t.angle) * rMid;
          return (
            <mesh
              key={idx}
              position={[tx, 0.003, tz]}
              rotation={[-Math.PI / 2, 0, -t.angle]}
              raycast={() => null}
            >
              <planeGeometry args={[t.major ? 0.012 : 0.007, tickLen]} />
              <meshBasicMaterial
                color={accentColor}
                transparent
                opacity={t.major ? 0.92 : 0.58}
                depthWrite={false}
              />
            </mesh>
          );
        })}

        {/* 4 directional move arrows (N/S/E/W) */}
        {arrows.map((a, idx) => (
          <mesh
            key={idx}
            geometry={arrowHeadGeo}
            position={[a.pos[0], 0.004, a.pos[2]]}
            rotation={[0, a.rotY, 0]}
            raycast={() => null}
          >
            <meshBasicMaterial
              color={accentColor}
              transparent
              opacity={0.78}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}

        {/* Interactive Draggable Rotation Handle Knob at front (+Z) */}
        <group
          visible={onStartRotate !== undefined}
          position={[0, 0.022, ringRadius]}
          onPointerDown={(e) => {
            if (!e.isPrimary || !onStartRotate) return;
            e.stopPropagation();
            onStartRotate(e);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'grab';
          }}
          onPointerOut={() => {
            if (!isRotating) {
              document.body.style.cursor = 'auto';
            }
          }}
        >
          {/* Larger invisible hit area for effortless finger/mouse grabbing */}
          <mesh visible={false}>
            <sphereGeometry args={[0.15, 12, 10]} />
            <meshBasicMaterial />
          </mesh>
          {/* Outer champagne ring */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.052, 0.072, 24]} />
            <meshBasicMaterial color={isRotating ? '#7A3B14' : '#B5845A'} />
          </mesh>
          {/* Tactile glossy cream handle sphere */}
          <mesh castShadow>
            <cylinderGeometry args={[0.054, 0.054, 0.022, 24]} />
            <meshStandardMaterial
              color={isRotating ? '#F6DEC0' : '#FAF7F2'}
              roughness={0.28}
              metalness={0.08}
            />
          </mesh>
          <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.018, 0.03, 16, 1, 0, Math.PI * 1.45]} />
            <meshBasicMaterial color="#7A3B14" />
          </mesh>
        </group>

        {/* Wall-bump feedback pill when clamped against a locked Framing Plan wall */}
        {blockedBy && (
          <Html
            position={[0, 0.16, -(ringRadius + 0.06)]}
            center
            zIndexRange={[14, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <div className="max-w-[84vw] truncate whitespace-nowrap rounded-full border border-red-300/80 bg-[#FDF2F0]/95 px-2.5 py-1 text-[11px] font-medium text-[#9A342A] shadow-glass-sm backdrop-blur-md">
              已貼近鎖定界線 · {blockedBy}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
};
