import React from 'react';
import { RoundedBox } from '@react-three/drei';
import { FRAMING_PLAN, useModelStore } from '../../store/useModelStore';
import { useArchitectureTextures } from './materials';

/** Cute sculptural matte-cream seated bunny figurine matching reference image.png */
const CreamBunnyFigurine: React.FC<{ position: [number, number, number]; rotationY?: number }> = ({
  position,
  rotationY = -Math.PI / 2,
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Torso */}
    <mesh position={[0, 0.09, 0]} castShadow>
      <capsuleGeometry args={[0.038, 0.08, 8, 12]} />
      <meshStandardMaterial color="#EFEAE2" roughness={0.85} />
    </mesh>
    {/* Head */}
    <mesh position={[0, 0.19, 0.006]} castShadow>
      <sphereGeometry args={[0.042, 14, 14]} />
      <meshStandardMaterial color="#F2EDE6" roughness={0.85} />
    </mesh>
    {/* Two tall bunny ears */}
    <mesh position={[-0.016, 0.265, -0.004]} rotation={[0.06, 0, 0.14]} castShadow>
      <capsuleGeometry args={[0.011, 0.065, 6, 10]} />
      <meshStandardMaterial color="#EFEAE2" roughness={0.85} />
    </mesh>
    <mesh position={[0.016, 0.265, -0.004]} rotation={[0.06, 0, -0.14]} castShadow>
      <capsuleGeometry args={[0.011, 0.065, 6, 10]} />
      <meshStandardMaterial color="#EFEAE2" roughness={0.85} />
    </mesh>
    {/* Dangling legs over shelf edge */}
    <mesh position={[-0.018, 0.012, 0.048]} rotation={[0.25, 0, 0]} castShadow>
      <capsuleGeometry args={[0.012, 0.075, 6, 8]} />
      <meshStandardMaterial color="#EBE5DC" roughness={0.85} />
    </mesh>
    <mesh position={[0.018, 0.012, 0.048]} rotation={[0.25, 0, 0]} castShadow>
      <capsuleGeometry args={[0.012, 0.075, 6, 8]} />
      <meshStandardMaterial color="#EBE5DC" roughness={0.85} />
    </mesh>
  </group>
);

/** Minimalist matte-cream Italian espresso machine + ceramic mug */
const EspressoMachine: React.FC<{ position: [number, number, number]; rotationY?: number }> = ({
  position,
  rotationY = -Math.PI / 2,
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Main cream chassis */}
    <RoundedBox args={[0.24, 0.29, 0.22]} radius={0.018} smoothness={3} position={[0, 0.145, 0]} castShadow>
      <meshStandardMaterial color="#F3EFE8" roughness={0.32} metalness={0.08} />
    </RoundedBox>
    {/* Brushed chrome brew group & drip tray */}
    <mesh position={[0, 0.015, 0.11]}>
      <boxGeometry args={[0.22, 0.025, 0.08]} />
      <meshStandardMaterial color="#3A3532" roughness={0.38} metalness={0.55} />
    </mesh>
    <mesh position={[0, 0.21, 0.115]}>
      <boxGeometry args={[0.16, 0.07, 0.045]} />
      <meshStandardMaterial color="#CFCBC4" roughness={0.25} metalness={0.75} />
    </mesh>
    {/* Portafilter handle */}
    <mesh position={[0.02, 0.165, 0.15]} rotation={[Math.PI / 2, 0, 0.15]}>
      <cylinderGeometry args={[0.01, 0.012, 0.08, 10]} />
      <meshStandardMaterial color="#4A3525" roughness={0.55} />
    </mesh>
    {/* Espresso cup */}
    <mesh position={[0, 0.055, 0.115]} castShadow>
      <cylinderGeometry args={[0.026, 0.022, 0.055, 14]} />
      <meshStandardMaterial color="#F7F3EC" roughness={0.3} />
    </mesh>
    {/* Side ceramic mug */}
    <mesh position={[0.18, 0.045, 0.04]} castShadow>
      <cylinderGeometry args={[0.032, 0.028, 0.085, 14]} />
      <meshStandardMaterial color="#DFD2C0" roughness={0.42} />
    </mesh>
  </group>
);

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

export const HelperRoomCabinet: React.FC = () => {
  const helperVariant = useModelStore((s) => s.helperVariant);
  const lightingPreset = useModelStore((s) => s.lightingPreset);
  const textures = useArchitectureTextures();

  const ledIntensity =
    lightingPreset === 'warm-evening' ? 2.4 : lightingPreset === 'morning' ? 0.95 : 1.35;

  const cabCream = FRAMING_PLAN.stylePalette.cabinetCreamHex; // #F4EFE8
  const oakHex = '#DEC09A';
  const railChampagne = '#D4C2AC';

  if (helperVariant === 'optionA') {
    return (
      <group name="helper-room-option-a">
        {/* === 1. NORTH GABLE WALL (Z = 2.425..2.485, X = 5.065..6.165) + ENTRYWAY BUNNY NICHE === */}
        {/* Solid east half of north wall (X = 5.56..6.165) */}
        <mesh position={[5.862, 1.26, 2.455]} castShadow receiveShadow>
          <boxGeometry args={[0.605, 2.52, 0.06]} />
          <meshStandardMaterial color={cabCream} roughness={0.44} />
        </mesh>
        {/* West half of north wall split around entryway display niche (X = 5.065..5.56) */}
        {/* Lower solid base below niche (Y = 0..0.90) */}
        <mesh position={[5.312, 0.45, 2.495]} castShadow receiveShadow>
          <boxGeometry args={[0.495, 0.9, 0.14]} />
          <meshStandardMaterial color={cabCream} roughness={0.44} />
        </mesh>
        {/* Upper solid cabinet above niche (Y = 1.48..2.52) */}
        <mesh position={[5.312, 2.0, 2.495]} castShadow receiveShadow>
          <boxGeometry args={[0.495, 1.04, 0.14]} />
          <meshStandardMaterial color={cabCream} roughness={0.44} />
        </mesh>
        {/* Pale-oak recessed entryway niche facing foyer (-Z) at Y = 0.90..1.48 */}
        <mesh position={[5.312, 1.19, 2.555]} receiveShadow>
          <boxGeometry args={[0.47, 0.58, 0.022]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.55} />
        </mesh>
        <mesh position={[5.312, 0.91, 2.495]} receiveShadow>
          <boxGeometry args={[0.49, 0.022, 0.14]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.55} />
        </mesh>
        <mesh position={[5.312, 1.47, 2.495]}>
          <boxGeometry args={[0.49, 0.022, 0.14]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.55} />
        </mesh>
        <mesh position={[5.076, 1.19, 2.495]}>
          <boxGeometry args={[0.022, 0.58, 0.14]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.55} />
        </mesh>
        <mesh position={[5.548, 1.19, 2.495]}>
          <boxGeometry args={[0.022, 0.58, 0.14]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.55} />
        </mesh>
        <LedStrip position={[5.312, 1.454, 2.46]} args={[0.42, 0.01, 0.014]} intensity={ledIntensity} />
        <CreamBunnyFigurine position={[5.28, 0.92, 2.46]} rotationY={Math.PI} />

        {/* === 2. WEST LIVING-ROOM CABINETRY WALL (X = 5.065) === */}
        {/* Open pocket sliding doorway: Z = 2.52..3.24, Y = 0..2.15 (completely open for FP walk!) */}
        {/* Slim cream doorway jambs */}
        <mesh position={[5.095, 1.075, 2.535]} castShadow>
          <boxGeometry args={[0.06, 2.15, 0.03]} />
          <meshStandardMaterial color="#ECE4D9" roughness={0.45} />
        </mesh>
        <mesh position={[5.095, 1.075, 3.245]} castShadow>
          <boxGeometry args={[0.06, 2.15, 0.03]} />
          <meshStandardMaterial color="#ECE4D9" roughness={0.45} />
        </mesh>
        {/* Pocket sliding door edge peeking cleanly at Z = 3.27 */}
        <mesh position={[5.105, 1.07, 3.28]}>
          <boxGeometry args={[0.034, 2.13, 0.06]} />
          <meshStandardMaterial color={cabCream} roughness={0.4} />
        </mesh>
        {/* Recessed vertical champagne pull handle on pocket door */}
        <mesh position={[5.084, 1.02, 3.268]}>
          <boxGeometry args={[0.008, 0.18, 0.016]} />
          <meshStandardMaterial color="#B59B7D" roughness={0.32} metalness={0.58} />
        </mesh>
        {/* Horizontal beam above doorway & cabinets (Y = 2.15..2.20) */}
        <mesh position={[5.11, 2.175, 3.52]} castShadow>
          <boxGeometry args={[0.09, 0.05, 2.0]} />
          <meshStandardMaterial color={cabCream} roughness={0.44} />
        </mesh>

        {/* Upper 300mm Translucent Reeded-Glass Clerestory Transom (Y = 2.20..2.50, Z = 2.52..4.50) */}
        <group name="option-a-transom">
          {/* Champagne top & bottom frame rails */}
          <mesh position={[5.09, 2.495, 3.51]}>
            <boxGeometry args={[0.048, 0.025, 1.98]} />
            <meshStandardMaterial color={railChampagne} roughness={0.36} metalness={0.45} />
          </mesh>
          <mesh position={[5.09, 2.21, 3.51]}>
            <boxGeometry args={[0.048, 0.022, 1.98]} />
            <meshStandardMaterial color={railChampagne} roughness={0.36} metalness={0.45} />
          </mesh>
          {/* Vertical mullions */}
          {[2.54, 3.24, 3.88, 4.5].map((zm, i) => (
            <mesh key={i} position={[5.09, 2.35, zm]}>
              <boxGeometry args={[0.042, 0.28, 0.024]} />
              <meshStandardMaterial color={railChampagne} roughness={0.36} metalness={0.45} />
            </mesh>
          ))}
          {/* Reeded translucent glass transom panes */}
          <mesh position={[5.09, 2.35, 3.87]}>
            <boxGeometry args={[0.012, 0.26, 1.24]} />
            <meshPhysicalMaterial
              color="#FBF7EF"
              transparent
              opacity={0.52}
              roughness={0.22}
              bumpMap={textures.reededGlassBump}
              bumpScale={0.01}
              depthWrite={false}
            />
          </mesh>
          {/* Subtle air-transfer ventilation louver grille over doorway (Z = 2.58..3.20) */}
          {[0, 1, 2, 3, 4].map((lv) => (
            <mesh
              key={lv}
              position={[5.09, 2.255 + lv * 0.046, 2.89]}
              rotation={[0, 0, -0.35]}
            >
              <boxGeometry args={[0.036, 0.01, 0.6]} />
              <meshStandardMaterial color="#EAE3D8" roughness={0.5} />
            </mesh>
          ))}
        </group>

        {/* === 3. SOUTH LIVING-ROOM CABINETRY FACE + RECESSED COFFEE BAR NICHE (Z = 3.24..4.525) === */}
        {/* Lower handleless cream base cabinet (Y = 0..0.88, X = 5.065..5.36, Z = 3.26..4.525) */}
        <mesh position={[5.212, 0.44, 3.892]} castShadow receiveShadow>
          <boxGeometry args={[0.295, 0.88, 1.265]} />
          <meshStandardMaterial color={cabCream} roughness={0.42} />
        </mesh>
        {/* Hairline drawer/door reveal grooves on lower cabinet */}
        {[3.68, 4.1].map((zg, i) => (
          <mesh key={i} position={[5.063, 0.44, zg]}>
            <boxGeometry args={[0.004, 0.86, 0.004]} />
            <meshStandardMaterial color="#CFC5B8" roughness={0.7} />
          </mesh>
        ))}
        {/* Upper flush handleless cream overhead cabinet (Y = 1.62..2.16, X = 5.065..5.36, Z = 3.26..4.525) */}
        <mesh position={[5.212, 1.89, 3.892]} castShadow receiveShadow>
          <boxGeometry args={[0.295, 0.54, 1.265]} />
          <meshStandardMaterial color={cabCream} roughness={0.42} />
        </mesh>
        {/* Solid cream vertical side cheeks framing coffee bar niche */}
        <mesh position={[5.212, 1.25, 3.35]} castShadow receiveShadow>
          <boxGeometry args={[0.295, 0.74, 0.18]} />
          <meshStandardMaterial color={cabCream} roughness={0.42} />
        </mesh>
        <mesh position={[5.212, 1.25, 4.455]} castShadow receiveShadow>
          <boxGeometry args={[0.295, 0.74, 0.14]} />
          <meshStandardMaterial color={cabCream} roughness={0.42} />
        </mesh>

        {/* Recessed Pale-Oak Coffee Bar Niche (Z = 3.44..4.385, Y = 0.88..1.62, X = 5.065..5.35) */}
        <group name="option-a-coffee-bar">
          {/* Pale oak counter slab (protruding 1.8cm for crisp counter detail) */}
          <mesh position={[5.202, 0.892, 3.91]} castShadow receiveShadow>
            <boxGeometry args={[0.315, 0.026, 0.96]} />
            <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.5} />
          </mesh>
          {/* Back oak panel dividing niche from interior */}
          <mesh position={[5.348, 1.25, 3.91]} receiveShadow>
            <boxGeometry args={[0.022, 0.74, 0.95]} />
            <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.54} />
          </mesh>
          {/* Floating upper oak shelf inside coffee bar */}
          <mesh position={[5.23, 1.38, 3.91]} castShadow receiveShadow>
            <boxGeometry args={[0.21, 0.02, 0.94]} />
            <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.52} />
          </mesh>
          {/* Warm 3000K under-cabinet LED strips */}
          <LedStrip position={[5.15, 1.608, 3.91]} args={[0.016, 0.01, 0.9]} intensity={ledIntensity} />
          <LedStrip position={[5.22, 1.366, 3.91]} args={[0.014, 0.008, 0.9]} intensity={ledIntensity * 0.85} />
          {/* Espresso machine & mugs */}
          <EspressoMachine position={[5.21, 0.905, 3.98]} rotationY={-Math.PI / 2} />
          {/* Coffee jars on upper shelf */}
          {[3.64, 3.76, 4.16].map((zj, i) => (
            <mesh key={i} position={[5.24, 1.445, zj]} castShadow>
              <cylinderGeometry args={[0.036, 0.036, 0.11, 14]} />
              <meshStandardMaterial
                color={i === 1 ? '#8B5A2B' : '#E7DEC8'}
                roughness={0.35}
                transparent={i === 1}
                opacity={i === 1 ? 0.82 : 1}
              />
            </mesh>
          ))}
        </group>

        {/* === 4. OPTION A WALK-IN INTERIOR: 450mm PLATFORM BED + STORAGE + LIGHTING === */}
        <group name="option-a-interior">
          {/* Interior ceiling warm light diffuser */}
          <LedStrip position={[5.62, 2.505, 3.15]} args={[0.38, 0.012, 0.12]} intensity={ledIntensity * 0.9} />

          {/* Flush MCB Tool-Free Access Panel detail on east wall (X = 6.155, Z = 2.60, Y = 1.82) */}
          <mesh position={[6.156, 1.82, 2.6]}>
            <boxGeometry args={[0.012, 0.34, 0.24]} />
            <meshStandardMaterial color="#ECE6DC" roughness={0.5} />
          </mesh>

          {/* 450mm Built-in Cream + Oak Storage Platform Bed (X = 5.42..6.155, Z = 2.74..4.51) */}
          <mesh position={[5.788, 0.225, 3.625]} castShadow receiveShadow>
            <boxGeometry args={[0.735, 0.45, 1.77]} />
            <meshStandardMaterial color={cabCream} roughness={0.45} />
          </mesh>
          {/* Pale oak platform top lip */}
          <mesh position={[5.788, 0.456, 3.625]} receiveShadow>
            <boxGeometry args={[0.745, 0.016, 1.78]} />
            <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.52} />
          </mesh>
          {/* Three oak-accented drawer fronts facing interior west entry */}
          {[3.04, 3.62, 4.2].map((zd, i) => (
            <group key={i} position={[5.415, 0.22, zd]}>
              <mesh>
                <boxGeometry args={[0.012, 0.36, 0.52]} />
                <meshStandardMaterial color="#EFE8DD" roughness={0.44} />
              </mesh>
              <mesh position={[-0.008, 0.14, 0]}>
                <boxGeometry args={[0.008, 0.022, 0.16]} />
                <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.5} />
              </mesh>
            </group>
          ))}

          {/* Plush cream mattress (Y = 0.465..0.605) */}
          <RoundedBox args={[0.69, 0.14, 1.72]} radius={0.03} smoothness={3} position={[5.8, 0.535, 3.63]} castShadow receiveShadow>
            <meshStandardMaterial color="#F6F2EB" roughness={0.92} />
          </RoundedBox>
          {/* Folded oatmeal cream duvet */}
          <RoundedBox args={[0.71, 0.08, 1.15]} radius={0.03} smoothness={3} position={[5.8, 0.625, 3.35]} castShadow>
            <meshStandardMaterial color="#E9E0D4" roughness={0.95} />
          </RoundedBox>
          {/* Warm caramel throw runner */}
          <RoundedBox args={[0.72, 0.035, 0.34]} radius={0.015} smoothness={2} position={[5.8, 0.665, 2.98]}>
            <meshStandardMaterial color="#B5855A" roughness={0.92} />
          </RoundedBox>
          {/* Cozy pillow at south headrest (Z = 4.28) */}
          <RoundedBox args={[0.48, 0.12, 0.28]} radius={0.045} smoothness={3} position={[5.8, 0.66, 4.28]} castShadow>
            <meshStandardMaterial color="#F8F4ED" roughness={0.94} />
          </RoundedBox>
          {/* Warm backlit pale-oak headboard ledge & 3000K reading strip on east wall */}
          <mesh position={[6.125, 1.05, 3.72]}>
            <boxGeometry args={[0.06, 0.026, 1.48]} />
            <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.5} />
          </mesh>
          <LedStrip position={[6.145, 1.08, 3.72]} args={[0.012, 0.014, 1.42]} intensity={ledIntensity * 0.9} />
          {/* Overhead interior storage cupboards above south end of bed */}
          <mesh position={[5.88, 2.22, 4.02]} castShadow>
            <boxGeometry args={[0.54, 0.56, 0.98]} />
            <meshStandardMaterial color={cabCream} roughness={0.44} />
          </mesh>
        </group>
      </group>
    );
  }

  // =========================================================================
  // OPTION B: 1:1 VISUAL MATCH TO REFERENCE IMAGE (image.png)
  // Iconic Loft-Bed Wall-Cabinet + Climb Ladder + Backlit Pantry + Sheer Curtain + Coffee Bar + Bunny Niche
  // =========================================================================
  return (
    <group name="helper-room-option-b">
      {/* === 1. NORTH ENTRYWAY BUNNY DISPLAY PILLAR (Z = 2.425..2.66, X = 5.065..5.46) === */}
      {/* Lower matte-cream pillar cabinet (Y = 0..0.86) */}
      <mesh position={[5.26, 0.43, 2.542]} castShadow receiveShadow>
        <boxGeometry args={[0.39, 0.86, 0.235]} />
        <meshStandardMaterial color={cabCream} roughness={0.42} />
      </mesh>
      {/* Upper matte-cream pillar cabinet (Y = 1.44..2.52) */}
      <mesh position={[5.26, 1.98, 2.542]} castShadow receiveShadow>
        <boxGeometry args={[0.39, 1.08, 0.235]} />
        <meshStandardMaterial color={cabCream} roughness={0.42} />
      </mesh>
      {/* Pale-oak open bunny display niche facing living room (-X) at Y = 0.86..1.44 */}
      <group name="option-b-bunny-niche">
        <mesh position={[5.445, 1.15, 2.542]} receiveShadow>
          <boxGeometry args={[0.022, 0.58, 0.235]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.54} />
        </mesh>
        <mesh position={[5.26, 0.872, 2.542]} receiveShadow>
          <boxGeometry args={[0.39, 0.024, 0.235]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.52} />
        </mesh>
        <mesh position={[5.26, 1.428, 2.542]}>
          <boxGeometry args={[0.39, 0.024, 0.235]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.52} />
        </mesh>
        <mesh position={[5.26, 1.15, 2.436]}>
          <boxGeometry args={[0.39, 0.58, 0.022]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.54} />
        </mesh>
        <mesh position={[5.26, 1.15, 2.648]}>
          <boxGeometry args={[0.39, 0.58, 0.022]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.54} />
        </mesh>
        <LedStrip position={[5.15, 1.41, 2.542]} args={[0.014, 0.01, 0.19]} intensity={ledIntensity} />
        <CreamBunnyFigurine position={[5.11, 0.884, 2.542]} rotationY={-Math.PI / 2} />
      </group>
      {/* North closure wall behind pillar (X = 5.45..6.165, Z = 2.445) */}
      <mesh position={[5.808, 1.26, 2.445]} castShadow receiveShadow>
        <boxGeometry args={[0.715, 2.52, 0.04]} />
        <meshStandardMaterial color={cabCream} roughness={0.44} />
      </mesh>

      {/* === 2. CRISP WHITE + PALE OAK CLIMB LADDER (Z = 2.68..3.04, X = 5.055, Y = 0..1.48) === */}
      <group name="option-b-ladder">
        {/* Left & right vertical matte-cream ladder stiles */}
        <mesh position={[5.06, 0.74, 2.695]} castShadow receiveShadow>
          <boxGeometry args={[0.055, 1.48, 0.036]} />
          <meshStandardMaterial color="#F7F4EF" roughness={0.38} />
        </mesh>
        <mesh position={[5.06, 0.74, 3.035]} castShadow receiveShadow>
          <boxGeometry args={[0.055, 1.48, 0.036]} />
          <meshStandardMaterial color="#F7F4EF" roughness={0.38} />
        </mesh>
        {/* 6 flat pale-oak steps with crisp white underside trim (matching image.png) */}
        {[0.21, 0.43, 0.65, 0.87, 1.09, 1.31].map((yStep, idx) => (
          <group key={idx} position={[5.068, yStep, 2.865]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.068, 0.022, 0.32]} />
              <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.5} />
            </mesh>
            <mesh position={[-0.012, -0.018, 0]}>
              <boxGeometry args={[0.044, 0.018, 0.32]} />
              <meshStandardMaterial color="#F7F4EF" roughness={0.38} />
            </mesh>
          </group>
        ))}
        {/* Cream cabinet backdrop right behind ladder */}
        <mesh position={[5.28, 0.725, 2.865]} receiveShadow>
          <boxGeometry args={[0.38, 1.45, 0.38]} />
          <meshStandardMaterial color="#EFEAE2" roughness={0.46} />
        </mesh>
      </group>

      {/* === 3. LOWER BACKLIT PANTRY ALCOVE + SHEER CURTAIN (Z = 3.04..3.86, Y = 0..1.45) === */}
      {/* White flush divider panel between ladder and backlit pantry (Z = 3.04..3.24) */}
      <mesh position={[5.18, 0.725, 3.14]} castShadow receiveShadow>
        <boxGeometry args={[0.22, 1.45, 0.2]} />
        <meshStandardMaterial color={cabCream} roughness={0.42} />
      </mesh>
      {/* Illuminated Pale-Oak Pantry Shelving Unit (Z = 3.24..3.84, X = 5.10..5.78, Y = 0..1.44) */}
      <group name="option-b-pantry">
        {/* Back wall of pantry */}
        <mesh position={[5.76, 0.72, 3.54]} receiveShadow>
          <boxGeometry args={[0.03, 1.44, 0.62]} />
          <meshStandardMaterial color="#EFE7DB" roughness={0.5} />
        </mesh>
        {/* Outer matte-cream frame rim around pantry recess */}
        <mesh position={[5.42, 0.035, 3.54]} receiveShadow>
          <boxGeometry args={[0.66, 0.07, 0.62]} />
          <meshStandardMaterial color={cabCream} roughness={0.42} />
        </mesh>
        {/* 3 illuminated pale-oak shelves (Y = 0.38, 0.74, 1.08) + top LED */}
        {[0.38, 0.74, 1.08].map((yShelf, idx) => (
          <group key={idx}>
            <mesh position={[5.44, yShelf, 3.54]} castShadow receiveShadow>
              <boxGeometry args={[0.62, 0.024, 0.59]} />
              <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.5} />
            </mesh>
            <LedStrip
              position={[5.22, yShelf - 0.016, 3.54]}
              args={[0.014, 0.008, 0.55]}
              intensity={ledIntensity * 1.05}
            />
          </group>
        ))}
        <LedStrip position={[5.22, 1.415, 3.54]} args={[0.014, 0.008, 0.55]} intensity={ledIntensity * 1.05} />

        {/* Bottom woven/cream storage bin with oak lid (matches image.png) */}
        <mesh position={[5.34, 0.165, 3.54]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 0.19, 0.42]} />
          <meshStandardMaterial color="#EFECE6" roughness={0.78} />
        </mesh>
        <mesh position={[5.34, 0.268, 3.54]}>
          <boxGeometry args={[0.33, 0.022, 0.43]} />
          <meshStandardMaterial color="#8A5734" roughness={0.6} />
        </mesh>

        {/* Curated amber & clear glass storage jars with oak lids */}
        {[
          { x: 5.32, y: 0.47, z: 3.38, h: 0.15, r: 0.044, color: '#B4793B' },
          { x: 5.34, y: 0.46, z: 3.5, h: 0.13, r: 0.04, color: '#C68C48' },
          { x: 5.33, y: 0.48, z: 3.62, h: 0.17, r: 0.045, color: '#9D622A' },
          { x: 5.36, y: 0.83, z: 3.4, h: 0.16, r: 0.046, color: '#EAE1D2' },
          { x: 5.33, y: 0.81, z: 3.53, h: 0.12, r: 0.042, color: '#7D4A24' },
          { x: 5.34, y: 1.18, z: 3.43, h: 0.18, r: 0.048, color: '#A3773D' },
          { x: 5.34, y: 1.17, z: 3.56, h: 0.16, r: 0.046, color: '#833F20' },
        ].map((jar, jIdx) => (
          <group key={jIdx} position={[jar.x, jar.y, jar.z]}>
            <mesh castShadow>
              <cylinderGeometry args={[jar.r, jar.r, jar.h, 14]} />
              <meshStandardMaterial color={jar.color} roughness={0.28} transparent opacity={0.86} />
            </mesh>
            <mesh position={[0, jar.h * 0.5 + 0.01, 0]}>
              <cylinderGeometry args={[jar.r * 0.96, jar.r * 0.96, 0.018, 14]} />
              <meshStandardMaterial color={oakHex} roughness={0.55} />
            </mesh>
          </group>
        ))}

        {/* Sheer ivory tied-back pantry curtain along right side (Z = 3.68..3.85) */}
        <group position={[5.11, 0.72, 3.74]}>
          {/* Upper gathered sheer drape */}
          <mesh position={[0, 0.34, 0]} scale={[0.35, 1, 1]}>
            <cylinderGeometry args={[0.1, 0.065, 0.72, 12]} />
            <meshStandardMaterial color="#FAF6EE" transparent opacity={0.56} roughness={0.95} />
          </mesh>
          {/* Lower flared sheer drape */}
          <mesh position={[0, -0.35, 0]} scale={[0.35, 1, 1]}>
            <cylinderGeometry args={[0.065, 0.115, 0.7, 12]} />
            <meshStandardMaterial color="#FAF6EE" transparent opacity={0.54} roughness={0.95} />
          </mesh>
          {/* Cream fabric tie-back cinch band */}
          <mesh position={[0, -0.01, 0]} scale={[0.45, 1, 1.05]}>
            <cylinderGeometry args={[0.072, 0.072, 0.05, 12]} />
            <meshStandardMaterial color="#F2ECE2" roughness={0.85} />
          </mesh>
        </group>
      </group>

      {/* === 4. ELEVATED OAK LOFT BED DECK (Y = 1.45..2.52, Z = 2.66..4.46, X = 5.065..6.165) === */}
      <group name="option-b-loft-bed">
        {/* Solid structural loft deck platform (Y = 1.45..1.54) */}
        <mesh position={[5.62, 1.495, 3.55]} castShadow receiveShadow>
          <boxGeometry args={[1.09, 0.09, 1.82]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.5} />
        </mesh>
        {/* Front pale oak fascia skirt across Z = 2.66..3.86 */}
        <mesh position={[5.075, 1.54, 3.26]} castShadow receiveShadow>
          <boxGeometry args={[0.032, 0.18, 1.2]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.48} />
        </mesh>
        {/* Iconic pale-oak safety guardrail with horizontal pill cutout (Z = 3.06..3.86, Y = 1.62..1.86) */}
        {/* Top curved rail */}
        <RoundedBox args={[0.032, 0.07, 0.8]} radius={0.014} smoothness={3} position={[5.075, 1.825, 3.46]} castShadow>
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.48} />
        </RoundedBox>
        {/* Bottom rail edge */}
        <mesh position={[5.075, 1.66, 3.46]} castShadow>
          <boxGeometry args={[0.032, 0.06, 0.8]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.48} />
        </mesh>
        {/* Left & right end posts framing the elongated pill slot */}
        <RoundedBox args={[0.032, 0.22, 0.11]} radius={0.012} smoothness={2} position={[5.075, 1.74, 3.115]} castShadow>
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.48} />
        </RoundedBox>
        <RoundedBox args={[0.032, 0.22, 0.11]} radius={0.012} smoothness={2} position={[5.075, 1.74, 3.805]} castShadow>
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.48} />
        </RoundedBox>

        {/* Loft mattress, crisp cream bedding & pillow */}
        <RoundedBox args={[0.96, 0.13, 1.74]} radius={0.03} smoothness={3} position={[5.62, 1.605, 3.55]} castShadow receiveShadow>
          <meshStandardMaterial color="#F7F3EC" roughness={0.92} />
        </RoundedBox>
        <RoundedBox args={[0.92, 0.06, 1.25]} radius={0.025} smoothness={3} position={[5.62, 1.68, 3.72]}>
          <meshStandardMaterial color="#ECE4D8" roughness={0.95} />
        </RoundedBox>
        <RoundedBox args={[0.48, 0.1, 0.28]} radius={0.04} smoothness={3} position={[5.66, 1.71, 2.86]} castShadow>
          <meshStandardMaterial color="#FAF6F0" roughness={0.94} />
        </RoundedBox>

        {/* Recessed 3000K Warm LED Strip above loft bed on east back wall (matches image.png!) */}
        <LedStrip position={[6.142, 2.26, 3.28]} args={[0.016, 0.018, 1.26]} intensity={ledIntensity * 1.15} />
        {/* Warm recessed upper soffit lip above LED */}
        <mesh position={[6.08, 2.38, 3.28]}>
          <boxGeometry args={[0.14, 0.24, 1.28]} />
          <meshStandardMaterial color={cabCream} roughness={0.48} />
        </mesh>

        {/* Minimalist Geometric Framed Art mounted on loft back wall (1:1 match to image.png!) */}
        <group position={[6.145, 2.0, 3.04]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.27, 0.016]} />
            <meshStandardMaterial color="#C8A882" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.009]}>
            <planeGeometry args={[0.35, 0.24]} />
            <meshStandardMaterial map={textures.loftArtMap} roughness={0.82} />
          </mesh>
        </group>

        {/* Pleated Sheer Ivory Loft Privacy Curtain gathered at upper south corner (matches image.png!) */}
        <group position={[5.11, 2.18, 3.75]}>
          <mesh position={[0, 0, 0]} rotation={[0.16, 0, 0]} scale={[0.32, 1, 1]}>
            <cylinderGeometry args={[0.14, 0.055, 0.64, 14]} />
            <meshStandardMaterial color="#F5EFE5" transparent opacity={0.78} roughness={0.94} />
          </mesh>
        </group>
      </group>

      {/* === 5. SOUTH COFFEE BAR RETURN CABINET (Z = 3.86..4.525, X = 5.065..5.54) === */}
      <group name="option-b-coffee-bar">
        {/* Lower matte-cream drawer base (Y = 0..0.86) */}
        <mesh position={[5.3, 0.43, 4.192]} castShadow receiveShadow>
          <boxGeometry args={[0.47, 0.86, 0.665]} />
          <meshStandardMaterial color={cabCream} roughness={0.42} />
        </mesh>
        {/* Subtle oak bevel drawer-top trim */}
        <mesh position={[5.066, 0.78, 4.192]}>
          <boxGeometry args={[0.008, 0.025, 0.64]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.5} />
        </mesh>
        {/* Pale oak countertop (Y = 0.86..0.90) */}
        <mesh position={[5.29, 0.88, 4.192]} castShadow receiveShadow>
          <boxGeometry args={[0.49, 0.036, 0.67]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.48} />
        </mesh>
        {/* Recessed pale-oak coffee nook back wall & side cheek */}
        <mesh position={[5.525, 1.31, 4.192]} receiveShadow>
          <boxGeometry args={[0.024, 0.84, 0.66]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.54} />
        </mesh>
        <mesh position={[5.3, 1.31, 4.51]} receiveShadow>
          <boxGeometry args={[0.47, 0.84, 0.028]} />
          <meshStandardMaterial color={cabCream} roughness={0.44} />
        </mesh>
        {/* Floating oak condiment shelf inside coffee nook (Y = 1.36) */}
        <mesh position={[5.41, 1.36, 4.19]} castShadow>
          <boxGeometry args={[0.22, 0.022, 0.62]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.5} />
        </mesh>
        {/* Pale oak mid-upper wall cupboard doors (Y = 1.46..1.74) */}
        <mesh position={[5.38, 1.6, 4.19]} castShadow>
          <boxGeometry args={[0.3, 0.28, 0.63]} />
          <meshStandardMaterial map={textures.paleOakMap} color={oakHex} roughness={0.5} />
        </mesh>
        {/* Matte-cream full-height overhead wall cupboards (Y = 1.74..2.52) */}
        <mesh position={[5.3, 2.13, 4.192]} castShadow receiveShadow>
          <boxGeometry args={[0.47, 0.78, 0.665]} />
          <meshStandardMaterial color={cabCream} roughness={0.42} />
        </mesh>
        {/* Warm 3000K LED strip illuminating espresso station */}
        <LedStrip position={[5.34, 1.345, 4.19]} args={[0.014, 0.008, 0.58]} intensity={ledIntensity} />
        <LedStrip position={[5.24, 1.732, 4.19]} args={[0.014, 0.008, 0.58]} intensity={ledIntensity * 0.9} />
        {/* Espresso machine & mugs */}
        <EspressoMachine position={[5.29, 0.9, 4.21]} rotationY={-Math.PI / 2} />
        {/* Small coffee tins on upper shelf */}
        {[4.05, 4.18, 4.32].map((zc, i) => (
          <mesh key={i} position={[5.41, 1.415, zc]}>
            <cylinderGeometry args={[0.03, 0.03, 0.09, 12]} />
            <meshStandardMaterial color={i === 1 ? '#3A2C23' : '#C6A37A'} roughness={0.45} />
          </mesh>
        ))}
      </group>
    </group>
  );
};
