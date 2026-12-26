"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { RoomArchitecture } from "./room-architecture";
import { BattleStation } from "./battle-station";
import { PCTower } from "./pc-tower";
import { RoomProps } from "./room-props";
import { MiniPetRobot } from "./mini-pet-robot";
import {
  CAMERA_PRESETS,
  CameraPresetId,
  FanSpeedMode,
  LIGHTING_PALETTES,
  LightingMode,
} from "./types";

interface CameraRigProps {
  presetId: CameraPresetId;
  autoOrbit: boolean;
}

function CameraRig({ presetId, autoOrbit }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const isTransitioning = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(4.6, 3.1, 4.8));
  const desiredTarget = useRef(new THREE.Vector3(0, 1.1, -0.3));

  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      desiredPos.current.set(...preset.position);
      desiredTarget.current.set(...preset.target);
      isTransitioning.current = true;
    }
  }, [presetId]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;

    if (isTransitioning.current) {
      const step = Math.min(1, delta * 3.8);
      camera.position.lerp(desiredPos.current, step);
      controlsRef.current.target.lerp(desiredTarget.current, step);
      controlsRef.current.update();

      if (
        camera.position.distanceTo(desiredPos.current) < 0.03 &&
        controlsRef.current.target.distanceTo(desiredTarget.current) < 0.03
      ) {
        isTransitioning.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.06}
      autoRotate={autoOrbit}
      autoRotateSpeed={0.65}
      minDistance={1.1}
      maxDistance={9.5}
      maxPolarAngle={Math.PI / 2 - 0.04}
      minPolarAngle={0.2}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
}

interface GamingRoomSceneProps {
  lightingMode: LightingMode;
  presetId: CameraPresetId;
  monitorsOn: boolean;
  fanSpeed: FanSpeedMode;
  roomLightsOn: boolean;
  autoOrbit: boolean;
  onToggleMonitors: () => void;
  onCycleFanSpeed: () => void;
  onInteract: (label: string) => void;
}

export function GamingRoomScene({
  lightingMode,
  presetId,
  monitorsOn,
  fanSpeed,
  roomLightsOn,
  autoOrbit,
  onToggleMonitors,
  onCycleFanSpeed,
  onInteract,
}: GamingRoomSceneProps) {
  const palette = LIGHTING_PALETTES[lightingMode];

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [4.6, 3.1, 4.8], fov: 45, near: 0.1, far: 40 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      className="w-full h-full"
    >
      <color attach="background" args={[palette.fogColor]} />
      <fog attach="fog" args={[palette.fogColor, 6, 16]} />

      {/* Ambient & Fill Lighting */}
      <ambientLight intensity={roomLightsOn ? palette.ambientIntensity : 0.08} />
      <hemisphereLight
        args={["#1a2e22", "#040605", roomLightsOn ? 0.35 : 0.12]}
      />

      {/* Main Overhead Soft Key Light */}
      <spotLight
        position={[0.5, 3.6, 1.2]}
        angle={0.75}
        penumbra={0.8}
        intensity={roomLightsOn ? 14 : 3.5}
        color={roomLightsOn ? "#d1fae5" : palette.secondary}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />

      {/* Under-Desk Green Floor Wash */}
      <pointLight
        position={[0, 0.45, -1.2]}
        color={palette.primary}
        intensity={2.4}
        distance={3.6}
        decay={2}
      />

      {/* Hex Wall Ambient Wash */}
      <pointLight
        position={[-0.6, 2.2, -1.8]}
        color={palette.primary}
        intensity={1.9}
        distance={4.0}
        decay={2}
      />

      <RoomArchitecture
        palette={palette}
        lightingMode={lightingMode}
        roomLightsOn={roomLightsOn}
        onInteract={onInteract}
      />

      <BattleStation
        palette={palette}
        monitorsOn={monitorsOn}
        onToggleMonitors={onToggleMonitors}
        onInteract={onInteract}
      />

      <PCTower
        palette={palette}
        fanSpeed={fanSpeed}
        onCycleFanSpeed={onCycleFanSpeed}
        onInteract={onInteract}
      />

      <RoomProps palette={palette} onInteract={onInteract} />

      <MiniPetRobot palette={palette} onInteract={onInteract} />

      <CameraRig presetId={presetId} autoOrbit={autoOrbit} />
    </Canvas>
  );
}
