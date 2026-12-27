"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { LightingMode, ThemePalette } from "./types";
import { Targetable3D } from "./targetable-3d";

interface RoomArchitectureProps {
  palette: ThemePalette;
  lightingMode: LightingMode;
  roomLightsOn: boolean;
  onInteract?: (label: string) => void;
}

const HEX_POSITIONS: [number, number, number][] = [
  [-1.88, 2.06, -2.38],
  [-1.55, 2.25, -2.38],
  [-1.55, 1.87, -2.38],
  [-1.22, 2.44, -2.38],
  [-1.22, 2.06, -2.38],
  [-0.89, 2.25, -2.38],
  [-0.89, 1.87, -2.38],
  [-0.56, 2.44, -2.38],
  [-0.56, 2.06, -2.38],
  [-0.23, 2.25, -2.38],
  [-0.23, 1.87, -2.38],
  [0.10, 2.44, -2.38],
  [0.10, 2.06, -2.38],
  [0.43, 2.25, -2.38],
  [0.43, 1.87, -2.38],
  [0.76, 2.44, -2.38],
  [0.76, 2.06, -2.38],
  [1.09, 2.25, -2.38],
];

const BACK_WALL_BULBS: number[] = [-2.2, -1.1, 0, 1.1, 2.2];
const LEFT_WALL_BULBS: number[] = [-1.45, 0.75];

export function RoomArchitecture({
  palette,
  lightingMode,
  roomLightsOn,
  onInteract,
}: RoomArchitectureProps) {
  const hexRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const cornerLampRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const clockTimeRef = useRef(0);
  const [rippleTime, setRippleTime] = useState<number>(-10);

  // Subtle floor grid texture
  const floorTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#07090b";
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "#121815";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    return tex;
  }, []);

  // Floating cyber dust particles
  const particlePositions = useMemo(() => {
    const count = 140;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 6.5;
      pos[i * 3 + 1] = 0.2 + Math.random() * 3.1;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 5.0;
    }
    return pos;
  }, []);

  // Acoustic foam panel coordinates on back wall
  const acousticPanels = useMemo(() => {
    const items: [number, number, number][] = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        items.push([-2.4 + col * 0.34, 0.95 + row * 0.34, -2.42]);
      }
    }
    return items;
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    clockTimeRef.current = t;

    // Animate hex wall panels
    hexRefs.current.forEach((mat, idx) => {
      if (!mat) return;
      const base = lightingMode === "matrix" ? 1.8 : 1.3;
      const wave = Math.sin(t * 2.2 + idx * 0.55) * 0.45;
      const rippleAge = t - rippleTime;
      const rippleBoost =
        rippleAge >= 0 && rippleAge < 2.5
          ? Math.max(0, Math.sin(rippleAge * 6 - idx * 0.35)) * 2.2
          : 0;
      mat.emissiveIntensity = Math.max(0.4, (base + wave + rippleBoost) * (palette.neonIntensity / 2.2));
    });

    if (cornerLampRef.current) {
      cornerLampRef.current.emissiveIntensity =
        palette.neonIntensity * (0.9 + 0.1 * Math.sin(t * 1.5));
    }

    if (particlesRef.current) {
      particlesRef.current.rotation.y = t * 0.02;
    }
  });

  const handleHexClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setRippleTime(clockTimeRef.current);
    onInteract?.("Hex Light Array — Pulse Triggered");
  };

  return (
    <group>
      {/* Matte Obsidian Reflective Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial
          map={floorTexture}
          color="#0a0d0c"
          roughness={0.28}
          metalness={0.55}
        />
      </mesh>

      {/* Gaming Chair Rug with Green Trim */}
      <group position={[0, 0.008, 0.35]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[1.35, 6]} />
          <meshStandardMaterial color="#0b0e0d" roughness={0.9} metalness={0.1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
          <ringGeometry args={[1.3, 1.35, 6]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity * 0.7}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Back Wall */}
      <mesh position={[0, 2.0, -2.5]} receiveShadow>
        <boxGeometry args={[8.5, 4.0, 0.15]} />
        <meshStandardMaterial color="#090b0c" roughness={0.82} metalness={0.15} />
      </mesh>

      {/* Left Wall */}
      <mesh position={[-3.6, 2.0, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7.0, 4.0, 0.15]} />
        <meshStandardMaterial color="#080a0b" roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Ceiling Soffit */}
      <mesh position={[0, 3.85, -0.2]}>
        <boxGeometry args={[8.5, 0.18, 6.5]} />
        <meshStandardMaterial color="#060809" roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Ceiling Recessed Green LED Perimeter Strips */}
      <mesh position={[0, 3.74, -2.35]}>
        <boxGeometry args={[7.2, 0.03, 0.04]} />
        <meshStandardMaterial
          color={palette.primary}
          emissive={palette.primary}
          emissiveIntensity={palette.neonIntensity}
        />
      </mesh>
      <mesh position={[-3.45, 3.74, 0]}>
        <boxGeometry args={[0.04, 0.03, 5.2]} />
        <meshStandardMaterial
          color={palette.primary}
          emissive={palette.primary}
          emissiveIntensity={palette.neonIntensity * 0.85}
        />
      </mesh>

      {/* Floor Baseboard Neon Trim */}
      <mesh position={[0, 0.04, -2.41]}>
        <boxGeometry args={[7.8, 0.03, 0.02]} />
        <meshStandardMaterial
          color={palette.secondary}
          emissive={palette.secondary}
          emissiveIntensity={palette.neonIntensity * 0.6}
        />
      </mesh>

      {/* Acoustic Foam Panels (Back Wall Left Side) */}
      <group>
        {acousticPanels.map((pos, i) => (
          <mesh key={i} position={pos} castShadow receiveShadow>
            <boxGeometry args={[0.3, 0.3, 0.05]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? "#101315" : "#0c0f11"}
              roughness={0.95}
              metalness={0.05}
            />
          </mesh>
        ))}
        {/* Frame border around acoustic grid */}
        <mesh position={[-1.72, 1.46, -2.41]}>
          <boxGeometry args={[1.76, 1.42, 0.02]} />
          <meshStandardMaterial color="#050708" roughness={0.6} />
        </mesh>
      </group>

      {/* Interactive Hexagonal Nanoleaf Wall Array */}
      <Targetable3D
        label="HEX LIGHT ARRAY"
        meta="NANOLEAF GRID · CLICK PULSE"
        status="ONLINE"
      >
      <group onClick={handleHexClick}>
        {HEX_POSITIONS.map((pos, idx) => (
          <mesh key={idx} position={pos} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.175, 0.175, 0.03, 6]} />
            <meshStandardMaterial
              ref={(el) => {
                hexRefs.current[idx] = el;
              }}
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity}
              roughness={0.2}
              metalness={0.1}
            />
          </mesh>
        ))}
      </group>
      </Targetable3D>

      {/* Left Wall Slatted Cyber Window */}
      <group position={[-3.51, 1.85, -0.35]} rotation={[0, Math.PI / 2, 0]}>
        {/* Window Backlight */}
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[1.9, 1.4]} />
          <meshStandardMaterial
            color="#04190d"
            emissive={palette.secondary}
            emissiveIntensity={roomLightsOn ? 0.65 : 0.35}
          />
        </mesh>
        {/* Dark Window Frame */}
        <mesh position={[0, 0.72, 0.02]}>
          <boxGeometry args={[2.0, 0.06, 0.08]} />
          <meshStandardMaterial color="#0c0e10" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, -0.72, 0.02]}>
          <boxGeometry args={[2.0, 0.06, 0.08]} />
          <meshStandardMaterial color="#0c0e10" roughness={0.4} metalness={0.7} />
        </mesh>
        {/* Horizontal Slats */}
        {Array.from({ length: 9 }).map((_, idx) => (
          <mesh key={idx} position={[0, -0.56 + idx * 0.14, 0.01]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[1.88, 0.035, 0.02]} />
            <meshStandardMaterial color="#111517" roughness={0.5} metalness={0.6} />
          </mesh>
        ))}
      </group>

      {/* Back Wall Glowing Sconce Bulbs (5 fixtures) */}
      <group>
        {BACK_WALL_BULBS.map((bx, idx) => (
          <group key={bx} position={[bx, 3.22, -2.38]}>
            {/* Anodized wall socket plate */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.085, 0.095, 0.04, 20]} />
              <meshStandardMaterial color="#111519" roughness={0.35} metalness={0.85} />
            </mesh>
            {/* Glowing bulb globe */}
            <mesh position={[0, -0.02, 0.08]}>
              <sphereGeometry args={[0.072, 20, 20]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? palette.primary : palette.accent}
                emissive={idx % 2 === 0 ? palette.primary : palette.accent}
                emissiveIntensity={roomLightsOn ? palette.neonIntensity * 1.15 : 0.75}
                toneMapped={false}
              />
            </mesh>
            {/* Subtle halo ring */}
            <mesh position={[0, -0.02, 0.025]}>
              <ringGeometry args={[0.09, 0.115, 24]} />
              <meshBasicMaterial
                color={palette.primary}
                transparent
                opacity={roomLightsOn ? 0.35 : 0.18}
              />
            </mesh>
            {idx % 2 === 0 && (
              <pointLight
                position={[0, -0.05, 0.35]}
                color={palette.primary}
                intensity={roomLightsOn ? 1.5 : 0.7}
                distance={3.6}
                decay={2}
              />
            )}
          </group>
        ))}
      </group>

      {/* Vertical Flanking LED Light Bars on Back Wall */}
      {[-2.68, 2.28].map((lx) => (
        <group key={lx} position={[lx, 1.72, -2.41]}>
          <mesh>
            <boxGeometry args={[0.07, 1.78, 0.04]} />
            <meshStandardMaterial color="#0e1216" roughness={0.4} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.026]}>
            <boxGeometry args={[0.028, 1.66, 0.015]} />
            <meshStandardMaterial
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={roomLightsOn ? palette.neonIntensity * 1.05 : 0.65}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Left Wall Glowing Sconce Bulbs */}
      <group>
        {LEFT_WALL_BULBS.map((bz) => (
          <group key={bz} position={[-3.5, 2.86, bz]} rotation={[0, Math.PI / 2, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.078, 0.088, 0.04, 20]} />
              <meshStandardMaterial color="#111519" roughness={0.35} metalness={0.85} />
            </mesh>
            <mesh position={[0, 0, 0.075]}>
              <sphereGeometry args={[0.068, 18, 18]} />
              <meshStandardMaterial
                color={palette.accent}
                emissive={palette.accent}
                emissiveIntensity={roomLightsOn ? palette.neonIntensity : 0.6}
                toneMapped={false}
              />
            </mesh>
            <pointLight
              position={[0, 0, 0.35]}
              color={palette.primary}
              intensity={roomLightsOn ? 1.1 : 0.5}
              distance={3.2}
              decay={2}
            />
          </group>
        ))}
      </group>

      {/* Corner Vertical RGB Floor Lamp */}
      <group position={[-3.15, 0, -2.15]}>
        <mesh position={[0, 0.03, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.2, 0.06, 24]} />
          <meshStandardMaterial color="#0c0f11" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 1.15, 0]}>
          <cylinderGeometry args={[0.028, 0.028, 2.2, 16]} />
          <meshStandardMaterial
            ref={cornerLampRef}
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity}
          />
        </mesh>
        <pointLight
          position={[0.25, 1.3, 0.25]}
          color={palette.primary}
          intensity={roomLightsOn ? 3.2 : 1.8}
          distance={6}
          decay={2}
        />
      </group>

      {/* Ambient Floating Cyber Dust Motes */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particlePositions.length / 3}
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.022}
          color={palette.accent}
          transparent
          opacity={0.45}
          sizeAttenuation
        />
      </points>
    </group>
  );
}
