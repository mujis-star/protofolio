"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FanSpeedMode, ThemePalette } from "./types";
import { Targetable3D } from "./targetable-3d";

interface PCTowerProps {
  palette: ThemePalette;
  fanSpeed: FanSpeedMode;
  onCycleFanSpeed: () => void;
  onInteract?: (label: string) => void;
}

export function PCTower({
  palette,
  fanSpeed,
  onCycleFanSpeed,
  onInteract,
}: PCTowerProps) {
  const fanRefs = useRef<(THREE.Group | null)[]>([]);

  const speedMultiplier =
    fanSpeed === "overclock" ? 18 : fanSpeed === "gaming" ? 10 : 3.5;

  useFrame((_, delta) => {
    fanRefs.current.forEach((fan) => {
      if (fan) {
        fan.rotation.z -= delta * speedMultiplier;
      }
    });
  });

  return (
    <Targetable3D
      label="PC TOWER"
      meta={`COOLING: ${fanSpeed.toUpperCase()} · CLICK CYCLE`}
      status="ONLINE"
    >
    <group
      position={[1.12, 0.785, -1.25]}
      rotation={[0, -0.18, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onCycleFanSpeed();
        onInteract?.(`PC Cooling — ${fanSpeed.toUpperCase()}`);
      }}
    >
      {/* Main Chassis Frame */}
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.52, 0.48]} />
        <meshStandardMaterial color="#0b0d0f" roughness={0.45} metalness={0.75} />
      </mesh>

      {/* Tempered Glass Left Side Panel */}
      <mesh position={[-0.122, 0.27, 0]}>
        <boxGeometry args={[0.008, 0.46, 0.43]} />
        <meshPhysicalMaterial
          color="#0a140e"
          transparent
          opacity={0.32}
          roughness={0.08}
          metalness={0.2}
          reflectivity={0.9}
        />
      </mesh>

      {/* PSU Shroud at Bottom */}
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[0.22, 0.11, 0.45]} />
        <meshStandardMaterial color="#07090a" roughness={0.6} metalness={0.5} />
      </mesh>

      {/* Motherboard Backplate */}
      <mesh position={[0.07, 0.3, -0.04]}>
        <boxGeometry args={[0.02, 0.3, 0.28]} />
        <meshStandardMaterial color="#111518" roughness={0.6} metalness={0.4} />
      </mesh>

      {/* 4x RGB RAM Sticks */}
      {[-0.02, -0.005, 0.01, 0.025].map((rz, i) => (
        <mesh key={i} position={[0.03, 0.35, -0.08 + rz]}>
          <boxGeometry args={[0.03, 0.09, 0.008]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity * 0.95}
          />
        </mesh>
      ))}

      {/* CPU Waterblock */}
      <mesh position={[0.03, 0.34, -0.01]}>
        <boxGeometry args={[0.04, 0.065, 0.065]} />
        <meshStandardMaterial color="#14181c" roughness={0.3} metalness={0.8} />
      </mesh>
      <mesh position={[0.009, 0.34, -0.01]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.02, 0.004, 8, 20]} />
        <meshStandardMaterial
          color={palette.primary}
          emissive={palette.primary}
          emissiveIntensity={palette.neonIntensity * 1.2}
        />
      </mesh>

      {/* Hardline Liquid Cooling Tubes (Green Coolant) */}
      <mesh position={[0.01, 0.41, 0.05]} rotation={[0.4, 0, 0]}>
        <cylinderGeometry args={[0.007, 0.007, 0.16, 10]} />
        <meshStandardMaterial
          color={palette.accent}
          emissive={palette.primary}
          emissiveIntensity={palette.neonIntensity * 0.8}
        />
      </mesh>
      <mesh position={[0.01, 0.28, 0.08]} rotation={[-0.35, 0, 0]}>
        <cylinderGeometry args={[0.007, 0.007, 0.15, 10]} />
        <meshStandardMaterial
          color={palette.accent}
          emissive={palette.primary}
          emissiveIntensity={palette.neonIntensity * 0.8}
        />
      </mesh>

      {/* Triple-Fan Flagship GPU */}
      <group position={[0.01, 0.21, -0.02]}>
        <mesh castShadow>
          <boxGeometry args={[0.12, 0.05, 0.28]} />
          <meshStandardMaterial color="#15191d" roughness={0.35} metalness={0.8} />
        </mesh>
        {/* GPU Side RGB Strip */}
        <mesh position={[-0.061, 0.01, 0]}>
          <boxGeometry args={[0.004, 0.01, 0.24]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity * 1.1}
          />
        </mesh>
      </group>

      {/* 3x Front Intake Spinning RGB Fans */}
      {[0.15, 0.28, 0.41].map((fy, idx) => (
        <group key={idx} position={[0, fy, 0.232]}>
          {/* Fan LED Ring */}
          <mesh>
            <torusGeometry args={[0.056, 0.005, 10, 24]} />
            <meshStandardMaterial
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity}
            />
          </mesh>
          {/* Spinning Blades */}
          <group
            ref={(el) => {
              fanRefs.current[idx] = el;
            }}
          >
            {[0, 1, 2, 3, 4].map((b) => (
              <mesh key={b} rotation={[0, 0, (b * Math.PI * 2) / 5]}>
                <boxGeometry args={[0.014, 0.092, 0.005]} />
                <meshStandardMaterial color="#1e2428" roughness={0.4} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* Interior PC Glow */}
      <pointLight
        position={[-0.05, 0.28, 0]}
        color={palette.primary}
        intensity={1.3}
        distance={1.6}
      />
    </group>
    </Targetable3D>
  );
}
