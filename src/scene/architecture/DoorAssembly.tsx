import React from 'react';
import { doorStyleOf, type DoorFinish } from '../../data/doorStyles';
import { RAIL_GAP_M } from '../../interior/doorSymbol';
import { doorFrame } from '../../interior/geometry';
import type { DoorOpening } from '../../types/model';
import { useArchitectureTextures } from './materials';

const CHAMPAGNE = '#CDB79E';
const LEAF_T = 0.036;

const Metal: React.FC<{ color?: string }> = ({ color = CHAMPAGNE }) => (
  <meshStandardMaterial color={color} roughness={0.32} metalness={0.55} />
);

/** One door panel, standing on the floor with its middle at the origin; the pull is at `pullX` */
const LeafPanel: React.FC<{
  finish: DoorFinish;
  width: number;
  height: number;
  /** Where along the leaf the handle sits, or null for none */
  pullX: number | null;
  lever?: boolean;
}> = ({ finish, width, height, pullX, lever = false }) => {
  const textures = useArchitectureTextures();
  const mid = height / 2;
  return (
    <group>
      {finish === 'glass' ? (
        <>
          {[0.022, height - 0.018, mid * 0.92].map((y, i) => (
            <mesh key={i} position={[0, y, 0]} castShadow>
              <boxGeometry args={[width, i === 2 ? 0.018 : 0.036, i === 2 ? 0.024 : 0.032]} />
              <Metal />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (width / 2 - 0.016), mid, 0]} castShadow>
              <boxGeometry args={[0.032, height, 0.032]} />
              <Metal />
            </mesh>
          ))}
          <mesh position={[0, mid, 0]}>
            <boxGeometry args={[width - 0.06, height - 0.07, 0.01]} />
            <meshPhysicalMaterial
              color="#FAF7F0"
              transparent
              opacity={0.42}
              roughness={0.14}
              metalness={0.06}
              bumpMap={textures.reededGlassBump}
              bumpScale={0.009}
              alphaMap={textures.reededGlassAlpha}
              depthWrite={false}
            />
          </mesh>
        </>
      ) : (
        <mesh position={[0, mid, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, height, LEAF_T]} />
          {finish === 'wood' ? (
            <meshStandardMaterial map={textures.paleOakMap} color="#DFC29B" roughness={0.5} />
          ) : (
            <meshStandardMaterial color="#F4EFE7" roughness={0.42} />
          )}
        </mesh>
      )}
      {finish === 'wood' &&
        [-0.27, 0, 0.27].flatMap((f) =>
          [-1, 1].map((s) => (
            <mesh key={`${f}${s}`} position={[f * width, mid, s * (LEAF_T / 2 + 0.001)]}>
              <boxGeometry args={[0.006, height - 0.12, 0.004]} />
              <meshStandardMaterial color="#B5936C" roughness={0.65} />
            </mesh>
          ))
        )}
      {pullX !== null &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[pullX, 1.04, s * (LEAF_T / 2 + (lever ? 0.022 : 0.005))]}>
            <boxGeometry args={lever ? [0.11, 0.016, 0.014] : [0.02, 0.24, 0.01]} />
            <meshStandardMaterial color="#2A2420" roughness={0.35} metalness={0.68} />
          </mesh>
        ))}
    </group>
  );
};

/**
 * Frame and open leaf of any door but the main one, placed from its opening, hinge and side.
 * Local X runs along the wall from its start, local Z points out of side 1.
 */
export const DoorAssembly: React.FC<{
  door: DoorOpening;
  /** Thickness of the wall it is in */
  thickness: number;
  /** False in glass partitions, which bring their own posts */
  frame?: boolean;
}> = ({ door, thickness, frame = true }) => {
  if (!door.leaf) return null;
  const { style, hinge, side } = door.leaf;
  const { motion, finish } = doorStyleOf(style);
  const { centre, along } = doorFrame(door);
  const w = door.width;
  const h = door.height;
  const dir = hinge === 'start' ? -1 : 1;
  const railZ = side * (thickness / 2 + RAIL_GAP_M);
  const frameColor = finish === 'wood' ? '#E6D5BE' : '#E8DFD2';
  const leafH = h - 0.02;

  return (
    <group position={[centre[0], 0, centre[1]]} rotation={[0, -Math.atan2(along[1], along[0]), 0]}>
      {frame && (
        <>
          <mesh position={[0, h - 0.015, 0]}>
            <boxGeometry args={[w + 0.04, 0.036, thickness + 0.02]} />
            <meshStandardMaterial color={frameColor} roughness={0.5} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (w / 2 + 0.005), h / 2, 0]}>
              <boxGeometry args={[0.03, h, thickness + 0.02]} />
              <meshStandardMaterial color={frameColor} roughness={0.5} />
            </mesh>
          ))}
        </>
      )}

      {motion === 'sliding' && (
        <>
          <mesh position={[(dir * w) / 2, h + 0.035, railZ]} castShadow>
            <boxGeometry args={[w * 2 + 0.06, 0.044, 0.045]} />
            <Metal color={finish === 'wood' ? '#3B312A' : CHAMPAGNE} />
          </mesh>
          <group position={[dir * (w - 0.01), 0.01, railZ]}>
            <LeafPanel finish={finish} width={w + 0.02} height={leafH} pullX={-dir * (w / 2 - 0.05)} />
          </group>
        </>
      )}

      {/* Both halves folded together and parked beside the opening */}
      {motion === 'folding' && (
        <group position={[dir * (w * 0.75), 0.01, railZ]}>
          {[0, 1].map((i) => (
            <group key={i} position={[0, 0, side * i * 0.036]}>
              <LeafPanel
                finish={finish}
                width={w / 2 - 0.01}
                height={leafH}
                pullX={i === 1 ? -dir * (w / 4 - 0.05) : null}
              />
            </group>
          ))}
        </group>
      )}

      {/* Opened to a right angle, turning on the hinge jamb */}
      {motion === 'hinged' && (
        <group
          position={[dir * (w / 2 - LEAF_T / 2), 0.01, side * (thickness / 2 + w / 2)]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <LeafPanel finish={finish} width={w - 0.01} height={leafH} pullX={-side * (w / 2 - 0.09)} lever />
        </group>
      )}
    </group>
  );
};
