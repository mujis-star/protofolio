"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ThemePalette } from "./types";
import { Targetable3D } from "./targetable-3d";

interface RoomPropsProps {
  palette: ThemePalette;
  onInteract?: (label: string) => void;
}

export function RoomProps({ palette, onInteract }: RoomPropsProps) {
  const chairRef = useRef<THREE.Group>(null);
  const [chairTargetRot, setChairTargetRot] = useState(0.28);

  useFrame((_, delta) => {
    if (chairRef.current) {
      chairRef.current.rotation.y = THREE.MathUtils.lerp(
        chairRef.current.rotation.y,
        chairTargetRot,
        Math.min(1, delta * 5)
      );
    }
  });

  const handleChairClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setChairTargetRot((prev) => (prev > 0 ? -0.35 : 0.28));
    onInteract?.("Pro Gaming Chair — Swiveled");
  };

  return (
    <group>
      {/* Ergonomic Black & Green Gaming Chair */}
      <Targetable3D
        label="GAMING CHAIR"
        meta="ERGONOMIC RIG · CLICK SWIVEL"
        status="READY"
      >
      <group
        ref={chairRef}
        position={[-0.12, 0, -0.35]}
        rotation={[0, 0.28, 0]}
        onClick={handleChairClick}
      >
        {/* 5-Star Caster Base */}
        {[0, 1, 2, 3, 4].map((i) => {
          const angle = (i * Math.PI * 2) / 5;
          return (
            <group key={i} rotation={[0, angle, 0]}>
              <mesh position={[0.17, 0.05, 0]} rotation={[0, 0, -0.12]} castShadow>
                <boxGeometry args={[0.34, 0.025, 0.04]} />
                <meshStandardMaterial color="#0e1113" roughness={0.4} metalness={0.8} />
              </mesh>
              <mesh position={[0.32, 0.025, 0]} castShadow>
                <cylinderGeometry args={[0.025, 0.025, 0.022, 12]} />
                <meshStandardMaterial color="#15181b" roughness={0.5} />
              </mesh>
            </group>
          );
        })}

        {/* Hydraulic Gas Lift Cylinder */}
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.032, 0.34, 16]} />
          <meshStandardMaterial color="#090b0d" roughness={0.3} metalness={0.85} />
        </mesh>

        {/* Contoured Seat Cushion */}
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.08, 0.5]} />
          <meshStandardMaterial color="#0b0d0f" roughness={0.7} />
        </mesh>
        {/* Green Seat Side Bolsters */}
        {[-0.25, 0.25].map((bx, i) => (
          <mesh key={i} position={[bx, 0.46, 0]} castShadow>
            <boxGeometry args={[0.05, 0.07, 0.46]} />
            <meshStandardMaterial color={palette.secondary} roughness={0.5} />
          </mesh>
        ))}

        {/* High Backrest */}
        <group position={[0, 0.88, 0.23]} rotation={[0.1, 0, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.48, 0.82, 0.08]} />
            <meshStandardMaterial color="#0b0d0f" roughness={0.7} />
          </mesh>
          {/* Green Vertical Accent Strips */}
          {[-0.21, 0.21].map((sx, i) => (
            <mesh key={i} position={[sx, 0, -0.02]}>
              <boxGeometry args={[0.055, 0.78, 0.05]} />
              <meshStandardMaterial color={palette.secondary} roughness={0.45} />
            </mesh>
          ))}
          {/* Lumbar Cushion */}
          <mesh position={[0, -0.22, -0.06]} castShadow>
            <boxGeometry args={[0.3, 0.14, 0.06]} />
            <meshStandardMaterial color="#121619" roughness={0.75} />
          </mesh>
          {/* Headrest Pillow */}
          <mesh position={[0, 0.3, -0.06]} castShadow>
            <boxGeometry args={[0.26, 0.14, 0.06]} />
            <meshStandardMaterial color="#121619" roughness={0.75} />
          </mesh>
          {/* Glowing Green Chair Emblem */}
          <mesh position={[0, 0.22, 0.042]}>
            <boxGeometry args={[0.08, 0.025, 0.005]} />
            <meshStandardMaterial
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity * 0.8}
            />
          </mesh>
        </group>

        {/* 4D Armrests */}
        {[-0.31, 0.31].map((ax, i) => (
          <group key={i} position={[ax, 0.58, -0.02]}>
            <mesh position={[0, -0.08, 0.04]} castShadow>
              <boxGeometry args={[0.035, 0.18, 0.04]} />
              <meshStandardMaterial color="#0c0e10" roughness={0.4} metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.02, 0]} castShadow>
              <boxGeometry args={[0.075, 0.028, 0.24]} />
              <meshStandardMaterial color="#14181b" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
      </Targetable3D>

      {/* Mini Gaming Fridge / Beverage Cooler (Right of Desk) */}
      <group position={[1.88, 0, -1.35]} rotation={[0, -0.2, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.84, 0.54]} />
          <meshStandardMaterial color="#090b0d" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* Tinted Glass Door */}
        <mesh position={[0, 0.42, 0.275]}>
          <boxGeometry args={[0.46, 0.76, 0.015]} />
          <meshPhysicalMaterial
            color="#04150a"
            transparent
            opacity={0.45}
            roughness={0.1}
            metalness={0.2}
          />
        </mesh>
        {/* Interior Green Glow & Drink Cans */}
        <mesh position={[0, 0.74, 0.22]}>
          <boxGeometry args={[0.4, 0.015, 0.015]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity}
          />
        </mesh>
        {[-0.12, 0, 0.12].map((cx, i) => (
          <mesh key={i} position={[cx, 0.32, 0.14]}>
            <cylinderGeometry args={[0.032, 0.032, 0.12, 12]} />
            <meshStandardMaterial
              color={palette.secondary}
              roughness={0.25}
              metalness={0.85}
            />
          </mesh>
        ))}
      </group>

      {/* Floating Display Shelves (Back Wall Right) */}
      {[1.55, 2.05].map((sy, idx) => (
        <group key={idx} position={[1.55, sy, -2.32]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.035, 0.24]} />
            <meshStandardMaterial color="#0c0f11" roughness={0.4} metalness={0.5} />
          </mesh>
          {/* Under-shelf Green LED */}
          <mesh position={[0, -0.02, -0.09]}>
            <boxGeometry args={[1.0, 0.008, 0.01]} />
            <meshStandardMaterial
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity * 0.9}
            />
          </mesh>
          {idx === 0 ? (
            <>
              {/* Cyber Cube Collectible */}
              <mesh position={[-0.28, 0.11, 0]} rotation={[0.4, 0.6, 0]} castShadow>
                <boxGeometry args={[0.12, 0.12, 0.12]} />
                <meshStandardMaterial
                  color="#101518"
                  roughness={0.2}
                  metalness={0.9}
                />
              </mesh>
              {/* Glowing Trophy / Core */}
              <mesh position={[0.25, 0.12, 0]}>
                <octahedronGeometry args={[0.08, 0]} />
                <meshStandardMaterial
                  color={palette.primary}
                  emissive={palette.primary}
                  emissiveIntensity={palette.neonIntensity * 0.85}
                  wireframe
                />
              </mesh>
            </>
          ) : (
            <>
              {/* Matte Black Planter with Neon Succulent */}
              <group position={[-0.25, 0.07, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.06, 0.045, 0.1, 16]} />
                  <meshStandardMaterial color="#111416" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.08, 0]}>
                  <dodecahedronGeometry args={[0.055, 0]} />
                  <meshStandardMaterial color="#166534" roughness={0.6} />
                </mesh>
              </group>
              {/* Collectible Helmet / Bust Silhouette */}
              <mesh position={[0.22, 0.11, 0]} castShadow>
                <sphereGeometry args={[0.08, 16, 16]} />
                <meshStandardMaterial color="#13171a" roughness={0.3} metalness={0.8} />
              </mesh>
            </>
          )}
        </group>
      ))}

      {/* Wall-Mounted Gear Pegboard (Left Wall) */}
      <group position={[-3.48, 1.45, 1.35]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.95, 0.65, 0.03]} />
          <meshStandardMaterial color="#0d1012" roughness={0.65} metalness={0.4} />
        </mesh>
        {/* Pegboard Green Border */}
        <mesh position={[0, 0.33, 0.005]}>
          <boxGeometry args={[0.95, 0.012, 0.02]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity * 0.7}
          />
        </mesh>
        {/* Spare Gamepad Silhouette */}
        <group position={[-0.2, 0.08, 0.04]}>
          <mesh>
            <boxGeometry args={[0.16, 0.09, 0.03]} />
            <meshStandardMaterial color="#15191d" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.01, 0.018]}>
            <circleGeometry args={[0.015, 16]} />
            <meshStandardMaterial
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity}
            />
          </mesh>
        </group>
        {/* Coiled Cable */}
        <mesh position={[0.22, -0.05, 0.035]}>
          <torusGeometry args={[0.075, 0.01, 10, 24]} />
          <meshStandardMaterial color={palette.secondary} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
