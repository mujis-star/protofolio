"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createMonitorTexture, MONITOR_SLIDES } from "./screen-textures";
import { ThemePalette } from "./types";
import { Targetable3D } from "./targetable-3d";

interface BattleStationProps {
  palette: ThemePalette;
  monitorsOn: boolean;
  isRoomVisibleRef?: React.MutableRefObject<boolean>;
  activeSlideIndex?: number;
  slideProgress?: number;
  slideProgressRef?: React.MutableRefObject<number>;
  onSelectSlide?: (idx: number) => void;
  onToggleMonitors: () => void;
  onInteract?: (label: string) => void;
}

export function BattleStation({
  palette,
  monitorsOn,
  isRoomVisibleRef,
  activeSlideIndex = 0,
  slideProgress = 0,
  slideProgressRef,
  onSelectSlide,
  onToggleMonitors,
  onInteract,
}: BattleStationProps) {
  const speakerLeftRef = useRef<THREE.MeshStandardMaterial>(null);
  const speakerRightRef = useRef<THREE.MeshStandardMaterial>(null);

  const mainScreen = useMemo(() => createMonitorTexture("main", 768, 315), []);
  const leftScreen = useMemo(() => createMonitorTexture("left", 384, 256), []);
  const rightScreen = useMemo(() => createMonitorTexture("right", 384, 256), []);

  useEffect(() => {
    return () => {
      mainScreen.dispose();
      leftScreen.dispose();
      rightScreen.dispose();
    };
  }, [mainScreen, leftScreen, rightScreen]);

  useFrame((state) => {
    // Skip GPU texture uploads while room is hidden in ORBIT/DESCENT
    if (isRoomVisibleRef && !isRoomVisibleRef.current) return;
    const t = state.clock.getElapsedTime();
    const prog = slideProgressRef ? slideProgressRef.current : slideProgress;
    mainScreen.update(t, palette.primary, monitorsOn, activeSlideIndex, prog);
    leftScreen.update(t, palette.primary, monitorsOn, activeSlideIndex, prog);
    rightScreen.update(t, palette.primary, monitorsOn, activeSlideIndex, prog);

    const pulse = palette.neonIntensity * (0.75 + 0.25 * Math.sin(t * 5.5));
    if (speakerLeftRef.current) speakerLeftRef.current.emissiveIntensity = pulse;
    if (speakerRightRef.current) speakerRightRef.current.emissiveIntensity = pulse;
  });

  const currentSlide = MONITOR_SLIDES[activeSlideIndex % MONITOR_SLIDES.length];
  const cycleSlide = (dir: 1 | -1) => {
    if (onSelectSlide) {
      const next = (activeSlideIndex + dir + MONITOR_SLIDES.length) % MONITOR_SLIDES.length;
      onSelectSlide(next);
      onInteract?.(`Screen: ${MONITOR_SLIDES[next].title}`);
    } else {
      onToggleMonitors();
    }
  };

  // Keycap grid coordinates for 65% mechanical keyboard
  const keycaps = useMemo(() => {
    const keys: [number, number][] = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 14; c++) {
        if (r === 4 && c >= 4 && c <= 8) continue; // spacebar gap
        keys.push([-0.155 + c * 0.0235, -0.048 + r * 0.024]);
      }
    }
    return keys;
  }, []);

  return (
    <group position={[0, 0, -1.25]}>
      {/* Main Carbon-Black Gaming Desk */}
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.75, 0.05, 0.92]} />
        <meshStandardMaterial color="#0b0d0f" roughness={0.35} metalness={0.45} />
      </mesh>

      {/* Under-Desk Rear & Front Green RGB Strip */}
      <mesh position={[0, 0.73, -0.43]}>
        <boxGeometry args={[2.68, 0.018, 0.018]} />
        <meshStandardMaterial
          color={palette.primary}
          emissive={palette.primary}
          emissiveIntensity={palette.neonIntensity * 1.1}
        />
      </mesh>
      <mesh position={[0, 0.73, 0.43]}>
        <boxGeometry args={[2.68, 0.014, 0.014]} />
        <meshStandardMaterial
          color={palette.secondary}
          emissive={palette.secondary}
          emissiveIntensity={palette.neonIntensity * 0.7}
        />
      </mesh>

      {/* Desk Steel Legs (Left & Right) */}
      {[-1.25, 1.25].map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          <mesh position={[0, 0.37, 0]} castShadow>
            <boxGeometry args={[0.06, 0.74, 0.08]} />
            <meshStandardMaterial color="#090b0d" roughness={0.4} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.025, 0]} castShadow>
            <boxGeometry args={[0.08, 0.05, 0.78]} />
            <meshStandardMaterial color="#0c0f12" roughness={0.4} metalness={0.8} />
          </mesh>
        </group>
      ))}

      {/* XL Extended Desk Mat with Green Stitched Border */}
      <group position={[-0.18, 0.788, 0.14]}>
        <mesh receiveShadow>
          <boxGeometry args={[1.18, 0.006, 0.46]} />
          <meshStandardMaterial color="#070908" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.004, 0.228]}>
          <boxGeometry args={[1.18, 0.002, 0.006]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity * 0.55}
          />
        </mesh>
      </group>

      {/* Monitor Stand / VESA Arm */}
      <group position={[-0.18, 0.785, -0.34]}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 0.48, 16]} />
          <meshStandardMaterial color="#0f1215" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.38, 0.06]} castShadow>
          <boxGeometry args={[1.25, 0.03, 0.04]} />
          <meshStandardMaterial color="#0f1215" roughness={0.4} metalness={0.8} />
        </mesh>
      </group>

      {/* Center Ultrawide Monitor */}
      <Targetable3D
        label={currentSlide.title}
        meta={monitorsOn ? `${currentSlide.category} · CLICK NEXT SLIDE` : "STANDBY · CLICK WAKE"}
        status={monitorsOn ? currentSlide.status : "SLEEP"}
      >
      <group
        position={[-0.18, 1.18, -0.22]}
        onClick={(e) => {
          e.stopPropagation();
          if (!monitorsOn) {
            onToggleMonitors();
          } else {
            cycleSlide(1);
          }
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          window.dispatchEvent(new CustomEvent("webgl:open-pc", { detail: { open: true } }));
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[1.06, 0.46, 0.032]} />
          <meshStandardMaterial color="#080a0c" roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.017]}>
          <planeGeometry args={[1.01, 0.415]} />
          <meshStandardMaterial
            map={mainScreen.texture}
            emissiveMap={mainScreen.texture}
            emissive="#ffffff"
            emissiveIntensity={monitorsOn ? 1.15 : 0.1}
            roughness={0.2}
          />
        </mesh>
        {/* Bias lighting behind center monitor */}
        <pointLight
          position={[0, 0, -0.15]}
          color={palette.primary}
          intensity={monitorsOn ? 1.6 : 0.2}
          distance={2.8}
        />
      </group>
      </Targetable3D>

      {/* Left Angled Monitor */}
      <Targetable3D
        label="PORTFOLIO INDEX"
        meta="PROJECT DIRECTORY · CLICK PREV SLIDE"
        status={monitorsOn ? "ONLINE" : "SLEEP"}
      >
      <group
        position={[-0.96, 1.17, -0.05]}
        rotation={[0, 0.44, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (!monitorsOn) onToggleMonitors();
          else cycleSlide(-1);
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.56, 0.38, 0.028]} />
          <meshStandardMaterial color="#080a0c" roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.015]}>
          <planeGeometry args={[0.52, 0.34]} />
          <meshStandardMaterial
            map={leftScreen.texture}
            emissiveMap={leftScreen.texture}
            emissive="#ffffff"
            emissiveIntensity={monitorsOn ? 1.05 : 0.1}
            roughness={0.2}
          />
        </mesh>
      </group>
      </Targetable3D>

      {/* Right Angled Monitor */}
      <Targetable3D
        label="PROFILE & SKILLS"
        meta="STACK · CONTACT · CLICK NEXT SLIDE"
        status={monitorsOn ? "ONLINE" : "SLEEP"}
      >
      <group
        position={[0.58, 1.17, -0.05]}
        rotation={[0, -0.44, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (!monitorsOn) onToggleMonitors();
          else cycleSlide(1);
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.56, 0.38, 0.028]} />
          <meshStandardMaterial color="#080a0c" roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.015]}>
          <planeGeometry args={[0.52, 0.34]} />
          <meshStandardMaterial
            map={rightScreen.texture}
            emissiveMap={rightScreen.texture}
            emissive="#ffffff"
            emissiveIntensity={monitorsOn ? 1.05 : 0.1}
            roughness={0.2}
          />
        </mesh>
      </group>
      </Targetable3D>

      {/* Custom 65% Mechanical Keyboard */}
      <group position={[-0.24, 0.798, 0.15]} rotation={[0.04, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.36, 0.02, 0.13]} />
          <meshStandardMaterial color="#0d1012" roughness={0.35} metalness={0.65} />
        </mesh>
        {/* Backlit plate */}
        <mesh position={[0, 0.011, 0]}>
          <boxGeometry args={[0.34, 0.002, 0.115]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity * 0.9}
          />
        </mesh>
        {/* Keycaps */}
        {keycaps.map(([kx, kz], i) => (
          <mesh key={i} position={[kx, 0.017, kz]} castShadow>
            <boxGeometry args={[0.018, 0.011, 0.018]} />
            <meshStandardMaterial color="#161a1d" roughness={0.5} />
          </mesh>
        ))}
        {/* Spacebar */}
        <mesh position={[0, 0.017, 0.048]} castShadow>
          <boxGeometry args={[0.11, 0.011, 0.018]} />
          <meshStandardMaterial color={palette.secondary} roughness={0.4} />
        </mesh>
      </group>

      {/* Wireless Gaming Mouse */}
      <group position={[0.18, 0.802, 0.16]}>
        <mesh castShadow>
          <boxGeometry args={[0.062, 0.032, 0.11]} />
          <meshStandardMaterial color="#0e1114" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.017, -0.028]}>
          <boxGeometry args={[0.008, 0.006, 0.018]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity}
          />
        </mesh>
      </group>

      {/* Stream Deck / Macro Pad */}
      <group position={[-0.58, 0.81, 0.04]} rotation={[0.45, 0.25, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.12, 0.025, 0.09]} />
          <meshStandardMaterial color="#0d1012" roughness={0.4} metalness={0.6} />
        </mesh>
        {[-0.032, 0, 0.032].map((gx, ix) =>
          [-0.02, 0.015].map((gz, iz) => (
            <mesh key={`${ix}-${iz}`} position={[gx, 0.014, gz]}>
              <boxGeometry args={[0.02, 0.005, 0.02]} />
              <meshStandardMaterial
                color={palette.primary}
                emissive={palette.primary}
                emissiveIntensity={palette.neonIntensity * 0.75}
              />
            </mesh>
          ))
        )}
      </group>

      {/* Studio Monitor Speakers (Left & Right) */}
      {[
        { x: -1.14, z: -0.22, rot: 0.35, ref: speakerLeftRef },
        { x: 0.78, z: -0.22, rot: -0.35, ref: speakerRightRef },
      ].map((sp, idx) => (
        <group key={idx} position={[sp.x, 0.91, sp.z]} rotation={[0, sp.rot, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.25, 0.18]} />
            <meshStandardMaterial color="#0c0f11" roughness={0.5} metalness={0.4} />
          </mesh>
          {/* Woofer ring */}
          <mesh position={[0, -0.03, 0.092]}>
            <torusGeometry args={[0.045, 0.006, 12, 24]} />
            <meshStandardMaterial
              ref={sp.ref}
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity}
            />
          </mesh>
          {/* Tweeter */}
          <mesh position={[0, 0.06, 0.092]}>
            <cylinderGeometry args={[0.018, 0.018, 0.006, 16]} />
            <meshStandardMaterial color="#161b1f" roughness={0.3} metalness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Boom Arm + Condenser Microphone (positioned left so monitors stay 100% clear) */}
      <group position={[-1.12, 0.785, -0.05]} rotation={[0, 0.55, 0]}>
        <mesh position={[0, 0.18, 0.12]} rotation={[0.5, 0, 0]} castShadow>
          <cylinderGeometry args={[0.01, 0.01, 0.38, 10]} />
          <meshStandardMaterial color="#121518" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0.08, 0.32, 0.28]} rotation={[0, 0, -0.55]} castShadow>
          <cylinderGeometry args={[0.009, 0.009, 0.28, 10]} />
          <meshStandardMaterial color="#121518" roughness={0.4} metalness={0.8} />
        </mesh>
        {/* Mic body */}
        <group position={[0.16, 0.26, 0.32]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.11, 16]} />
            <meshStandardMaterial color="#181c20" roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <torusGeometry args={[0.029, 0.004, 8, 20]} />
            <meshStandardMaterial
              color={palette.primary}
              emissive={palette.primary}
              emissiveIntensity={palette.neonIntensity}
            />
          </mesh>
        </group>
      </group>

      {/* RGB Headset Stand & Gaming Headset */}
      <group position={[0.72, 0.79, 0.15]} rotation={[0, -0.4, 0]}>
        <mesh position={[0, 0.008, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.07, 0.016, 24]} />
          <meshStandardMaterial color="#0b0d0f" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.017, 0]}>
          <torusGeometry args={[0.065, 0.004, 8, 24]} />
          <meshStandardMaterial
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={palette.neonIntensity * 0.9}
          />
        </mesh>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.01, 0.01, 0.3, 12]} />
          <meshStandardMaterial color="#14181c" roughness={0.4} metalness={0.8} />
        </mesh>
        {/* Headset headband */}
        <mesh position={[0, 0.28, 0]}>
          <torusGeometry args={[0.068, 0.012, 10, 24, Math.PI]} />
          <meshStandardMaterial color="#16191c" roughness={0.6} />
        </mesh>
        {/* Earcups */}
        {[-0.068, 0.068].map((ex, i) => (
          <group key={i} position={[ex, 0.21, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.042, 0.042, 0.03, 16]} />
              <meshStandardMaterial color="#111417" roughness={0.5} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]} position={[ex > 0 ? 0.016 : -0.016, 0, 0]}>
              <torusGeometry args={[0.032, 0.004, 8, 20]} />
              <meshStandardMaterial
                color={palette.primary}
                emissive={palette.primary}
                emissiveIntensity={palette.neonIntensity}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
