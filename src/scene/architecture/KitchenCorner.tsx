import React from 'react';
import { FRAMING_PLAN, useModelStore } from '../../store/useModelStore';
import { fridgeInKitchenCorner } from '../../furniture/kitchenCorner';

const CREAM = FRAMING_PLAN.stylePalette.cabinetCreamHex;

type Limits = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];

const Box: React.FC<{ at: Limits; children: React.ReactNode }> = ({
  at: [x0, x1, y0, y1, z0, z1],
  children,
}) => (
  <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]} castShadow receiveShadow>
    <boxGeometry args={[x1 - x0, y1 - y0, z1 - z0]} />
    {children}
  </mesh>
);

/** Corner units that turn the hob run and the sink run into one L, below and above the worktop */
const CABINETS: readonly Limits[] = [
  [5.57, 6.15, 0, 0.85, -1.37, -0.79],
  [5.57, 6.15, 1.56, 2.5, -1.365, -1.015],
  [5.8, 6.15, 1.56, 2.5, -1.015, -0.79],
];
const TOE_KICK: Limits = [5.565, 5.625, 0, 0.08, -0.83, -0.785];
const WORKTOP: Limits = [5.575, 6.155, 0.85, 0.886, -1.375, -0.79];
/** Door gaps where the corner units meet the runs, and in the corner itself */
const GROOVES: readonly Limits[] = [
  [5.568, 5.572, 1.57, 2.49, -1.016, -1.013],
  [5.798, 5.801, 1.57, 2.49, -0.792, -0.788],
];
/** Continues the light strips of both runs to the corner */
const LEDS: readonly Limits[] = [
  [5.545, 5.837, 1.547, 1.557, -1.047, -1.033],
  [5.823, 5.837, 1.547, 1.557, -1.033, -0.7625],
];

/**
 * North-east corner of the kitchen. A fridge standing there keeps the niche it needs, with the
 * bridge cabinet above it; as soon as it is moved out, the cabinets close the corner.
 */
export const KitchenCorner: React.FC<{ ledIntensity: number }> = ({ ledIntensity }) => {
  const hasFridge = useModelStore((s) => fridgeInKitchenCorner(s.furniture, s.catalogItems));
  if (hasFridge) {
    return (
      <Box at={[5.58, 6.15, 1.86, 2.5, -1.36, -0.8]}>
        <meshStandardMaterial color={CREAM} roughness={0.4} />
      </Box>
    );
  }
  return (
    <group name="kitchen-corner-cabinets">
      {CABINETS.map((at, i) => (
        <Box key={i} at={at}>
          <meshStandardMaterial color={CREAM} roughness={0.4} />
        </Box>
      ))}
      <Box at={TOE_KICK}>
        <meshStandardMaterial color="#8E8174" roughness={0.65} />
      </Box>
      <Box at={WORKTOP}>
        <meshStandardMaterial color="#F7F4EE" roughness={0.22} metalness={0.04} />
      </Box>
      {GROOVES.map((at, i) => (
        <Box key={i} at={at}>
          <meshStandardMaterial color="#C8BEB0" roughness={0.75} />
        </Box>
      ))}
      {LEDS.map((at, i) => (
        <Box key={i} at={at}>
          <meshStandardMaterial
            color="#FFF4DE"
            emissive="#FFDFAC"
            emissiveIntensity={ledIntensity}
            toneMapped={false}
          />
        </Box>
      ))}
    </group>
  );
};
