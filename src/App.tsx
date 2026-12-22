import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { FramingPlanArchitecture } from './scene/architecture/FramingPlanArchitecture';
import { CameraController } from './scene/camera/CameraController';
import { FurnitureSystem } from './scene/furniture/FurnitureSystem';
import { MeasureTool3D } from './scene/measure/MeasureTool3D';
import { HybridHUD } from './ui/HybridHUD';
import { ItemInspectorDock } from './ui/ItemInspectorDock';
import { LayoutNotice } from './ui/LayoutNotice';
import { useModelStore } from './store/useModelStore';

const SceneLighting: React.FC = () => {
  const lightingPreset = useModelStore((s) => s.lightingPreset);

  const presetConfig =
    lightingPreset === 'warm-evening'
      ? {
          bg: '#EDE4D8',
          ambientIntensity: 0.45,
          hemiSky: '#FFF2DF',
          hemiGround: '#C5A989',
          sunColor: '#FFD6A5',
          sunIntensity: 0.65,
          sunPos: [-6, 7, 5] as [number, number, number],
          envIntensity: 0.42,
          ceilingBounceColor: '#FFE5C2',
          windowBounceColor: '#FFD9B0',
        }
      : lightingPreset === 'morning'
        ? {
            bg: '#F7F3EC',
            ambientIntensity: 0.62,
            hemiSky: '#FFFDF8',
            hemiGround: '#D6C2AA',
            sunColor: '#FFF4E0',
            sunIntensity: 1.15,
            sunPos: [8, 9, -4] as [number, number, number],
            envIntensity: 0.52,
            ceilingBounceColor: '#FFFDF8',
            windowBounceColor: '#FFF6E8',
          }
        : {
            bg: '#F8F4EC',
            ambientIntensity: 0.68,
            hemiSky: '#FFFBF3',
            hemiGround: '#D9C5AE',
            sunColor: '#FFF3DF',
            sunIntensity: 1.35,
            sunPos: [-7, 8, 5] as [number, number, number],
            envIntensity: 0.58,
            ceilingBounceColor: '#FFFBF3',
            windowBounceColor: '#FFF1DB',
          };

  return (
    <>
      <color attach="background" args={[presetConfig.bg]} />
      <ambientLight intensity={presetConfig.ambientIntensity} color="#FFF8EE" />
      <hemisphereLight
        args={[presetConfig.hemiSky, presetConfig.hemiGround, 0.55]}
      />
      <directionalLight
        position={presetConfig.sunPos}
        intensity={presetConfig.sunIntensity}
        color={presetConfig.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
        shadow-camera-left={-7}
        shadow-camera-right={9}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />
      {/* Offline procedural IBL environment — 0 external HDRI fetches, instant <100ms render */}
      <Environment
        key={lightingPreset}
        resolution={256}
        frames={1}
        environmentIntensity={presetConfig.envIntensity}
      >
        {/* Warm ceiling studio softbox */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color={presetConfig.ceilingBounceColor}
          position={[3.1, 6, 2.2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 8, 1]}
        />
        {/* SSW daylight window bounce (left facade) */}
        <Lightformer
          form="rect"
          intensity={2.1}
          color={presetConfig.windowBounceColor}
          position={[-6, 2.4, 2.2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[8, 4.2, 1]}
        />
        {/* Soft northeast ambient fill */}
        <Lightformer
          form="rect"
          intensity={0.95}
          color="#F7EFE4"
          position={[10, 3, 1.5]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[8, 4, 1]}
        />
        {/* Warm pale-oak floor bounce fill */}
        <Lightformer
          form="rect"
          intensity={0.7}
          color="#DFC4A2"
          position={[3.1, -3.5, 2.2]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[10, 8, 1]}
        />
      </Environment>
    </>
  );
};

export const App: React.FC = () => {
  const selectFurniture = useModelStore((s) => s.selectFurniture);
  const setIsDraggingFurniture = useModelStore((s) => s.setIsDraggingFurniture);
  const canvasHostRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    // Prevent iOS Safari native page pinch-zoom on the 3D canvas while keeping Three.js touch events active
    const preventSafariGesture = (e: Event) => {
      e.preventDefault();
    };
    const clearStuckDrag = () => {
      setIsDraggingFurniture(false);
    };

    host.addEventListener('gesturestart', preventSafariGesture, { passive: false });
    host.addEventListener('gesturechange', preventSafariGesture, { passive: false });
    window.addEventListener('blur', clearStuckDrag);
    document.addEventListener('visibilitychange', clearStuckDrag);

    return () => {
      host.removeEventListener('gesturestart', preventSafariGesture);
      host.removeEventListener('gesturechange', preventSafariGesture);
      window.removeEventListener('blur', clearStuckDrag);
      document.removeEventListener('visibilitychange', clearStuckDrag);
    };
  }, [setIsDraggingFurniture]);

  return (
    <div className="flex h-full w-full flex-col-reverse overflow-hidden bg-cream-canvas touch-none select-none md:flex-row">
      {/* Dedicated external fixed Item Info Dock — strictly OUTSIDE the 3D Canvas container */}
      <ItemInspectorDock />

      {/* Dedicated 3D / 2D Interactive Design Viewport + Scoped Spatial HUD */}
      <div className="relative h-full min-h-0 flex-1 min-w-0 overflow-hidden">
        <div
          ref={canvasHostRef}
          className="r3f-canvas-host h-full w-full touch-none"
          style={{ touchAction: 'none' }}
        >
          <Canvas
            shadows
            dpr={[1, 2]}
            className="h-full w-full touch-none"
            style={{ touchAction: 'none' }}
            camera={{ position: [3.4, 5.4, 7.8], fov: 45, near: 0.05, far: 80 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.04,
            }}
            onCreated={({ gl }) => {
              gl.domElement.style.setProperty('touch-action', 'none', 'important');
            }}
            onPointerMissed={() => {
              if (!useModelStore.getState().measureMode) {
                selectFurniture(null);
              }
            }}
          >
            <SceneLighting />
            <FramingPlanArchitecture />
            <Suspense fallback={null}>
              <FurnitureSystem />
            </Suspense>
            <MeasureTool3D />
            <ContactShadows
              position={[3.1, 0.003, 2.2]}
              frames={1}
              resolution={256}
              opacity={0.28}
              scale={12}
              blur={2.1}
              far={3.2}
              color="#5C4938"
            />
            <CameraController />
          </Canvas>
        </div>

        <HybridHUD />
        <LayoutNotice />
      </div>
    </div>
  );
};

export default App;
