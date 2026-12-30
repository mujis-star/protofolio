"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { FanSpeedMode, ThemePalette } from "./types";
import { Targetable3D } from "./targetable-3d";

interface PCTowerProps {
  palette: ThemePalette;
  fanSpeed: FanSpeedMode;
  onCycleFanSpeed: () => void;
  onInteract?: (label: string) => void;
}

interface FanUnitProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  palette: ThemePalette;
  registerSpinner: (el: THREE.Group | null) => void;
}

function InfinityFan({
  position,
  rotation = [0, 0, 0],
  radius = 0.056,
  palette,
  registerSpinner,
}: FanUnitProps) {
  return (
    <group position={position} rotation={rotation}>
      {/* Square beveled housing frame */}
      <mesh>
        <boxGeometry args={[radius * 2.18, radius * 2.18, 0.018]} />
        <meshStandardMaterial color="#0e1217" roughness={0.45} metalness={0.7} />
      </mesh>
      {/* Glowing infinity LED ring (front) */}
      <mesh position={[0, 0, 0.01]}>
        <torusGeometry args={[radius * 0.96, 0.0055, 10, 28]} />
        <meshStandardMaterial
          color={palette.primary}
          emissive={palette.primary}
          emissiveIntensity={palette.neonIntensity * 1.1}
          toneMapped={false}
        />
      </mesh>
      {/* Inner infinity ring */}
      <mesh position={[0, 0, 0.008]}>
        <torusGeometry args={[radius * 0.78, 0.0028, 8, 24]} />
        <meshStandardMaterial
          color={palette.accent}
          emissive={palette.accent}
          emissiveIntensity={palette.neonIntensity * 0.75}
          toneMapped={false}
        />
      </mesh>
      {/* Spinning blades + metallic center hub */}
      <group ref={registerSpinner}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.34, radius * 0.34, 0.016, 20]} />
          <meshStandardMaterial color="#363e4a" metalness={0.92} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0, 0.009]}>
          <circleGeometry args={[radius * 0.16, 18]} />
          <meshStandardMaterial
            color={palette.accent}
            emissive={palette.accent}
            emissiveIntensity={palette.neonIntensity * 1.1}
            toneMapped={false}
          />
        </mesh>
        {[0, 1, 2, 3, 4].map((b) => (
          <group key={b} rotation={[0, 0, (b * Math.PI * 2) / 5]}>
            <mesh position={[0, radius * 0.56, 0]} rotation={[0.38, 0.25, 0]}>
              <boxGeometry args={[radius * 0.32, radius * 0.56, 0.004]} />
              <meshStandardMaterial
                color="#1c232d"
                roughness={0.32}
                metalness={0.55}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Dual-chamber panoramic "fishtank" PC cabinet with wraparound tempered glass,
 * 8 spinning infinity-mirror fans, 360mm AIO radiator with curved braided hoses,
 * circular LCD pump block, 4 glowing RAM sticks, and triple-slot flagship GPU.
 */
export function PCTower({
  palette,
  fanSpeed,
  onCycleFanSpeed,
  onInteract,
}: PCTowerProps) {
  const fanRefs = useRef<(THREE.Group | null)[]>([]);
  const pumpRingRef = useRef<THREE.MeshStandardMaterial>(null);

  const speedMultiplier =
    fanSpeed === "overclock" ? 19 : fanSpeed === "gaming" ? 11 : 4;

  // Curved braided AIO cooler hoses sweeping from circular CPU pump to top-front radiator
  const { hose1Geo, hose2Geo } = useMemo(() => {
    const c1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.31, -0.02),
      new THREE.Vector3(-0.09, 0.33, 0.08),
      new THREE.Vector3(-0.08, 0.42, 0.16),
      new THREE.Vector3(-0.02, 0.49, 0.19),
    ]);
    const c2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.295, -0.045),
      new THREE.Vector3(-0.105, 0.31, 0.06),
      new THREE.Vector3(-0.095, 0.405, 0.145),
      new THREE.Vector3(-0.035, 0.49, 0.17),
    ]);
    return {
      hose1Geo: new THREE.TubeGeometry(c1, 24, 0.0095, 10, false),
      hose2Geo: new THREE.TubeGeometry(c2, 24, 0.0095, 10, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      hose1Geo.dispose();
      hose2Geo.dispose();
    };
  }, [hose1Geo, hose2Geo]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    fanRefs.current.forEach((fan) => {
      if (fan) {
        fan.rotation.z -= delta * speedMultiplier;
      }
    });
    if (pumpRingRef.current) {
      pumpRingRef.current.emissiveIntensity =
        palette.neonIntensity * (1.1 + 0.35 * Math.sin(t * 3.5));
    }
  });

  // Cabinet dimensions: dual-chamber panoramic mid-tower
  // X width: 0.30 (-0.15 glass left -> +0.15 solid right chamber)
  // Y height: 0.52 (sitting on 0.025 machined feet -> total ~0.545)
  // Z depth: 0.48 (-0.24 rear -> +0.24 glass front)
  const W = 0.3;
  const H = 0.52;
  const D = 0.48;
  const footH = 0.026;
  const bodyY = footH + H * 0.5;

  return (
    <Targetable3D
      label="PC CABINET // PANORAMIC"
      meta={`8× INFINITY FANS · ${fanSpeed.toUpperCase()} · CLICK CYCLE`}
      status="ONLINE"
    >
      <group
        position={[1.14, 0.785, -1.24]}
        rotation={[0, -0.44, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onCycleFanSpeed();
          onInteract?.(`PC Cooling — ${fanSpeed.toUpperCase()}`);
        }}
      >
        {/* 4 Machined Chassis Feet */}
        {[
          [-0.115, 0.19],
          [0.115, 0.19],
          [-0.115, -0.19],
          [0.115, -0.19],
        ].map(([fx, fz], i) => (
          <mesh key={i} position={[fx, footH * 0.5, fz]} castShadow>
            <boxGeometry args={[0.048, footH, 0.068]} />
            <meshStandardMaterial color="#171c22" metalness={0.85} roughness={0.28} />
          </mesh>
        ))}

        {/* Bottom Steel Base Plate (with brushed silver-graphite rim) */}
        <RoundedBox args={[W + 0.01, 0.026, D + 0.01]} radius={0.008} smoothness={2} position={[0, footH + 0.013, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#141920" metalness={0.85} roughness={0.3} />
        </RoundedBox>

        {/* Top Roof Plate */}
        <RoundedBox args={[W + 0.01, 0.026, D + 0.01]} radius={0.008} smoothness={2} position={[0, footH + H - 0.013, 0]} castShadow>
          <meshStandardMaterial color="#141920" metalness={0.85} roughness={0.28} />
        </RoundedBox>

        {/* Dedicated Hoverboard Charging Pad on PC Tower Rooftop (top surface y = footH + H + 0.004 = 0.550) */}
        <group position={[0, footH + H + 0.002, 0]}>
          <RoundedBox args={[0.24, 0.004, 0.36]} radius={0.002} smoothness={1}>
            <meshStandardMaterial color="#0b1015" roughness={0.45} metalness={0.65} />
          </RoundedBox>
          {/* Thin cyan-emerald perimeter dock indicator */}
          <mesh position={[0, 0.0024, 0.172]}>
            <boxGeometry args={[0.21, 0.001, 0.005]} />
            <meshBasicMaterial color="#2dd4bf" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.0024, -0.172]}>
            <boxGeometry args={[0.21, 0.001, 0.005]} />
            <meshBasicMaterial color="#2dd4bf" toneMapped={false} />
          </mesh>
          <mesh position={[0.106, 0.0024, 0]}>
            <boxGeometry args={[0.005, 0.001, 0.34]} />
            <meshBasicMaterial color="#2dd4bf" toneMapped={false} />
          </mesh>
          <mesh position={[-0.106, 0.0024, 0]}>
            <boxGeometry args={[0.005, 0.001, 0.34]} />
            <meshBasicMaterial color="#2dd4bf" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.0026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.056, 0.064, 28]} />
            <meshBasicMaterial color="#B7E34B" transparent opacity={0.45} toneMapped={false} />
          </mesh>
        </group>

        {/* Solid Right Dual-Chamber Panel (cable/PSU chamber) */}
        <mesh position={[W * 0.5 - 0.008, bodyY, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.018, H - 0.04, D - 0.01]} />
          <meshStandardMaterial color="#0d1116" metalness={0.78} roughness={0.38} />
        </mesh>

        {/* Brushed Front-Right Vertical I/O Pillar */}
        <mesh position={[0.105, bodyY, D * 0.5 - 0.012]} castShadow>
          <boxGeometry args={[0.092, H - 0.02, 0.026]} />
          <meshStandardMaterial color="#181e26" metalness={0.86} roughness={0.28} />
        </mesh>
        {/* Front I/O Power LED & USB Ports */}
        <mesh position={[0.105, 0.25, D * 0.5 + 0.002]}>
          <boxGeometry args={[0.006, 0.022, 0.003]} />
          <meshStandardMaterial
            color={palette.accent}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity * 1.4}
            toneMapped={false}
          />
        </mesh>
        {[0.17, 0.145].map((py, i) => (
          <mesh key={i} position={[0.105, py, D * 0.5 + 0.002]}>
            <boxGeometry args={[0.008, 0.016, 0.003]} />
            <meshStandardMaterial color="#25b8d4" emissive="#0ea5e9" emissiveIntensity={0.7} />
          </mesh>
        ))}

        {/* Rear Solid Wall Frame */}
        <mesh position={[0, bodyY, -D * 0.5 + 0.008]} castShadow>
          <boxGeometry args={[W - 0.01, H - 0.04, 0.018]} />
          <meshStandardMaterial color="#0c1015" metalness={0.8} roughness={0.4} />
        </mesh>

        {/* Internal Motherboard Tray Divider (separating glass chamber from PSU/cable chamber) */}
        <mesh position={[0.068, bodyY, 0]}>
          <boxGeometry args={[0.014, H - 0.05, D - 0.04]} />
          <meshStandardMaterial color="#0f141a" metalness={0.68} roughness={0.48} />
        </mesh>

        {/* Motherboard PCB + Brushed VRM Heatsinks */}
        <mesh position={[0.056, 0.30, -0.075]}>
          <boxGeometry args={[0.01, 0.29, 0.26]} />
          <meshStandardMaterial color="#131820" metalness={0.45} roughness={0.55} />
        </mesh>
        <mesh position={[0.044, 0.36, -0.17]}>
          <boxGeometry args={[0.022, 0.12, 0.048]} />
          <meshStandardMaterial color="#252c36" metalness={0.85} roughness={0.28} />
        </mesh>

        {/* 4× Dual-Tone Glowing RGB RAM Sticks */}
        {[-0.022, -0.007, 0.008, 0.023].map((rz, i) => (
          <group key={i} position={[0.036, 0.355, -0.02 + rz]}>
            <mesh>
              <boxGeometry args={[0.028, 0.095, 0.008]} />
              <meshStandardMaterial color="#1c222b" metalness={0.75} roughness={0.35} />
            </mesh>
            <mesh position={[-0.015, 0, 0]}>
              <boxGeometry args={[0.006, 0.092, 0.007]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? palette.primary : palette.accent}
                emissive={i % 2 === 0 ? palette.primary : palette.accent}
                emissiveIntensity={palette.neonIntensity * 1.3}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

        {/* Circular LCD AIO CPU Pump Block */}
        <group position={[0.022, 0.315, -0.088]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.042, 0.045, 0.048, 28]} />
            <meshStandardMaterial color="#12171e" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0, 0.025]}>
            <circleGeometry args={[0.036, 28]} />
            <meshStandardMaterial color="#05080b" roughness={0.12} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.026]}>
            <torusGeometry args={[0.029, 0.0045, 10, 32]} />
            <meshStandardMaterial
              ref={pumpRingRef}
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity * 1.25}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.027]}>
            <circleGeometry args={[0.011, 20]} />
            <meshStandardMaterial
              color={palette.accent}
              emissive={palette.accent}
              emissiveIntensity={palette.neonIntensity * 1.4}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Top 360mm AIO Liquid Cooler Radiator + Glowing Infinity Side Strip */}
        <group position={[-0.035, footH + H - 0.056, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.145, 0.046, 0.4]} />
            <meshStandardMaterial color="#12161c" metalness={0.82} roughness={0.34} />
          </mesh>
          {/* Side infinity LED rail */}
          <mesh position={[-0.074, 0, 0]}>
            <boxGeometry args={[0.004, 0.018, 0.37]} />
            <meshStandardMaterial
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity * 1.25}
              toneMapped={false}
            />
          </mesh>
          {/* 3 downward radiator glow bars */}
          {[-0.12, 0, 0.12].map((rz, idx) => (
            <mesh key={idx} position={[0, -0.025, rz]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.046, 0.004, 8, 24]} />
              <meshStandardMaterial
                color={palette.accent}
                emissive={palette.accent}
                emissiveIntensity={palette.neonIntensity * 1.15}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>

        {/* 2 Curved Braided AIO Cooler Hoses */}
        <mesh geometry={hose1Geo}>
          <meshStandardMaterial color="#1a1f26" roughness={0.78} metalness={0.22} />
        </mesh>
        <mesh geometry={hose2Geo}>
          <meshStandardMaterial color="#1a1f26" roughness={0.78} metalness={0.22} />
        </mesh>

        {/* Chunky Triple-Slot Flagship GPU + Glowing Infinity Edge */}
        <group position={[-0.025, 0.2, -0.045]}>
          <RoundedBox args={[0.15, 0.068, 0.31]} radius={0.008} smoothness={3} castShadow>
            <meshStandardMaterial color="#151a22" metalness={0.82} roughness={0.28} />
          </RoundedBox>
          {/* Top metal backplate */}
          <mesh position={[0, 0.036, 0]}>
            <boxGeometry args={[0.146, 0.004, 0.305]} />
            <meshStandardMaterial color="#27303c" metalness={0.9} roughness={0.26} />
          </mesh>
          {/* Front finned heatsink edge */}
          {[-0.018, -0.006, 0.006, 0.018].map((fy, i) => (
            <mesh key={i} position={[0, fy, 0.157]}>
              <boxGeometry args={[0.14, 0.004, 0.005]} />
              <meshStandardMaterial color="#3c4654" metalness={0.92} roughness={0.25} />
            </mesh>
          ))}
          {/* Side glowing infinity RGB lightbar */}
          <mesh position={[-0.077, 0.014, 0]}>
            <boxGeometry args={[0.005, 0.016, 0.28]} />
            <meshStandardMaterial
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity * 1.4}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[-0.077, -0.01, 0]}>
            <boxGeometry args={[0.005, 0.006, 0.26]} />
            <meshStandardMaterial
              color={palette.accent}
              emissive={palette.accent}
              emissiveIntensity={palette.neonIntensity}
              toneMapped={false}
            />
          </mesh>
          {/* Front-end LED accent wrap */}
          <mesh position={[-0.077, 0.0, 0.15]}>
            <boxGeometry args={[0.005, 0.056, 0.012]} />
            <meshStandardMaterial
              color={palette.accent}
              emissive={palette.accent}
              emissiveIntensity={palette.neonIntensity * 1.1}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* 3× Side Vertical Intake Fans (facing straight out into glass chamber) */}
        {[0.145, 0.275, 0.405].map((fy, idx) => (
          <InfinityFan
            key={`side-${idx}`}
            position={[0.05, fy, 0.142]}
            rotation={[0, -Math.PI / 2, 0]}
            radius={0.053}
            palette={palette}
            registerSpinner={(el) => {
              fanRefs.current[idx] = el;
            }}
          />
        ))}

        {/* 3× Bottom Intake Fans inside Glowing Infinity Shroud */}
        <mesh position={[-0.035, footH + 0.03, 0]}>
          <boxGeometry args={[0.142, 0.012, 0.39]} />
          <meshStandardMaterial color="#0e1217" metalness={0.78} roughness={0.35} />
        </mesh>
        <mesh position={[-0.107, footH + 0.034, 0]}>
          <boxGeometry args={[0.004, 0.014, 0.385]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity * 1.3}
            toneMapped={false}
          />
        </mesh>
        {[-0.125, 0, 0.125].map((fz, idx) => (
          <InfinityFan
            key={`bot-${idx}`}
            position={[-0.035, footH + 0.044, fz]}
            rotation={[-Math.PI / 2, 0, 0]}
            radius={0.052}
            palette={palette}
            registerSpinner={(el) => {
              fanRefs.current[3 + idx] = el;
            }}
          />
        ))}

        {/* 2× Rear Exhaust Fans */}
        {[0.25, 0.38].map((fy, idx) => (
          <InfinityFan
            key={`rear-${idx}`}
            position={[-0.035, fy, -D * 0.5 + 0.028]}
            rotation={[0, 0, 0]}
            radius={0.052}
            palette={palette}
            registerSpinner={(el) => {
              fanRefs.current[6 + idx] = el;
            }}
          />
        ))}

        {/* Perimeter Interior Accent Strips (front-bottom + top edge glow) */}
        <mesh position={[-0.05, footH + 0.03, D * 0.5 - 0.025]}>
          <boxGeometry args={[0.19, 0.005, 0.006]} />
          <meshStandardMaterial
            color={palette.accent}
            emissive={palette.accent}
            emissiveIntensity={palette.neonIntensity * 1.2}
            toneMapped={false}
          />
        </mesh>

        {/* Seamless Panoramic Tempered Glass — Left Side */}
        <mesh position={[-W * 0.5 + 0.002, bodyY, 0]}>
          <boxGeometry args={[0.004, H - 0.044, D - 0.016]} />
          <meshStandardMaterial
            color="#a7f3d0"
            transparent
            opacity={0.1}
            roughness={0.06}
            metalness={0.28}
            depthWrite={false}
          />
        </mesh>

        {/* Seamless Panoramic Tempered Glass — Front Pane */}
        <mesh position={[-0.046, bodyY, D * 0.5 - 0.002]}>
          <boxGeometry args={[0.205, H - 0.044, 0.004]} />
          <meshStandardMaterial
            color="#a7f3d0"
            transparent
            opacity={0.11}
            roughness={0.06}
            metalness={0.28}
            depthWrite={false}
          />
        </mesh>

        {/* Thin Glass Corner Bezel Seam Highlight */}
        <mesh position={[-W * 0.5 + 0.004, bodyY, D * 0.5 - 0.004]}>
          <boxGeometry args={[0.006, H - 0.042, 0.006]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={0.45}
            roughness={0.2}
            metalness={0.8}
          />
        </mesh>

        {/* Interior Showcase Glow (single efficient light) */}
        <pointLight
          position={[-0.06, 0.28, 0.1]}
          color={palette.primary}
          intensity={2.6}
          distance={2.2}
          decay={2}
        />
      </group>
    </Targetable3D>
  );
}
