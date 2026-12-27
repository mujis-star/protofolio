"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { ThemePalette } from "./types";
import { Targetable3D } from "./targetable-3d";

interface MiniPetRobotProps {
  palette: ThemePalette;
  onInteract?: (label: string) => void;
}

type PetMood = "roam" | "wave" | "spin" | "hop";

// Safe runway along the open front edge of the desk (y = 0.785)
const DESK_SURFACE_Y = 0.785;
const PET_SCALE = 0.17;
const PET_BASE_Y = 0.207;

const WAYPOINTS: [number, number][] = [
  [0.52, -0.94],
  [0.56, -1.04],
  [0.50, -0.89],
  [0.58, -0.95],
];

/**
 * Glossy obsidian & neon-green mini pet robot that roams the gaming room floor,
 * blinks, tilts its head curiously, and performs playful tricks when clicked.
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

  const [mood, setMood] = useState<PetMood>("roam");
  const moodTimerRef = useRef(0);
  const waypointIdxRef = useRef(0);
  const pauseTimerRef = useRef(1.2);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (!petRef.current || !bodyRef.current) return;

    // Handle trick timer returning to roam
    if (mood !== "roam") {
      moodTimerRef.current -= dt;
      if (moodTimerRef.current <= 0) {
        setMood("roam");
      }
    }

    let isWalking = false;

    if (mood === "roam") {
      if (pauseTimerRef.current > 0) {
        pauseTimerRef.current -= dt;
      } else {
        const [tx, tz] = WAYPOINTS[waypointIdxRef.current];
        const dx = tx - petRef.current.position.x;
        const dz = tz - petRef.current.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.06) {
          waypointIdxRef.current = (waypointIdxRef.current + 1) % WAYPOINTS.length;
          pauseTimerRef.current = 1.8 + (waypointIdxRef.current % 3) * 0.8;
        } else {
          isWalking = true;
          const speed = 0.18;
          petRef.current.position.x += (dx / dist) * speed * dt;
          petRef.current.position.z += (dz / dist) * speed * dt;

          const targetAngle = Math.atan2(dx, dz);
          // Shortest-angle lerp
          let diff = targetAngle - petRef.current.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          petRef.current.rotation.y += diff * Math.min(1, dt * 6);
        }
      }

      bodyRef.current.position.y =
        PET_BASE_Y +
        (isWalking
          ? Math.abs(Math.sin(t * 9)) * 0.028
          : Math.sin(t * 2.2) * 0.015);
      bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, 0, dt * 6);
    } else if (mood === "spin") {
      bodyRef.current.rotation.y += dt * 10;
      bodyRef.current.position.y = PET_BASE_Y + Math.abs(Math.sin(t * 6)) * 0.11;
    } else if (mood === "hop") {
      bodyRef.current.position.y = PET_BASE_Y + Math.abs(Math.sin(t * 8)) * 0.16;
      bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, 0, dt * 6);
    } else if (mood === "wave") {
      bodyRef.current.position.y = PET_BASE_Y + Math.sin(t * 3) * 0.02;
      bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, 0, dt * 6);
    }

    // Curious head tilt & scan
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 1.1) * 0.22;
      headRef.current.rotation.z = mood === "wave" ? 0.12 : Math.sin(t * 0.7) * 0.06;
    }

    // Arms animation
    if (rightArmRef.current) {
      const targetZ =
        mood === "wave"
          ? 2.25 + Math.sin(t * 9) * 0.28
          : mood === "hop"
            ? 2.4
            : 0.16 + Math.sin(t * 1.4) * 0.04;
      const targetX = isWalking ? Math.sin(t * 9) * 0.45 : mood === "wave" ? -0.2 : 0;
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, targetZ, dt * 8);
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, targetX, dt * 8);
    }

    if (leftArmRef.current) {
      const targetZ = mood === "hop" ? -2.4 : -0.16 - Math.sin(t * 1.4) * 0.04;
      const targetX = isWalking ? -Math.sin(t * 9) * 0.45 : 0;
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, targetZ, dt * 8);
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, targetX, dt * 8);
    }

    // Legs animation
    const legSwing = isWalking ? Math.sin(t * 9) * 0.5 : 0;
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, legSwing, dt * 10);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -legSwing, dt * 10);
    }

    // Core pulse
    if (coreMatRef.current) {
      coreMatRef.current.emissiveIntensity =
        (mood === "roam" ? 1.8 : 2.8) + Math.sin(t * 4) * 0.4;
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
    const tricks: PetMood[] = ["wave", "spin", "hop"];
    const nextTrick = tricks[Math.floor(Math.random() * tricks.length)];
    setMood(nextTrick);
    moodTimerRef.current = 2.1;
    const labelMap: Record<PetMood, string> = {
      roam: "Mini-Bot — Roaming",
      wave: "Mini-Bot — Happy Wave!",
      spin: "Mini-Bot — 360° Spin!",
      hop: "Mini-Bot — Excited Hop!",
    };
    onInteract?.(labelMap[nextTrick]);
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

  // Scale 0.25 puts feet cleanly around y = 0 when inner group sits at y = 0.295
  return (
    <Targetable3D
      label="MINI LAB-BOT"
      meta="COMPANION UNIT · CLICK INTERACT"
      status="ACTIVE"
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
            <RoundedBox args={[0.68, 0.72, 0.62]} radius={0.28} smoothness={5} castShadow>
              <meshPhysicalMaterial {...chassisMatProps} />
            </RoundedBox>
            <RoundedBox args={[0.58, 0.42, 0.14]} radius={0.11} smoothness={4} position={[0, 0.02, 0.24]}>
              <meshStandardMaterial {...jointMatProps} roughness={0.35} />
            </RoundedBox>
            <RoundedBox args={[0.51, 0.35, 0.04]} radius={0.085} smoothness={4} position={[0, 0.02, 0.305]}>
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
            <RoundedBox args={[0.92, 0.94, 0.52]} radius={0.22} smoothness={5} position={[0, 0.12, 0]} castShadow>
              <meshPhysicalMaterial {...chassisMatProps} />
            </RoundedBox>
            <RoundedBox args={[0.66, 0.58, 0.1]} radius={0.12} smoothness={4} position={[0, 0.2, 0.23]}>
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
            <RoundedBox args={[0.64, 0.22, 0.38]} radius={0.08} smoothness={3}>
              <meshStandardMaterial {...jointMatProps} />
            </RoundedBox>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.09, 0.09, 0.72, 20]} />
              <meshStandardMaterial {...jointMatProps} roughness={0.35} />
            </mesh>
          </group>

          {/* Right Arm */}
          <group ref={rightArmRef} position={[0.61, 0.42, 0]}>
            <mesh>
              <sphereGeometry args={[0.16, 22, 22]} />
              <meshStandardMaterial {...jointMatProps} />
            </mesh>
            <RoundedBox args={[0.23, 0.28, 0.23]} radius={0.08} smoothness={4} position={[0.04, -0.18, 0]}>
              <meshPhysicalMaterial {...chassisMatProps} />
            </RoundedBox>
            <mesh position={[0.04, -0.35, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.095, 0.095, 0.21, 18]} />
              <meshStandardMaterial {...jointMatProps} />
            </mesh>
            <RoundedBox args={[0.21, 0.27, 0.21]} radius={0.08} smoothness={4} position={[0.04, -0.51, 0]}>
              <meshPhysicalMaterial {...chassisMatProps} />
            </RoundedBox>
            <mesh position={[0.04, -0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.095, 0.01, 10, 24]} />
              <meshStandardMaterial {...accentTrimMatProps} emissiveIntensity={2.0} />
            </mesh>
            <mesh position={[0.04, -0.71, 0]}>
              <sphereGeometry args={[0.105, 18, 18]} />
              <meshPhysicalMaterial {...chassisMatProps} />
            </mesh>
          </group>

          {/* Left Arm */}
          <group ref={leftArmRef} position={[-0.61, 0.42, 0]}>
            <mesh>
              <sphereGeometry args={[0.16, 22, 22]} />
              <meshStandardMaterial {...jointMatProps} />
            </mesh>
            <RoundedBox args={[0.23, 0.28, 0.23]} radius={0.08} smoothness={4} position={[-0.04, -0.18, 0]}>
              <meshPhysicalMaterial {...chassisMatProps} />
            </RoundedBox>
            <mesh position={[-0.04, -0.35, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.095, 0.095, 0.21, 18]} />
              <meshStandardMaterial {...jointMatProps} />
            </mesh>
            <RoundedBox args={[0.21, 0.27, 0.21]} radius={0.08} smoothness={4} position={[-0.04, -0.51, 0]}>
              <meshPhysicalMaterial {...chassisMatProps} />
            </RoundedBox>
            <mesh position={[-0.04, -0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.095, 0.01, 10, 24]} />
              <meshStandardMaterial {...accentTrimMatProps} emissiveIntensity={2.0} />
            </mesh>
            <mesh position={[-0.04, -0.71, 0]}>
              <sphereGeometry args={[0.105, 18, 18]} />
              <meshPhysicalMaterial {...chassisMatProps} />
            </mesh>
          </group>

          {/* Articulated Legs */}
          {[
            { ref: leftLegRef, x: -0.22 },
            { ref: rightLegRef, x: 0.22 },
          ].map(({ ref, x }) => (
            <group key={x} ref={ref} position={[x, -0.54, 0]}>
              <RoundedBox args={[0.27, 0.27, 0.29]} radius={0.09} smoothness={4} position={[0, -0.14, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <mesh position={[0, -0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.1, 0.1, 0.24, 18]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <RoundedBox args={[0.25, 0.24, 0.27]} radius={0.08} smoothness={4} position={[0, -0.45, 0]}>
                <meshPhysicalMaterial {...chassisMatProps} />
              </RoundedBox>
              <RoundedBox args={[0.26, 0.1, 0.34]} radius={0.045} smoothness={3} position={[0, -0.59, 0.04]} castShadow>
                <meshStandardMaterial {...jointMatProps} />
              </RoundedBox>
            </group>
          ))}
        </group>
      </group>
    </group>
    </Targetable3D>
  );
}
