import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import { ENGINEERING_PINS } from '@/data/defaults';
import {
  createBrushedMetalTextures,
  createForgedCarbonTextures,
  createMatteMicroGrainTextures,
  createWoodTextures,
} from '@/three/textures';
import {
  createEngravingController,
  createGaugeController,
  createOledController,
} from '@/three/dynamicDisplays';
import type {
  BodyFinishId,
  HardwareFinishId,
  LiveTelemetry,
  MachineConfigState,
  SidePanelId,
} from '@/types/config';

interface KraftMachineModelProps {
  config: MachineConfigState;
  isExploded: boolean;
  isBrewing: boolean;
  isVisible: boolean;
  reducedMotion: boolean;
  selectedPinId: string | null;
  onSelectPin: (pinId: string | null) => void;
  onBrewComplete: () => void;
  onTelemetryUpdate: (telemetry: LiveTelemetry) => void;
  overlayPortalRef: React.RefObject<HTMLDivElement | null>;
}

const MODEL_URL = `${import.meta.env.BASE_URL}models/kraft-09.glb`;

// Only major exterior structural silhouette parts cast/receive shadow maps
const SHADOW_MESHES = new Set([
  'chassis_body',
  'side_panel_left',
  'side_panel_right',
  'cup_warmer_top',
  'grouphead_bell',
  'portafilter_metal',
  'portafilter_handle',
  'steam_wand_metal',
  'drip_tray_body',
  'drip_tray_grate',
  'cup_body',
]);

// Exploded-view offset vectors in Three.js Y-up coordinates (meters)
const EXPLODE_OFFSETS: Record<string, [number, number, number]> = {
  side_panel_left: [-0.145, 0.0, 0.0],
  side_panel_right: [0.145, 0.0, 0.0],
  cup_warmer_top: [0.0, 0.135, 0.0],
  chassis_shell: [0.0, 0.015, -0.015],
  boiler_pid: [0.02, 0.085, -0.04],
  rotary_pump: [0.07, -0.008, -0.07],
  grouphead_e61: [0.0, -0.012, 0.038],
  portafilter: [0.0, -0.055, 0.095],
  steam_wand: [-0.048, 0.0, 0.04],
  drip_tray_body: [0.0, -0.022, 0.085],
  drip_tray_grate: [0.0, 0.008, 0.092],
  espresso_cup: [0.0, 0.026, 0.096],
  gauge_bezel: [0.0, 0.015, 0.02],
  oled_frame: [0.0, 0.015, 0.02],
  engraving_plate: [0.0, 0.012, 0.028],
};

/** Computes exact upright planar [0,1] UVs for vertical or 24.23-deg slanted instrument faces */
function applyPlanarScreenUVs(
  geometry: THREE.BufferGeometry,
  mode: 'vertical' | 'slanted',
): void {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return;

  const pos = geometry.attributes.position;
  const count = pos.count;
  const uvs = new Float32Array(count * 2);

  if (mode === 'vertical') {
    const minX = box.min.x;
    const spanX = Math.max(1e-5, box.max.x - box.min.x);
    const minY = box.min.y;
    const spanY = Math.max(1e-5, box.max.y - box.min.y);

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      uvs[i * 2] = (x - minX) / spanX;
      uvs[i * 2 + 1] = (y - minY) / spanY;
    }
  } else {
    // 24.228-deg slanted fascia up-tangent in Three.js Y-up space: (0, cos(24.23°), -sin(24.23°))
    const ty = 0.91192;
    const tz = -0.41037;
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;

    for (let i = 0; i < count; i++) {
      const u = pos.getX(i);
      const v = pos.getY(i) * ty + pos.getZ(i) * tz;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const spanU = Math.max(1e-5, maxU - minU);
    const spanV = Math.max(1e-5, maxV - minV);

    for (let i = 0; i < count; i++) {
      const u = pos.getX(i);
      const v = pos.getY(i) * ty + pos.getZ(i) * tz;
      uvs[i * 2] = (u - minU) / spanU;
      uvs[i * 2 + 1] = (v - minV) / spanV;
    }
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

export function KraftMachineModel({
  config,
  isExploded,
  isBrewing,
  isVisible,
  reducedMotion,
  selectedPinId,
  onSelectPin,
  onBrewComplete,
  onTelemetryUpdate,
  overlayPortalRef,
}: KraftMachineModelProps) {
  const gltf = useGLTF(MODEL_URL);
  const { gl, invalidate } = useThree();
  const isVisibleRef = useRef(isVisible);
  isVisibleRef.current = isVisible;

  // Clone scene graph & assign selective shadow flags (large exterior meshes only)
  const modelRoot = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const castsShadows = SHADOW_MESHES.has(obj.name);
        obj.castShadow = castsShadows;
        obj.receiveShadow = castsShadows;

        if (obj.name === 'gauge_face') {
          obj.geometry = obj.geometry.clone();
          applyPlanarScreenUVs(obj.geometry, 'slanted');
        } else if (obj.name === 'oled_screen') {
          obj.geometry = obj.geometry.clone();
          applyPlanarScreenUVs(obj.geometry, 'slanted');
        } else if (obj.name === 'engraving_surface') {
          obj.geometry = obj.geometry.clone();
          applyPlanarScreenUVs(obj.geometry, 'vertical');
        }
      }
    });
    return cloned;
  }, [gltf.scene]);

  // Procedural PBR texture sets & lighter shaders (MeshStandardMaterial for matte/metal, Physical only for ceramic & carbon)
  const resources = useMemo(() => {
    const brushedMetal = createBrushedMetalTextures();
    const matteGrain = createMatteMicroGrainTextures(204);
    const ceramicGrain = createMatteMicroGrainTextures(512);
    const walnut = createWoodTextures('walnut');
    const ash = createWoodTextures('ash');
    const carbon = createForgedCarbonTextures();

    const gauge = createGaugeController();
    const oled = createOledController();
    const engraving = createEngravingController();

    const bodyMaterials: Record<BodyFinishId, THREE.MeshStandardMaterial> = {
      brushed_alu: new THREE.MeshStandardMaterial({
        color: '#D4D2CC',
        metalness: 0.88,
        roughness: 0.30,
        roughnessMap: brushedMetal.roughnessMap,
        bumpMap: brushedMetal.bumpMap,
        bumpScale: 0.0008,
      }),
      matte_graphite: new THREE.MeshStandardMaterial({
        color: '#2B2C2F',
        metalness: 0.24,
        roughness: 0.68,
        roughnessMap: matteGrain.roughnessMap,
        bumpMap: matteGrain.bumpMap,
        bumpScale: 0.0012,
      }),
      ceramic_ivory: new THREE.MeshPhysicalMaterial({
        color: '#EAE4D8',
        metalness: 0.04,
        roughness: 0.42,
        roughnessMap: ceramicGrain.roughnessMap,
        bumpMap: ceramicGrain.bumpMap,
        bumpScale: 0.0005,
        clearcoat: 0.28,
        clearcoatRoughness: 0.32,
      }),
    };

    const sideMaterials: Record<SidePanelId, THREE.MeshStandardMaterial> = {
      american_walnut: new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        map: walnut.colorMap,
        metalness: 0.0,
        roughness: 0.52,
        roughnessMap: walnut.roughnessMap,
        bumpMap: walnut.bumpMap,
        bumpScale: 0.0016,
      }),
      forged_carbon: new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        map: carbon.colorMap,
        metalness: 0.16,
        roughness: 0.36,
        roughnessMap: carbon.roughnessMap,
        bumpMap: carbon.bumpMap,
        bumpScale: 0.0011,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
      }),
      thermo_ash: new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        map: ash.colorMap,
        metalness: 0.0,
        roughness: 0.54,
        roughnessMap: ash.roughnessMap,
        bumpMap: ash.bumpMap,
        bumpScale: 0.0015,
      }),
    };

    const hardwareMaterials: Record<HardwareFinishId, THREE.MeshStandardMaterial> = {
      matte_brass: new THREE.MeshStandardMaterial({
        color: '#C7A967',
        metalness: 0.92,
        roughness: 0.27,
        roughnessMap: brushedMetal.roughnessMap,
        bumpMap: brushedMetal.bumpMap,
        bumpScale: 0.0005,
      }),
      stainless_steel: new THREE.MeshStandardMaterial({
        color: '#D5D8DC',
        metalness: 0.95,
        roughness: 0.22,
        roughnessMap: brushedMetal.roughnessMap,
        bumpMap: brushedMetal.bumpMap,
        bumpScale: 0.0005,
      }),
      black_titanium: new THREE.MeshStandardMaterial({
        color: '#222428',
        metalness: 0.86,
        roughness: 0.28,
        roughnessMap: brushedMetal.roughnessMap,
        bumpMap: brushedMetal.bumpMap,
        bumpScale: 0.0006,
      }),
    };

    const staticMaterials = {
      accentPower: new THREE.MeshStandardMaterial({
        color: '#D94E28',
        metalness: 0.12,
        roughness: 0.32,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: '#19191B',
        metalness: 0.0,
        roughness: 0.88,
      }),
      ceramicCup: new THREE.MeshPhysicalMaterial({
        color: '#F3EFE8',
        metalness: 0.0,
        roughness: 0.24,
        clearcoat: 0.45,
        clearcoatRoughness: 0.18,
      }),
      crema: new THREE.MeshStandardMaterial({
        color: '#6E3915',
        metalness: 0.05,
        roughness: 0.2,
      }),
      copperBoiler: new THREE.MeshStandardMaterial({
        color: '#C46C43',
        metalness: 0.92,
        roughness: 0.26,
      }),
      steelBoiler: new THREE.MeshStandardMaterial({
        color: '#C5C8CC',
        metalness: 0.94,
        roughness: 0.24,
      }),
      brassPlumbing: new THREE.MeshStandardMaterial({
        color: '#CEA252',
        metalness: 0.92,
        roughness: 0.24,
      }),
      pidHeatsink: new THREE.MeshStandardMaterial({
        color: '#222428',
        metalness: 0.72,
        roughness: 0.42,
      }),
      pumpMotor: new THREE.MeshStandardMaterial({
        color: '#282A2F',
        metalness: 0.78,
        roughness: 0.38,
      }),
      oledHousing: new THREE.MeshStandardMaterial({
        color: '#141416',
        metalness: 0.45,
        roughness: 0.34,
      }),
      gaugeFace: new THREE.MeshStandardMaterial({
        map: gauge.texture,
        metalness: 0.0,
        roughness: 0.78,
        envMapIntensity: 0.25,
      }),
      oledScreen: new THREE.MeshStandardMaterial({
        map: oled.texture,
        emissive: new THREE.Color('#FFFFFF'),
        emissiveMap: oled.texture,
        emissiveIntensity: 0.85,
        roughness: 0.14,
        metalness: 0.05,
      }),
      engravingSurface: new THREE.MeshStandardMaterial({
        map: engraving.colorMap,
        bumpMap: engraving.bumpMap,
        bumpScale: 0.0022,
        metalness: 0.85,
        roughness: 0.28,
      }),
      espressoStream: new THREE.MeshStandardMaterial({
        color: '#5C2C0E',
        emissive: new THREE.Color('#2B1205'),
        emissiveIntensity: 0.25,
        metalness: 0.05,
        roughness: 0.14,
        transparent: true,
        opacity: 0.92,
      }),
    };

    return {
      textures: [brushedMetal, matteGrain, ceramicGrain, walnut, ash, carbon],
      gauge,
      oled,
      engraving,
      bodyMaterials,
      sideMaterials,
      hardwareMaterials,
      staticMaterials,
    };
  }, []);

  // Explicit GPU resource disposal on unmount
  useEffect(() => {
    return () => {
      resources.textures.forEach((t) => t.dispose());
      resources.gauge.dispose();
      resources.oled.dispose();
      resources.engraving.dispose();
      Object.values(resources.bodyMaterials).forEach((m) => m.dispose());
      Object.values(resources.sideMaterials).forEach((m) => m.dispose());
      Object.values(resources.hardwareMaterials).forEach((m) => m.dispose());
      Object.values(resources.staticMaterials).forEach((m) => m.dispose());

      modelRoot.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh &&
          (obj.name === 'gauge_face' ||
            obj.name === 'oled_screen' ||
            obj.name === 'engraving_surface')
        ) {
          obj.geometry.dispose();
        }
      });
    };
  }, [resources, modelRoot]);

  // Cache animated scene nodes and rest positions
  const nodeMapRef = useRef<Map<string, { obj: THREE.Object3D; basePos: THREE.Vector3 }>>(
    new Map(),
  );
  const liquidRef = useRef<THREE.Object3D | null>(null);
  const paddleArmRef = useRef<THREE.Object3D | null>(null);
  const paddleTipRef = useRef<THREE.Object3D | null>(null);
  const streamLeftRef = useRef<THREE.Mesh>(null);
  const streamRightRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const map = new Map<string, { obj: THREE.Object3D; basePos: THREE.Vector3 }>();
    for (const key of Object.keys(EXPLODE_OFFSETS)) {
      const obj = modelRoot.getObjectByName(key);
      if (obj) {
        map.set(key, { obj, basePos: obj.position.clone() });
      }
    }
    nodeMapRef.current = map;
    liquidRef.current = modelRoot.getObjectByName('espresso_liquid') ?? null;
    paddleArmRef.current = modelRoot.getObjectByName('grouphead_paddle') ?? null;
    paddleTipRef.current = modelRoot.getObjectByName('grouphead_paddle_tip') ?? null;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [modelRoot, gl, invalidate]);

  // Apply configured PBR materials cleanly + demand redraw
  useEffect(() => {
    const bodyMat = resources.bodyMaterials[config.body];
    const sideMat = resources.sideMaterials[config.sidePanel];
    const hwMat = resources.hardwareMaterials[config.hardware];
    const stat = resources.staticMaterials;

    const assign = (name: string, mat: THREE.Material) => {
      const node = modelRoot.getObjectByName(name);
      if (node instanceof THREE.Mesh) {
        node.material = mat;
      }
    };

    assign('chassis_body', bodyMat);
    assign('drip_tray_body', bodyMat);
    assign('chassis_power_btn', stat.accentPower);
    assign('chassis_hotwater_spout', hwMat);

    assign('side_panel_left', sideMat);
    assign('side_panel_right', sideMat);
    assign('portafilter_handle', sideMat);
    assign('grouphead_paddle_tip', sideMat);

    assign('cup_warmer_top', hwMat);
    assign('drip_tray_grate', hwMat);
    assign('grouphead_bell', hwMat);
    assign('grouphead_paddle', hwMat);
    assign('portafilter_metal', hwMat);
    assign('portafilter_endcap', hwMat);
    assign('steam_valve_knob', hwMat);
    assign('steam_wand_metal', hwMat);
    assign('gauge_ring', hwMat);
    assign('engraving_frame', hwMat);

    assign('steam_wand_grip', stat.rubber);
    assign('cup_body', stat.ceramicCup);
    assign('espresso_liquid', stat.crema);

    assign('steam_boiler', stat.copperBoiler);
    assign('brew_boiler', stat.steelBoiler);
    assign('boiler_steam_line', stat.brassPlumbing);
    assign('boiler_brew_line', stat.brassPlumbing);
    assign('pid_module', stat.pidHeatsink);
    assign('pump_motor', stat.pumpMotor);
    assign('pump_head', stat.brassPlumbing);

    assign('oled_housing', stat.oledHousing);
    assign('gauge_face', stat.gaugeFace);
    assign('oled_screen', stat.oledScreen);
    assign('engraving_surface', stat.engravingSurface);

    if (isVisibleRef.current) {
      invalidate();
    }
  }, [config.body, config.sidePanel, config.hardware, modelRoot, resources, invalidate]);

  // Real-time laser engraving redraw + demand invalidate
  useEffect(() => {
    resources.engraving.draw(config.engraving, config.hardware);
    if (isVisibleRef.current) {
      invalidate();
    }
  }, [config.engraving, config.hardware, resources, invalidate]);

  // Animation refs (zero per-frame React renders, zero idle GPU ticks)
  const explodeProgressRef = useRef(0);
  const explodeSettledRef = useRef(true);
  const brewSimTimeRef = useRef(0);
  const brewDoneFiredRef = useRef(false);
  const lastHudSyncRef = useRef(0);
  const paddleShiftRef = useRef(0);
  const paddleSettledRef = useRef(true);

  // Wake demand loop whenever Exploded View toggles
  useEffect(() => {
    explodeSettledRef.current = false;
    if (isVisibleRef.current) {
      invalidate();
    }
  }, [isExploded, invalidate]);

  // Wake demand loop & reset brew telemetry when Test Brew toggles
  useEffect(() => {
    paddleSettledRef.current = false;
    if (isBrewing) {
      brewSimTimeRef.current = 0;
      brewDoneFiredRef.current = false;
      lastHudSyncRef.current = 0;
    } else {
      brewSimTimeRef.current = 0;
      brewDoneFiredRef.current = false;
      const idleTelemetry: LiveTelemetry = {
        pressureBar: 0,
        tempC: 93.2,
        elapsedSec: 0,
        phase: 'idle',
      };
      resources.gauge.draw(0);
      resources.oled.draw(idleTelemetry);
      onTelemetryUpdate(idleTelemetry);
      if (liquidRef.current) {
        liquidRef.current.position.y = 0;
      }
      if (streamLeftRef.current && streamRightRef.current) {
        streamLeftRef.current.visible = false;
        streamRightRef.current.visible = false;
      }
    }
    if (isVisibleRef.current) {
      invalidate();
    }
  }, [isBrewing, resources, onTelemetryUpdate, invalidate]);

  useFrame((state, rawDelta) => {
    if (!isVisible) return;

    const delta = Math.min(rawDelta, 0.05);
    let needsNextFrame = false;

    // 1. Exploded view smooth damping — stops touching .position & stops invalidating once settled
    const targetExplode = isExploded ? 1 : 0;
    const explodeDiff = Math.abs(explodeProgressRef.current - targetExplode);
    if (explodeDiff > 0.001 || !explodeSettledRef.current) {
      if (reducedMotion || explodeDiff <= 0.001) {
        explodeProgressRef.current = targetExplode;
        explodeSettledRef.current = true;
      } else {
        explodeProgressRef.current = THREE.MathUtils.damp(
          explodeProgressRef.current,
          targetExplode,
          6.2,
          delta,
        );
        if (Math.abs(explodeProgressRef.current - targetExplode) <= 0.001) {
          explodeProgressRef.current = targetExplode;
          explodeSettledRef.current = true;
        } else {
          explodeSettledRef.current = false;
          needsNextFrame = true;
        }
      }

      const e = explodeProgressRef.current;
      nodeMapRef.current.forEach(({ obj, basePos }, name) => {
        const off = EXPLODE_OFFSETS[name];
        if (!off) return;
        obj.position.set(
          basePos.x + off[0] * e,
          basePos.y + off[1] * e,
          basePos.z + off[2] * e,
        );
      });
      state.gl.shadowMap.needsUpdate = true;
    }

    // 2. Brew test simulation (runs ONLY while isBrewing === true)
    let phase: LiveTelemetry['phase'] = 'idle';
    if (isBrewing) {
      needsNextFrame = true;
      brewSimTimeRef.current += delta * 2.0; // 28 shot-seconds in 14 real seconds
      const t = Math.min(brewSimTimeRef.current, 28);

      let pressure = 0;
      let tempC = 93.2;
      let streamIntensity = 0;

      if (t < 3.5) {
        phase = 'preinfusion';
        const p = t / 3.5;
        pressure = 2.8 * (1 - Math.pow(1 - p, 2));
        tempC = 93.2;
        streamIntensity = Math.max(0, (t - 2.2) / 1.3) * 0.35;
      } else if (t < 6.0) {
        phase = 'extraction';
        const p = (t - 3.5) / 2.5;
        pressure = 2.8 + (9.0 - 2.8) * (1 - Math.pow(1 - p, 3));
        tempC = 93.2 - 0.04 * p;
        streamIntensity = 0.35 + 0.65 * p;
      } else if (t < 27.2) {
        phase = 'extraction';
        pressure = 9.0 + Math.sin(t * 2.4) * 0.04;
        tempC = 93.2 + Math.sin(t * 1.1) * 0.05;
        streamIntensity = 1.0;
      } else {
        phase = 'done';
        const p = Math.min(1, (t - 27.2) / 0.8);
        pressure = 9.0 * (1 - p);
        tempC = 93.2;
        streamIntensity = Math.max(0, 1 - p * 1.5);
        if (t >= 28 && !brewDoneFiredRef.current) {
          brewDoneFiredRef.current = true;
          onBrewComplete();
        }
      }

      const liquidFill = Math.max(0, Math.min(1, (t - 2.6) / 24.4));
      if (liquidRef.current) {
        liquidRef.current.position.y = liquidFill * 0.011;
      }

      resources.gauge.draw(pressure);
      resources.oled.draw({
        pressureBar: pressure,
        tempC,
        elapsedSec: t,
        phase,
      });

      const now = state.clock.elapsedTime;
      if (now - lastHudSyncRef.current > 0.1 || phase === 'done') {
        lastHudSyncRef.current = now;
        onTelemetryUpdate({
          pressureBar: pressure,
          tempC,
          elapsedSec: t,
          phase,
        });
      }

      const showStreams = streamIntensity > 0.02 && explodeProgressRef.current < 0.15;
      const pulse = 0.92 + Math.sin(state.clock.elapsedTime * 18) * 0.08;
      const radiusScale = Math.max(0.01, streamIntensity * pulse);

      if (streamLeftRef.current && streamRightRef.current) {
        streamLeftRef.current.visible = showStreams;
        streamRightRef.current.visible = showStreams;
        if (showStreams) {
          streamLeftRef.current.scale.set(radiusScale, 1, radiusScale);
          streamRightRef.current.scale.set(radiusScale, 1, radiusScale);
        }
      }
    }

    // 3. Horizontal brew paddle slide — only runs until settled
    const targetPaddle = isBrewing && phase !== 'done' ? -0.012 : 0;
    const paddleDiff = Math.abs(paddleShiftRef.current - targetPaddle);
    if (paddleDiff > 0.0002 || !paddleSettledRef.current) {
      if (reducedMotion || paddleDiff <= 0.0002) {
        paddleShiftRef.current = targetPaddle;
        paddleSettledRef.current = true;
      } else {
        paddleShiftRef.current = THREE.MathUtils.damp(
          paddleShiftRef.current,
          targetPaddle,
          9,
          delta,
        );
        if (Math.abs(paddleShiftRef.current - targetPaddle) <= 0.0002) {
          paddleShiftRef.current = targetPaddle;
          paddleSettledRef.current = true;
        } else {
          paddleSettledRef.current = false;
          needsNextFrame = true;
        }
      }

      if (paddleArmRef.current) {
        paddleArmRef.current.position.x = paddleShiftRef.current;
      }
      if (paddleTipRef.current) {
        paddleTipRef.current.position.x = paddleShiftRef.current;
      }
    }

    // Request next frame ONLY when an animation is actively running
    if (needsNextFrame) {
      state.invalidate();
    }
  });

  return (
    <group>
      <primitive object={modelRoot} />

      {/* Twin visual espresso streams aligned under portafilter spouts (±0.015, y=0.086..0.126, z=0.112) */}
      <mesh
        ref={streamLeftRef}
        visible={false}
        position={[-0.015, 0.106, 0.112]}
        material={resources.staticMaterials.espressoStream}
      >
        <cylinderGeometry args={[0.0017, 0.0011, 0.041, 12]} />
      </mesh>
      <mesh
        ref={streamRightRef}
        visible={false}
        position={[0.015, 0.106, 0.112]}
        material={resources.staticMaterials.espressoStream}
      >
        <cylinderGeometry args={[0.0017, 0.0011, 0.041, 12]} />
      </mesh>

      {/* 5 Clickable 3D Engineering Pins visible in Exploded View */}
      {isExploded &&
        ENGINEERING_PINS.map((pin) => {
          const isSelected = selectedPinId === pin.id;
          return (
            <Html
              key={pin.id}
              portal={overlayPortalRef as React.MutableRefObject<HTMLElement>}
              position={pin.position}
              center
              zIndexRange={[20, 0]}
            >
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  onSelectPin(isSelected ? null : pin.id);
                }}
                aria-label={`Инженерный узел ${pin.code}: ${pin.title}`}
                aria-pressed={isSelected}
                className={[
                  'pointer-events-auto flex items-center gap-1.5 rounded-full border px-2 py-1 font-mono text-[11px] font-semibold tracking-tight transition-transform duration-150',
                  'shadow-sm cursor-pointer select-none whitespace-nowrap',
                  isSelected
                    ? 'scale-110 border-[#D94E28] bg-[#D94E28] text-[#F5F4F0]'
                    : 'border-[#141413]/25 bg-[#F5F4F0]/95 text-[#141413] hover:scale-105 hover:border-[#D94E28]',
                ].join(' ')}
              >
                <span>[{pin.code}]</span>
                <span className="hidden sm:inline font-sans text-[11px] font-medium">
                  {pin.metric}
                </span>
              </button>
            </Html>
          );
        })}
    </group>
  );
}

useGLTF.preload(MODEL_URL);
