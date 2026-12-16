import { Suspense, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { KraftMachineModel } from '@/three/KraftMachineModel';
import type { CameraPresetId, LiveTelemetry, MachineConfigState } from '@/types/config';

interface StudioSceneProps {
  config: MachineConfigState;
  preset: CameraPresetId;
  zoomStep: number;
  resetSignal: number;
  isBrewing: boolean;
  isVisible: boolean;
  reducedMotion: boolean;
  selectedPinId: string | null;
  onSelectPin: (pinId: string | null) => void;
  onBrewComplete: () => void;
  onTelemetryUpdate: (telemetry: LiveTelemetry) => void;
  overlayPortalRef: React.RefObject<HTMLDivElement | null>;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: {
    pos: [0.54, 0.37, 0.67],
    target: [-0.015, 0.165, 0.025],
  },
  exploded: {
    pos: [0.74, 0.52, 0.78],
    target: [0.0, 0.195, 0.01],
  },
  gauge: {
    pos: [0.028, 0.38, 0.425],
    target: [0.022, 0.292, 0.142],
  },
  // Framed cleanly so OLED & gauge sit >100px below top HUD and polarAngle (1.43 rad) stays inside OrbitControls bounds
  engraving: {
    pos: [0.11, 0.285, 0.44],
    target: [0.068, 0.246, 0.162],
  },
};

function CameraRig({
  preset,
  zoomStep,
  resetSignal,
  isVisible,
  reducedMotion,
}: {
  preset: CameraPresetId;
  zoomStep: number;
  resetSignal: number;
  isVisible: boolean;
  reducedMotion: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size, invalidate } = useThree();
  const isCompact = size.width < 640;

  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const transitionActiveRef = useRef(false);
  const hasInitializedRef = useRef(false);
  const offsetVec = useRef(new THREE.Vector3());

  useEffect(() => {
    const p = CAMERA_PRESETS[preset];
    desiredTarget.current.set(...p.target);
    desiredPos.current.set(...p.pos);

    const responsiveFactor = isCompact ? (preset === 'exploded' ? 1.24 : 1.18) : 1.0;
    const zoomFactor = Math.pow(0.86, zoomStep) * responsiveFactor;
    if (zoomFactor !== 1) {
      offsetVec.current
        .subVectors(desiredPos.current, desiredTarget.current)
        .multiplyScalar(zoomFactor);
      desiredPos.current.copy(desiredTarget.current).add(offsetVec.current);
    }

    if (reducedMotion || !hasInitializedRef.current) {
      hasInitializedRef.current = true;
      camera.position.copy(desiredPos.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
      }
      transitionActiveRef.current = false;
    } else {
      transitionActiveRef.current = true;
    }

    if (isVisible) {
      invalidate();
    }
  }, [preset, zoomStep, resetSignal, reducedMotion, camera, isCompact, isVisible, invalidate]);

  // Trigger a clean single redraw when viewport re-enters view
  useEffect(() => {
    if (isVisible) {
      invalidate();
    }
  }, [isVisible, invalidate]);

  useFrame((state, rawDelta) => {
    if (!isVisible || !transitionActiveRef.current || !controlsRef.current) return;

    const delta = Math.min(rawDelta, 0.05);
    const speed = 7.5;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.current.x, speed, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.current.y, speed, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.current.z, speed, delta);

    const t = controlsRef.current.target;
    t.x = THREE.MathUtils.damp(t.x, desiredTarget.current.x, speed, delta);
    t.y = THREE.MathUtils.damp(t.y, desiredTarget.current.y, speed, delta);
    t.z = THREE.MathUtils.damp(t.z, desiredTarget.current.z, speed, delta);

    controlsRef.current.update();

    const posDone = camera.position.distanceTo(desiredPos.current) <= 0.001;
    const targetDone = t.distanceTo(desiredTarget.current) <= 0.001;

    if (posDone && targetDone) {
      camera.position.copy(desiredPos.current);
      t.copy(desiredTarget.current);
      controlsRef.current.update();
      transitionActiveRef.current = false;
    } else {
      state.invalidate();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={isVisible}
      target={CAMERA_PRESETS.overview.target}
      enableDamping
      dampingFactor={0.08}
      enableZoom={false}
      enablePan={false}
      minDistance={0.16}
      maxDistance={1.25}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2 - 0.04}
      rotateSpeed={0.72}
      onStart={() => {
        transitionActiveRef.current = false;
      }}
      onChange={() => {
        if (isVisible) {
          invalidate();
        }
      }}
    />
  );
}

function StudioLighting() {
  return (
    <>
      <hemisphereLight args={['#FAF8F3', '#C9C4BA', 0.65]} />
      <directionalLight
        position={[1.4, 2.2, 1.8]}
        intensity={1.75}
        color="#FFFBF5"
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-camera-left={-0.55}
        shadow-camera-right={0.55}
        shadow-camera-top={0.65}
        shadow-camera-bottom={-0.35}
        shadow-camera-near={0.5}
        shadow-camera-far={6}
        shadow-normalBias={0.015}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-1.6, 1.1, 0.9]} intensity={0.65} color="#EAF0F8" />
      <directionalLight position={[0.4, 1.3, -1.8]} intensity={0.85} color="#FFF3E4" />

      {/* Procedural studio cyclorama softboxes — baked once (frames=1), zero external HDRI */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#FFFDF8"
          position={[0, 3.2, 1.4]}
          rotation={[Math.PI / 2.6, 0, 0]}
          scale={[5, 2.4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#EBF2FA"
          position={[-3.2, 1.4, 1.2]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[3.2, 2.2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.9}
          color="#FFF2E0"
          position={[3.4, 1.6, 0.8]}
          rotation={[0, -Math.PI / 2.1, 0]}
          scale={[3.0, 2.0, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          color="#FFFFFF"
          position={[0, 1.2, -3.4]}
          rotation={[0, 0, 0]}
          scale={3.5}
        />
        <Lightformer
          form="rect"
          intensity={0.75}
          color="#D8D2C6"
          position={[0, -1.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[8, 8, 1]}
        />
      </Environment>

      {/* Floor shadow catcher + baked studio contact shadow (frames=1) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.0004, 0]} receiveShadow>
        <planeGeometry args={[4, 4]} />
        <shadowMaterial transparent opacity={0.14} color="#1C1915" />
      </mesh>
      <ContactShadows
        position={[0, 0.0003, 0]}
        opacity={0.42}
        scale={1.15}
        blur={2.1}
        far={0.45}
        resolution={256}
        frames={1}
        color="#1A1815"
      />
    </>
  );
}

export function StudioScene({
  config,
  preset,
  zoomStep,
  resetSignal,
  isBrewing,
  isVisible,
  reducedMotion,
  selectedPinId,
  onSelectPin,
  onBrewComplete,
  onTelemetryUpdate,
  overlayPortalRef,
}: StudioSceneProps) {
  return (
    <Canvas
      frameloop="demand"
      shadows="percentage"
      dpr={[1, 1.25]}
      camera={{ position: CAMERA_PRESETS.overview.pos, fov: 36, near: 0.05, far: 25 }}
      gl={{
        antialias: true,
        powerPreference: 'default',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      onCreated={({ gl, invalidate }) => {
        gl.shadowMap.autoUpdate = false;
        gl.shadowMap.needsUpdate = true;
        invalidate();
      }}
      onPointerMissed={() => onSelectPin(null)}
      className="h-full w-full block"
    >
      <StudioLighting />
      <Suspense fallback={null}>
        <KraftMachineModel
          config={config}
          isExploded={preset === 'exploded'}
          isBrewing={isBrewing}
          isVisible={isVisible}
          reducedMotion={reducedMotion}
          selectedPinId={selectedPinId}
          onSelectPin={onSelectPin}
          onBrewComplete={onBrewComplete}
          onTelemetryUpdate={onTelemetryUpdate}
          overlayPortalRef={overlayPortalRef}
        />
      </Suspense>
      <CameraRig
        preset={preset}
        zoomStep={zoomStep}
        resetSignal={resetSignal}
        isVisible={isVisible}
        reducedMotion={reducedMotion}
      />
    </Canvas>
  );
}
