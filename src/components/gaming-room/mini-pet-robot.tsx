"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { ThemePalette } from "./types";
import { Targetable3D } from "./targetable-3d";

interface MiniPetRobotProps {
  palette: ThemePalette;
  onInteract?: (label: string) => void;
}

export type DeskBotAction =
  | "roam"
  | "wave"
  | "spin"
  | "hop"
  | "dance"
  | "backflip"
  | "handstand";

// Safe runway on the open right front corner of the desk (clear of desk-mat seam)
const DESK_SURFACE_Y = 0.785;
const PET_SCALE = 0.17;
const PET_BASE_Y = 0.207;

const WAYPOINTS: [number, number][] = [
  [0.52, -0.94],
  [0.56, -1.04],
  [0.50, -0.89],
  [0.58, -0.95],
];

const ACTION_DURATION: Record<DeskBotAction, number> = {
  roam: 0,
  wave: 2.2,
  spin: 1.5,
  hop: 1.8,
  dance: 8.2, // Full Subject Three (Kemusan) routine + W pose hold
  backflip: 1.55,
  handstand: 2.9,
};

/**
 * Glossy obsidian & neon-green desk lab-bot with live AI chat trigger,
 * Subject Three dance choreography, backflips, handstands, waves, spins & roaming.
 */
export function MiniPetRobot({ palette, onInteract }: MiniPetRobotProps) {
  const petRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const [mood, setMood] = useState<DeskBotAction>("roam");
  const actionElapsedRef = useRef(0);
  const waypointIdxRef = useRef(0);
  const pauseTimerRef = useRef(1.4);

  // Listen for external commands dispatched from AI chat / action buttons
  useEffect(() => {
    const onCommand = (e: Event) => {
      const action = (e as CustomEvent<{ action?: DeskBotAction }>).detail?.action;
      if (!action) return;
      setMood(action);
      actionElapsedRef.current = 0;
    };
    window.addEventListener("deskbot:action", onCommand);
    return () => window.removeEventListener("deskbot:action", onCommand);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (!petRef.current || !bodyRef.current) return;

    const resetLimbs = (speed = 10) => {
      const k = Math.min(1, dt * speed);
      bodyRef.current!.rotation.x = THREE.MathUtils.lerp(bodyRef.current!.rotation.x, 0, k);
      bodyRef.current!.rotation.y = THREE.MathUtils.lerp(bodyRef.current!.rotation.y, 0, k);
      bodyRef.current!.rotation.z = THREE.MathUtils.lerp(bodyRef.current!.rotation.z, 0, k);
      headRef.current && (headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0, k));
      headRef.current && (headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, Math.sin(t * 1.1) * 0.22, k));
      headRef.current && (headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, Math.sin(t * 0.7) * 0.06, k));
      leftArmRef.current && (leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, k));
      leftArmRef.current && (leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.16 - Math.sin(t * 1.4) * 0.04, k));
      rightArmRef.current && (rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, k));
      rightArmRef.current && (rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.16 + Math.sin(t * 1.4) * 0.04, k));
      leftLegRef.current && (leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, k));
      leftLegRef.current && (leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, 0, k));
      rightLegRef.current && (rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, k));
      rightLegRef.current && (rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0, k));
    };

    if (mood !== "roam") {
      actionElapsedRef.current += dt;
      // Always face the camera/visitor when waving, dancing, flipping, or doing handstands!
      let diff = -0.22 - petRef.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      petRef.current.rotation.y += diff * Math.min(1, dt * 10);
      if (actionElapsedRef.current >= ACTION_DURATION[mood]) {
        setMood("roam");
        actionElapsedRef.current = 0;
        return;
      }
    }

    const e = actionElapsedRef.current;

    if (mood === "roam") {
      let isWalking = false;
      if (pauseTimerRef.current > 0) {
        pauseTimerRef.current -= dt;
      } else {
        const [tx, tz] = WAYPOINTS[waypointIdxRef.current];
        const dx = tx - petRef.current.position.x;
        const dz = tz - petRef.current.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.03) {
          waypointIdxRef.current = (waypointIdxRef.current + 1) % WAYPOINTS.length;
          pauseTimerRef.current = 2.4 + (waypointIdxRef.current % 2) * 1.2;
        } else {
          isWalking = true;
          const speed = 0.1;
          petRef.current.position.x += (dx / dist) * speed * dt;
          petRef.current.position.z += (dz / dist) * speed * dt;

          const targetAngle = THREE.MathUtils.clamp(
            Math.atan2(dx, Math.max(0.15, dz)),
            -0.55,
            0.35
          );
          let diff = targetAngle - petRef.current.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          petRef.current.rotation.y += diff * Math.min(1, dt * 6);
        }
      }

      // Always turn back toward the visitor when standing still
      if (!isWalking) {
        let diff = -0.22 - petRef.current.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        petRef.current.rotation.y += diff * Math.min(1, dt * 5);
      }

      bodyRef.current.position.y =
        PET_BASE_Y +
        (isWalking ? Math.abs(Math.sin(t * 9)) * 0.022 : Math.sin(t * 2.2) * 0.012);
      resetLimbs(8);
      if (isWalking) {
        const legSwing = Math.sin(t * 9) * 0.42;
        leftLegRef.current && (leftLegRef.current.rotation.x = legSwing);
        rightLegRef.current && (rightLegRef.current.rotation.x = -legSwing);
        leftArmRef.current && (leftArmRef.current.rotation.x = -legSwing * 0.9);
        rightArmRef.current && (rightArmRef.current.rotation.x = legSwing * 0.9);
      }
      if (coreMatRef.current) {
        coreMatRef.current.emissiveIntensity = 1.9 + Math.sin(t * 3.8) * 0.35;
      }
    } else if (mood === "wave") {
      bodyRef.current.position.y = PET_BASE_Y + Math.sin(t * 3) * 0.016;
      resetLimbs(10);
      headRef.current && (headRef.current.rotation.z = 0.14);
      rightArmRef.current && (rightArmRef.current.rotation.z = 2.25 + Math.sin(t * 10) * 0.3);
      rightArmRef.current && (rightArmRef.current.rotation.x = -0.2);
      coreMatRef.current && (coreMatRef.current.emissiveIntensity = 2.8);
    } else if (mood === "spin") {
      bodyRef.current.rotation.y = e * Math.PI * 2 * 1.4;
      bodyRef.current.position.y = PET_BASE_Y + Math.sin((e / ACTION_DURATION.spin) * Math.PI) * 0.18;
      leftArmRef.current && (leftArmRef.current.rotation.z = -1.2);
      rightArmRef.current && (rightArmRef.current.rotation.z = 1.2);
      coreMatRef.current && (coreMatRef.current.emissiveIntensity = 3.2);
    } else if (mood === "hop") {
      bodyRef.current.position.y = PET_BASE_Y + Math.abs(Math.sin(e * 8.5)) * 0.16;
      leftArmRef.current && (leftArmRef.current.rotation.z = -2.3);
      rightArmRef.current && (rightArmRef.current.rotation.z = 2.3);
      coreMatRef.current && (coreMatRef.current.emissiveIntensity = 3.0);
    } else if (mood === "dance") {
      // === SUBJECT THREE (KEMUSAN) 16-BEAT CHOREOGRAPHY + "W" FINISH POSE ===
      const beat = 0.23; // ~130 BPM half-beat
      const routineEnd = 16 * (beat * 2); // 7.36s
      const k = Math.min(1, dt * 14);

      if (e < routineEnd) {
        const beatIdx = Math.floor(e / (beat * 2));
        const phase = (e % (beat * 2)) / (beat * 2);
        const dir = beatIdx % 2 === 0 ? 1 : -1;
        const bounce = Math.sin(phase * Math.PI);

        // Low knee-drop bounce
        bodyRef.current.position.y = PET_BASE_Y - 0.032 + bounce * 0.034;

        // Torso twist & lean opposing knees
        bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, -dir * 0.2, k);
        bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, dir * 0.34, k);
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0.2, k);

        // Signature side-to-side knee swing
        leftLegRef.current && (leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, dir * 0.44, k));
        rightLegRef.current && (rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, dir * 0.44, k));
        leftLegRef.current && (leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0.26, k));
        rightLegRef.current && (rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0.26, k));

        // Aggressive head bob
        headRef.current && (headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, -dir * 0.38, k));
        headRef.current && (headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, dir * 0.2, k));
        headRef.current && (headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0.16, k));

        // Alternating diagonal arm flicks
        if (dir === 1) {
          leftArmRef.current && (leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -1.25, k));
          leftArmRef.current && (leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.38, k));
          rightArmRef.current && (rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.92, k));
          rightArmRef.current && (rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.72, k));
        } else {
          rightArmRef.current && (rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 1.25, k));
          rightArmRef.current && (rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.38, k));
          leftArmRef.current && (leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.92, k));
          leftArmRef.current && (leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.72, k));
        }

        // Flash core on every beat swap
        if (coreMatRef.current) {
          coreMatRef.current.emissiveIntensity = 1.6 + (1 - phase) * 2.4;
        }
      } else {
        // Crisp Final "W" Victory Pose Hold!
        bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, PET_BASE_Y + 0.025, k);
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, k);
        bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, 0, k);
        bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, 0, k);
        leftLegRef.current && (leftLegRef.current.rotation.set(0, 0, 0));
        rightLegRef.current && (rightLegRef.current.rotation.set(0, 0, 0));
        headRef.current && (headRef.current.rotation.set(-0.08, 0, 0));
        leftArmRef.current && (leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -2.25, k));
        leftArmRef.current && (leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.15, k));
        rightArmRef.current && (rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 2.25, k));
        rightArmRef.current && (rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.15, k));
        if (coreMatRef.current) coreMatRef.current.emissiveIntensity = 3.5;
      }
    } else if (mood === "backflip") {
      // === AERIAL 360° BACKFLIP WITH CROUCH, TUCK & SUPERHERO LANDING ===
      if (e < 0.25) {
        // Anticipation crouch
        const p = e / 0.25;
        bodyRef.current.position.y = PET_BASE_Y - p * 0.055;
        bodyRef.current.rotation.x = p * 0.35;
        leftArmRef.current && (leftArmRef.current.rotation.x = p * 0.9);
        rightArmRef.current && (rightArmRef.current.rotation.x = p * 0.9);
        leftLegRef.current && (leftLegRef.current.rotation.x = -p * 0.45);
        rightLegRef.current && (rightLegRef.current.rotation.x = -p * 0.45);
      } else if (e < 1.15) {
        // Launch + 360° mid-air tucked rotation
        const p = (e - 0.25) / 0.9;
        const arc = Math.sin(p * Math.PI);
        bodyRef.current.position.y = PET_BASE_Y + arc * 0.36;
        bodyRef.current.rotation.x = -p * Math.PI * 2;
        const tuck = Math.sin(p * Math.PI);
        leftLegRef.current && (leftLegRef.current.rotation.x = -tuck * 1.1);
        rightLegRef.current && (rightLegRef.current.rotation.x = -tuck * 1.1);
        leftArmRef.current && (leftArmRef.current.rotation.x = -tuck * 1.2);
        rightArmRef.current && (rightArmRef.current.rotation.x = -tuck * 1.2);
        if (coreMatRef.current) coreMatRef.current.emissiveIntensity = 4.2;
      } else {
        // Damped superhero landing rebound
        const p = (e - 1.15) / 0.4;
        bodyRef.current.position.y = PET_BASE_Y - Math.sin(p * Math.PI) * 0.04;
        resetLimbs(14);
      }
    } else if (mood === "handstand") {
      // === INVERTED HANDSTAND + SCISSOR KICKS ===
      const k = Math.min(1, dt * 10);
      if (e < 0.55) {
        const p = e / 0.55;
        const ease = p * p * (3 - 2 * p);
        bodyRef.current.rotation.z = ease * Math.PI;
        bodyRef.current.position.y = PET_BASE_Y + ease * 0.14;
      } else if (e < 2.25) {
        bodyRef.current.rotation.z = Math.PI;
        bodyRef.current.position.y = PET_BASE_Y + 0.14 + Math.sin(e * 6) * 0.012;
        const kick = Math.sin((e - 0.55) * 9) * 0.52;
        leftLegRef.current && (leftLegRef.current.rotation.x = kick);
        rightLegRef.current && (rightLegRef.current.rotation.x = -kick);
        leftArmRef.current && (leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.1, k));
        rightArmRef.current && (rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.1, k));
        if (coreMatRef.current) coreMatRef.current.emissiveIntensity = 3.0;
      } else {
        const p = (e - 2.25) / 0.65;
        const ease = p * p * (3 - 2 * p);
        bodyRef.current.rotation.z = Math.PI + ease * Math.PI;
        bodyRef.current.position.y = PET_BASE_Y + (1 - ease) * 0.14;
      }
    }

    // Periodic blink
    const blinkCycle = t % 3.6;
    const eyeScaleY = blinkCycle > 3.45 ? 0.14 : 1.0;
    if (leftEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, eyeScaleY, dt * 18);
    }
    if (rightEyeRef.current) {
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, eyeScaleY, dt * 18);
    }
  });

  const handlePetClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setMood("wave");
    actionElapsedRef.current = 0;
    window.dispatchEvent(new CustomEvent("deskbot:chat", { detail: { open: true } }));
    onInteract?.("Mini-Bot AI Ready — Ask or pick a move!");
  };

  const chassisMatProps = {
    color: "#0b0f14",
    metalness: 0.85,
    roughness: 0.28,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
  };

  const jointMatProps = {
    color: "#222933",
    metalness: 0.9,
    roughness: 0.42,
  };

  const accentTrimMatProps = {
    color: palette.primary,
    emissive: palette.primary,
    emissiveIntensity: 2.2,
    toneMapped: false,
  };

  return (
    <Targetable3D
      label="MINI LAB-BOT"
      meta="AI · DANCE · BACKFLIP · CLICK TO CHAT"
      status="AI LIVE"
    >
      <group
        ref={petRef}
        position={[0.52, DESK_SURFACE_Y, -0.94]}
        rotation={[0, -0.25, 0]}
        onClick={handlePetClick}
      >
        {/* Subtle glowing under-pet desk ring */}
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.09, 0.112, 24]} />
          <meshBasicMaterial color={palette.primary} transparent opacity={0.4} />
        </mesh>

        <group ref={bodyRef} scale={PET_SCALE} position={[0, PET_BASE_Y, 0]}>
          <group position={[0, 0, 0]}>
            {/* Head */}
            <group ref={headRef} position={[0, 1.02, 0]}>
              <RoundedBox args={[0.68, 0.72, 0.62]} radius={0.28} smoothness={2} castShadow>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <RoundedBox args={[0.58, 0.42, 0.14]} radius={0.11} smoothness={2} position={[0, 0.02, 0.24]}>
                <meshStandardMaterial {...jointMatProps} roughness={0.35} />
              </RoundedBox>
              <RoundedBox args={[0.51, 0.35, 0.04]} radius={0.085} smoothness={2} position={[0, 0.02, 0.305]}>
                <meshStandardMaterial color="#050608" metalness={0.05} roughness={0.9} />
              </RoundedBox>
              {/* OLED Eyes */}
              <mesh ref={leftEyeRef} position={[-0.115, 0.055, 0.338]} scale={[1, 1, 0.28]}>
                <capsuleGeometry args={[0.042, 0.055, 10, 16]} />
                <meshBasicMaterial color={palette.accent} toneMapped={false} />
              </mesh>
              <mesh ref={rightEyeRef} position={[0.115, 0.055, 0.338]} scale={[1, 1, 0.28]}>
                <capsuleGeometry args={[0.042, 0.055, 10, 16]} />
                <meshBasicMaterial color={palette.accent} toneMapped={false} />
              </mesh>
              {/* OLED Smile Bar */}
              <mesh position={[0, -0.068, 0.338]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.28]}>
                <capsuleGeometry args={[0.014, 0.08, 6, 12]} />
                <meshBasicMaterial color={palette.secondary} toneMapped={false} />
              </mesh>
              {/* Side Ear Pods */}
              {[-0.36, 0.36].map((xPos) => (
                <group key={xPos} position={[xPos, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <mesh>
                    <cylinderGeometry args={[0.12, 0.12, 0.08, 20]} />
                    <meshStandardMaterial {...jointMatProps} />
                  </mesh>
                  <mesh position={[0, xPos < 0 ? 0.045 : -0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.082, 0.01, 10, 24]} />
                    <meshStandardMaterial {...accentTrimMatProps} emissiveIntensity={2.0} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Neck + Collar */}
            <group position={[0, 0.64, 0]}>
              <mesh>
                <cylinderGeometry args={[0.11, 0.13, 0.18, 20]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.165, 0.011, 10, 28]} />
                <meshStandardMaterial {...accentTrimMatProps} emissiveIntensity={2.0} />
              </mesh>
            </group>

            {/* Torso */}
            <group>
              <RoundedBox args={[0.92, 0.94, 0.52]} radius={0.22} smoothness={2} position={[0, 0.12, 0]} castShadow>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <RoundedBox args={[0.66, 0.58, 0.1]} radius={0.12} smoothness={2} position={[0, 0.2, 0.23]}>
                <meshPhysicalMaterial {...chassisMatProps} roughness={0.22} clearcoat={0.85} />
              </RoundedBox>
              <mesh position={[0, 0.23, 0.285]}>
                <torusGeometry args={[0.125, 0.018, 12, 28]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <mesh position={[0, 0.23, 0.29]}>
                <ringGeometry args={[0.068, 0.105, 28]} />
                <meshStandardMaterial
                  ref={coreMatRef}
                  color={palette.primary}
                  emissive={palette.primary}
                  emissiveIntensity={2.2}
                  toneMapped={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh position={[0, 0.23, 0.292]}>
                <circleGeometry args={[0.032, 20]} />
                <meshStandardMaterial {...accentTrimMatProps} emissiveIntensity={2.4} />
              </mesh>
            </group>

            {/* Waist */}
            <group position={[0, -0.44, 0]}>
              <RoundedBox args={[0.64, 0.22, 0.38]} radius={0.08} smoothness={2}>
                <meshStandardMaterial {...jointMatProps} />
              </RoundedBox>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.09, 0.09, 0.72, 20]} />
                <meshStandardMaterial {...jointMatProps} roughness={0.35} />
              </mesh>
            </group>

            {/* Left Arm */}
            <group ref={leftArmRef} position={[-0.6, 0.4, 0]}>
              <mesh>
                <sphereGeometry args={[0.135, 20, 20]} />
                <meshPhysicalMaterial {...chassisMatProps} />
              </mesh>
              <RoundedBox args={[0.17, 0.24, 0.17]} radius={0.07} smoothness={2} position={[0, -0.18, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <mesh position={[0, -0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.065, 0.065, 0.14, 16]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <RoundedBox args={[0.16, 0.26, 0.16]} radius={0.06} smoothness={2} position={[0, -0.48, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <mesh position={[0, -0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.085, 0.009, 10, 22]} />
                <meshStandardMaterial {...accentTrimMatProps} emissiveIntensity={1.9} />
              </mesh>
              <mesh position={[0, -0.66, 0]}>
                <sphereGeometry args={[0.09, 16, 16]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
            </group>

            {/* Right Arm */}
            <group ref={rightArmRef} position={[0.6, 0.4, 0]}>
              <mesh>
                <sphereGeometry args={[0.135, 20, 20]} />
                <meshPhysicalMaterial {...chassisMatProps} />
              </mesh>
              <RoundedBox args={[0.17, 0.24, 0.17]} radius={0.07} smoothness={2} position={[0, -0.18, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <mesh position={[0, -0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.065, 0.065, 0.14, 16]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <RoundedBox args={[0.16, 0.26, 0.16]} radius={0.06} smoothness={2} position={[0, -0.48, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <mesh position={[0, -0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.085, 0.009, 10, 22]} />
                <meshStandardMaterial {...accentTrimMatProps} emissiveIntensity={1.9} />
              </mesh>
              <mesh position={[0, -0.66, 0]}>
                <sphereGeometry args={[0.09, 16, 16]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
            </group>

            {/* Left Leg */}
            <group ref={leftLegRef} position={[-0.22, -0.48, 0]}>
              <RoundedBox args={[0.2, 0.28, 0.22]} radius={0.07} smoothness={2} position={[0, -0.16, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <mesh position={[0, -0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.075, 0.075, 0.16, 16]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <RoundedBox args={[0.21, 0.3, 0.24]} radius={0.07} smoothness={2} position={[0, -0.5, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <RoundedBox args={[0.24, 0.12, 0.36]} radius={0.055} smoothness={2} position={[0, -0.68, 0.05]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
            </group>

            {/* Right Leg */}
            <group ref={rightLegRef} position={[0.22, -0.48, 0]}>
              <RoundedBox args={[0.2, 0.28, 0.22]} radius={0.07} smoothness={2} position={[0, -0.16, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <mesh position={[0, -0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.075, 0.075, 0.16, 16]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <RoundedBox args={[0.21, 0.3, 0.24]} radius={0.07} smoothness={2} position={[0, -0.5, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <RoundedBox args={[0.24, 0.12, 0.36]} radius={0.055} smoothness={2} position={[0, -0.68, 0.05]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
            </group>
          </group>
        </group>
      </group>
    </Targetable3D>
  );
}
