import React from 'react';
import { FRAMING_PLAN, SURVEY, useModelStore } from '../../store/useModelStore';
import { useArchitectureTextures } from './materials';

/** Reusable warm 3000K linear LED strip */
const LedStrip: React.FC<{
  position: [number, number, number];
  args: [number, number, number];
  intensity: number;
}> = ({ position, args, intensity }) => (
  <mesh position={position}>
    <boxGeometry args={args} />
    <meshStandardMaterial
      color="#FFF3DB"
      emissive="#FFDFAC"
      emissiveIntensity={intensity}
      roughness={0.2}
      toneMapped={false}
    />
  </mesh>
);

/** Consumer unit access panel, always kept in front of the finished corridor wall */
const McbPanel: React.FC = () => {
  if (!SURVEY.mcb.visible) return null;
  const maxX = FRAMING_PLAN.envelope.maxX - SURVEY.plasterM - 0.007;
  return (
    <mesh name="mcb-panel" position={[Math.min(SURVEY.mcb.x, maxX), SURVEY.mcb.y, SURVEY.mcb.z]}>
      <boxGeometry args={[0.01, 0.34, 0.24]} />
      <meshStandardMaterial color="#ECE6DC" roughness={0.5} />
    </mesh>
  );
};

/**
 * Helper's Room Lightweight Architectural Shell (Option A & Option B)
 *
 * All Helper's Room furniture pieces (storage bed, slim wardrobe, loft bed + ladder,
 * backlit pantry, entryway bunny shoe cabinet, and coffee bar) are now live movable
 * FurnitureInstance items rendered by FurnitureSystem (`HELPER_OPTION_A_FURNITURE` &
 * `HELPER_OPTION_B_FURNITURE`), so this component provides ONLY non-overlapping
 * architectural partition headers, 300 mm glass transom, air-transfer grille,
 * MCB access trim, and recessed 3000K backdrop cove accents.
 */
export const HelperRoomCabinet: React.FC = () => {
  const helperVariant = useModelStore((s) => s.helperVariant);
  const lightingPreset = useModelStore((s) => s.lightingPreset);
  const textures = useArchitectureTextures();

  const ledIntensity =
    lightingPreset === 'warm-evening' ? 2.4 : lightingPreset === 'morning' ? 0.95 : 1.35;

  const cabCream = FRAMING_PLAN.stylePalette.cabinetCreamHex; // #F4EFE8
  const railChampagne = '#D4C2AC';

  if (helperVariant === 'optionA') {
    return (
      <group name="helper-room-option-a-shell">
        {/* === 1. LIGHTWEIGHT OVERHEAD PARTITION HEADER + 300mm GLASS TRANSOM + AIR GRILLE === */}
        {/* Slim cream horizontal lintel beam above pocket doorway & modular furniture (Y = 2.16..2.21, X = 5.04) */}
        <mesh position={[5.04, 2.185, 3.49]} castShadow>
          <boxGeometry args={[0.056, 0.05, 2.06]} />
          <meshStandardMaterial color={cabCream} roughness={0.44} />
        </mesh>

        {/* North slim doorway jamb post (Z = 2.46, clearing entry bunny cabinet & opening) */}
        <mesh position={[5.04, 1.08, 2.47]} castShadow>
          <boxGeometry args={[0.048, 2.16, 0.032]} />
          <meshStandardMaterial color="#ECE4D9" roughness={0.45} />
        </mesh>
        {/* South slim doorway jamb post (Z = 3.24, defining 720mm pocket entrance) */}
        <mesh position={[5.04, 1.08, 3.24]} castShadow>
          <boxGeometry args={[0.048, 2.16, 0.032]} />
          <meshStandardMaterial color="#ECE4D9" roughness={0.45} />
        </mesh>
        {/* Subtle pocket sliding door leading edge tucked neatly beside Z = 3.27 */}
        <mesh position={[5.04, 1.07, 3.275]}>
          <boxGeometry args={[0.03, 2.13, 0.036]} />
          <meshStandardMaterial color={cabCream} roughness={0.4} />
        </mesh>
        <mesh position={[5.022, 1.02, 3.27]}>
          <boxGeometry args={[0.008, 0.16, 0.014]} />
          <meshStandardMaterial color="#B59B7D" roughness={0.32} metalness={0.58} />
        </mesh>

        {/* Upper 300mm Translucent Reeded-Glass Clerestory Transom (Y = 2.21..2.51, Z = 2.46..4.52) */}
        <group name="option-a-transom">
          {/* Champagne top & bottom frame rails */}
          <mesh position={[5.04, 2.502, 3.49]}>
            <boxGeometry args={[0.044, 0.024, 2.06]} />
            <meshStandardMaterial color={railChampagne} roughness={0.36} metalness={0.45} />
          </mesh>
          <mesh position={[5.04, 2.218, 3.49]}>
            <boxGeometry args={[0.044, 0.02, 2.06]} />
            <meshStandardMaterial color={railChampagne} roughness={0.36} metalness={0.45} />
          </mesh>
          {/* Vertical champagne mullions */}
          {[2.47, 3.24, 3.88, 4.51].map((zm, i) => (
            <mesh key={i} position={[5.04, 2.36, zm]}>
              <boxGeometry args={[0.038, 0.28, 0.022]} />
              <meshStandardMaterial color={railChampagne} roughness={0.36} metalness={0.45} />
            </mesh>
          ))}
          {/* Translucent reeded glass clerestory panes */}
          <mesh position={[5.04, 2.36, 3.875]}>
            <boxGeometry args={[0.012, 0.26, 1.25]} />
            <meshPhysicalMaterial
              color="#FBF7EF"
              transparent
              opacity={0.5}
              roughness={0.22}
              bumpMap={textures.reededGlassBump}
              bumpScale={0.01}
              depthWrite={false}
            />
          </mesh>
          {/* Subtle air-transfer ventilation louver grille above doorway (Z = 2.52..3.20) */}
          {[0, 1, 2, 3, 4].map((lv) => (
            <mesh
              key={lv}
              position={[5.04, 2.265 + lv * 0.046, 2.86]}
              rotation={[0, 0, -0.35]}
            >
              <boxGeometry args={[0.034, 0.01, 0.66]} />
              <meshStandardMaterial color="#EAE3D8" roughness={0.5} />
            </mesh>
          ))}
        </group>

        {/* North upper transom return closing top of helper zone cleanly to east wall (Y = 2.21..2.51, Z = 2.45) */}
        <mesh position={[5.605, 2.36, 2.45]}>
          <boxGeometry args={[1.11, 0.3, 0.036]} />
          <meshStandardMaterial color={cabCream} roughness={0.44} />
        </mesh>

        {/* === 2. ARCHITECTURAL CEILING LIGHT & FLUSH MCB PANEL (ZERO FLOOR COLLISION) === */}
        <LedStrip position={[5.62, 2.505, 3.25]} args={[0.42, 0.012, 0.1]} intensity={ledIntensity * 0.9} />
        <McbPanel />
      </group>
    );
  }

  // =========================================================================
  // OPTION B: CLEAN ARCHITECTURAL BACKDROP ACCENTS ONLY
  // All Loft Bed, Ladder, Backlit Pantry, Bunny Shoe Cabinet & Coffee Bar
  // are live movable FurnitureInstance items (`HELPER_OPTION_B_FURNITURE`).
  // =========================================================================
  return (
    <group name="helper-room-option-b-backdrop">
      {FRAMING_PLAN.pendingSurveyParams.mcbAndGasCoordinates.verified && <McbPanel />}
      <group position={[-SURVEY.plasterM, 0, 0]}>
        {/* Recessed 3000K warm linear wall cove along upper east corridor wall (X = 6.152, Y = 2.34) */}
        <LedStrip position={[6.152, 2.34, 3.45]} args={[0.012, 0.016, 1.88]} intensity={ledIntensity * 1.15} />
        {/* Slim ceiling-edge cream cornice lip framing the 3000K wall wash (Y = 2.44..2.52) */}
        <mesh position={[6.115, 2.48, 3.45]}>
          <boxGeometry args={[0.095, 0.08, 1.98]} />
          <meshStandardMaterial color={cabCream} roughness={0.46} />
        </mesh>
        {/* Minimalist Geometric Framed Art mounted flush on east wall (matches image.png, zero collision!) */}
        <group position={[6.154, 2.02, 3.04]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.27, 0.014]} />
            <meshStandardMaterial color="#C8A882" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.008]}>
            <planeGeometry args={[0.35, 0.24]} />
            <meshStandardMaterial map={textures.loftArtMap} roughness={0.82} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
