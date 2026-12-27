"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import gsap from "gsap";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Compass,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { soundManager } from "@/lib/sound";

interface TourStop {
  id: string | null; // null = top hero
  label: string;
  message: string;
}

const TOUR_STOPS: TourStop[] = [
  {
    id: null,
    label: "Welcome",
    message: "Hey! I'm your lab guide. Ready for a quick tour of Mujeeb's work?",
  },
  {
    id: "about",
    label: "About",
    message: "Meet Mujeeb — systems, network & full-stack builder crafting AI-powered tools.",
  },
  {
    id: "services",
    label: "What I Build",
    message: "From fast Next.js portals and AI interfaces to campus automation & UI systems.",
  },
  {
    id: "skills",
    label: "Tech Stack",
    message: "pfSense, Proxmox VE, Samba AD, Next.js, Firebase & modern AI tools all in one stack.",
  },
  {
    id: "projects",
    label: "Projects",
    message: "Explore real builds: Synapse, Print Portal, the 3D Lab Twin, Telemetry 2.0 & ITQAN Friends!",
  },
  {
    id: "experience",
    label: "Experience",
    message: "Hands-on lab operations, network security & full-stack web deployments.",
  },
  {
    id: "contact",
    label: "Contact",
    message: "That's the tour! Drop a message here to collaborate or say hello.",
  },
];

const AUTO_TOUR_DURATION_MS = 10000; // Calm 10s pause per stop
const SCROLL_DURATION_MS = 1400; // Slow, silky glide between sections

/** Gentle cubic ease-in-out scroll so the tour glides calmly instead of jumping. */
function gentleScrollTo(targetY: number, durationMs = SCROLL_DURATION_MS, onCancel?: () => void) {
  const startY = window.scrollY;
  const distance = targetY - startY;
  if (Math.abs(distance) < 4) return () => {};

  let rafId = 0;
  let cancelled = false;
  const startTime = performance.now();

  const cancel = () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener("wheel", cancel);
    window.removeEventListener("touchstart", cancel);
    onCancel?.();
  };

  window.addEventListener("wheel", cancel, { passive: true, once: true });
  window.addEventListener("touchstart", cancel, { passive: true, once: true });

  const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const frame = (now: number) => {
    if (cancelled) return;
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    window.scrollTo({ top: startY + distance * easeInOutCubic(progress), behavior: "instant" as ScrollBehavior });
    if (progress < 1) {
      rafId = requestAnimationFrame(frame);
    } else {
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
    }
  };

  rafId = requestAnimationFrame(frame);
  return () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener("wheel", cancel);
    window.removeEventListener("touchstart", cancel);
  };
}

type BotAction = "idle" | "wave" | "dance" | "spin" | "backflip" | "handstand";

interface BotModelProps {
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  action: BotAction;
  isTourActive: boolean;
  /** Offset in world space so V-formation backup dancers keep their slot when resetting to idle */
  slotPosition?: [number, number, number];
  /** Target uniform scale for this bot instance */
  targetScale?: number;
  /** Accent color for trim, chest core, and thruster glow */
  accentColor?: string;
  /** Crisp flat OLED eye color */
  eyeColor?: string;
  /** Minimal OLED mouth / status bar color */
  mouthColor?: string;
  /** Delay before starting Subject Three dance so the crew grooves organically */
  danceDelay?: number;
  /** True for spawned crew backup dancers (pops in on mount, shrinks out when exiting) */
  isCrewMember?: boolean;
  /** True while crew dancers are shrinking out before unmount */
  isExiting?: boolean;
  /** Increment to force-retrigger a solo/crew dance even if action stays "dance" */
  actionToken?: number;
  /** Fired by GSAP only AFTER the final victory pose holds and resets cleanly to idle */
  onActionComplete?: (completedAction: BotAction) => void;
}

interface CrewSpec {
  id: string;
  x: number;
  z: number;
  accentColor: string;
  eyeColor: string;
  mouthColor: string;
  delay: number;
  scale: number;
}

const CREW_SPECS: CrewSpec[] = [
  { id: "left-inner", x: -1.2, z: -0.25, accentColor: "#35c982", eyeColor: "#6bf0ae", mouthColor: "#b7e34b", delay: 0.04, scale: 0.8 },
  { id: "right-inner", x: 1.2, z: -0.25, accentColor: "#38bdf8", eyeColor: "#7dd3fc", mouthColor: "#35c982", delay: 0.06, scale: 0.8 },
  { id: "left-outer", x: -2.28, z: -0.7, accentColor: "#a78bfa", eyeColor: "#c4b5fd", mouthColor: "#38bdf8", delay: 0.08, scale: 0.74 },
  { id: "right-outer", x: 2.28, z: -0.7, accentColor: "#fbbf24", eyeColor: "#fde68a", mouthColor: "#b7e34b", delay: 0.05, scale: 0.74 },
];

/** Smoothly pulls camera back & adjusts FOV when the expandable crew stage opens. */
function CameraRig({ isCrewStage }: { isCrewStage: boolean }) {
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const cam = state.camera as THREE.PerspectiveCamera;
    const targetZ = isCrewStage ? 6.15 : 4.6;
    const targetY = isCrewStage ? 0.34 : 0.25;
    const targetFov = isCrewStage ? 45 : 40;

    cam.position.z = THREE.MathUtils.lerp(cam.position.z, targetZ, dt * 6);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, targetY, dt * 6);
    if (Math.abs(cam.fov - targetFov) > 0.02) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, dt * 6);
      cam.updateProjectionMatrix();
    }
  });
  return null;
}

/**
 * Glossy obsidian-black articulated humanoid lab-bot with crisp flat OLED facial screen.
 * Tracks the cursor with its head and performs waves, Subject Three dances, backflips, and handstands.
 */
function GlossyRobot({
  pointerRef,
  action,
  isTourActive,
  slotPosition = [0, -0.02, 0],
  targetScale = 0.86,
  accentColor = "#b7e34b",
  eyeColor = "#d2f76a",
  mouthColor = "#35c982",
  danceDelay = 0,
  isCrewMember = false,
  isExiting = false,
  actionToken = 0,
  onActionComplete,
}: BotModelProps) {
  const slotRef = useRef<THREE.Group>(null);
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const thrusterLightRef = useRef<THREE.PointLight>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const danceTlRef = useRef<gsap.core.Timeline | null>(null);

  // Also keep a ref to onActionComplete inside GlossyRobot so the GSAP timeline always invokes the latest handler
  const onCompleteRef = useRef(onActionComplete);
  onCompleteRef.current = onActionComplete;

  // Crew pop-in entrance on mount
  useEffect(() => {
    if (!isCrewMember || !slotRef.current) return;
    slotRef.current.scale.set(0, 0, 0);
    const tween = gsap.to(slotRef.current.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 0.36,
      delay: danceDelay,
      ease: "back.out(1.8)",
    });
    return () => {
      tween.kill();
    };
  }, [isCrewMember, danceDelay]);

  // Crew pop-out exit transition before unmount
  useEffect(() => {
    if (!isCrewMember || !isExiting || !slotRef.current) return;
    const tween = gsap.to(slotRef.current.scale, {
      x: 0,
      y: 0,
      z: 0,
      duration: 0.28,
      ease: "power2.in",
    });
    return () => {
      tween.kill();
    };
  }, [isCrewMember, isExiting]);

  // Trigger Subject Three dance or Acrobatics (backflip / handstand) via GSAP
  useEffect(() => {
    if (action !== "dance" && action !== "backflip" && action !== "handstand") return;
    const root = rootRef.current;
    const body = bodyRef.current;
    const head = headRef.current;
    const leftArm = leftArmRef.current;
    const rightArm = rightArmRef.current;
    const leftLeg = leftLegRef.current;
    const rightLeg = rightLegRef.current;
    const coreMat = coreMatRef.current;
    const thruster = thrusterLightRef.current;

    if (!root || !body || !head || !leftArm || !rightArm || !leftLeg || !rightLeg) return;
    if (root.userData.isBusy) return;

    root.userData.isBusy = true;
    danceTlRef.current?.kill();

    // Keep latest callback ref so GSAP onComplete never calls a stale closure
    const completedType = action;
    let cancelled = false;

    const resetToIdle = (delay = 0) => {
      gsap.to(
        [
          root.position,
          root.rotation,
          body.position,
          body.rotation,
          head.rotation,
          leftArm.rotation,
          rightArm.rotation,
          leftLeg.rotation,
          rightLeg.rotation,
        ],
        {
          x: 0,
          y: 0,
          z: 0,
          duration: 0.45,
          delay,
          ease: "power2.out",
          onComplete: () => {
            body.rotation.set(0, 0, 0);
            root.userData.isBusy = false;
            if (!cancelled) onCompleteRef.current?.(completedType);
          },
        }
      );
    };

    if (action === "backflip") {
      const tl = gsap.timeline({
        onComplete: () => {
          // Normalize -2π back to 0 cleanly before idle reset
          body.rotation.x = 0;
          resetToIdle(0.1);
        },
      });
      danceTlRef.current = tl;

      // 1. ANTICIPATION: Deep crouch + arms swung back
      tl.to(root.position, { y: -0.28, duration: 0.22, ease: "power2.in" }, 0)
        .to(body.rotation, { x: 0.36, duration: 0.22 }, 0)
        .to([leftArm.rotation, rightArm.rotation], { x: 0.85, duration: 0.22 }, 0)
        .to([leftLeg.rotation, rightLeg.rotation], { x: -0.45, duration: 0.22 }, 0);

      // 2. LAUNCH + 360° MID-AIR TUCK FLIP (apex calibrated for mini-canvas headroom)
      const launch = 0.22;
      tl.to(root.position, { y: 0.88, duration: 0.38, ease: "power2.out" }, launch)
        .to(root.position, { y: -0.2, duration: 0.38, ease: "power2.in" }, launch + 0.38)
        .to(body.rotation, { x: -Math.PI * 2, duration: 0.72, ease: "power1.inOut" }, launch)
        .to([leftLeg.rotation, rightLeg.rotation], { x: -1.05, duration: 0.28 }, launch)
        .to([leftArm.rotation, rightArm.rotation], { x: -1.25, duration: 0.28 }, launch)
        .to([leftLeg.rotation, rightLeg.rotation], { x: -0.35, duration: 0.24 }, launch + 0.46)
        .to([leftArm.rotation, rightArm.rotation], { x: 0.38, duration: 0.24 }, launch + 0.46);

      // Cyan thruster burst + chest core spike on launch
      if (thruster) {
        tl.to(thruster, { intensity: 7.5, duration: 0.1, ease: "power1.out" }, launch).to(
          thruster,
          { intensity: 0, duration: 0.55, ease: "power2.out" },
          launch + 0.12
        );
      }
      if (coreMat) {
        tl.to(coreMat, { emissiveIntensity: 4.5, duration: 0.12 }, launch).to(
          coreMat,
          { emissiveIntensity: 1.8, duration: 0.55 },
          launch + 0.16
        );
      }

      // 3. SUPERHERO LANDING + REBOUND
      const land = launch + 0.76;
      tl.to(body.rotation, { x: -Math.PI * 2 + 0.28, duration: 0.12 }, land)
        .to(root.position, { y: 0, duration: 0.28, ease: "back.out(2)" }, land + 0.12)
        .to(body.rotation, { x: -Math.PI * 2, duration: 0.28, ease: "power2.out" }, land + 0.12);

      return () => {
        tl.kill();
        if (thruster) thruster.intensity = 0;
        root.userData.isBusy = false;
      };
    }

    if (action === "handstand") {
      const tl = gsap.timeline({
        onComplete: () => {
          body.rotation.z = 0;
          resetToIdle(0.1);
        },
      });
      danceTlRef.current = tl;

      tl.to(body.rotation, { z: Math.PI, duration: 0.55, ease: "power2.inOut" }, 0)
        .to(root.position, { y: 0.22, duration: 0.55, ease: "power2.out" }, 0)
        .to([leftArm.rotation, rightArm.rotation], { x: -0.18, z: 0, duration: 0.4 }, 0.1)
        // Scissor-kick legs while inverted
        .to(leftLeg.rotation, { x: 0.52, duration: 0.28, yoyo: true, repeat: 3, ease: "sine.inOut" }, 0.55)
        .to(rightLeg.rotation, { x: -0.52, duration: 0.28, yoyo: true, repeat: 3, ease: "sine.inOut" }, 0.55)
        // Snap back upright with bounce landing
        .to(body.rotation, { z: Math.PI * 2, duration: 0.5, ease: "power2.inOut" }, 1.75)
        .to(root.position, { y: 0, duration: 0.5, ease: "bounce.out" }, 1.75);

      return () => {
        tl.kill();
        root.userData.isBusy = false;
      };
    }

    // Full 16-beat (~8.5s) Jamal / Subject Three (Kemusan / 科目三) routine
    const b = 0.23; // ~130 BPM half-beat
    const beats = 16;
    const tl = gsap.timeline({
      delay: danceDelay,
      onComplete: () => resetToIdle(0.7), // Hold final "W" pose for 0.7s before resetting & collapsing crew
    });
    danceTlRef.current = tl;

    // 1. Drop into low stance
    tl.to(root.position, { y: -0.22, duration: b, ease: "power2.out" }, 0).to(
      body.rotation,
      { x: 0.22, duration: b, ease: "power2.out" },
      0
    );

    // 2. Full 16-snap knee-swing + opposing torso lean + crisp arm flick loop
    // (+Z facing bot: leftArm is -X, rightArm is +X)
    for (let i = 0; i < beats; i++) {
      const t = i * (b * 2);
      const dir = i % 2 === 0 ? 1 : -1;

      tl.to(root.position, { y: -0.28, duration: b * 0.6, ease: "power3.out" }, t).to(
        root.position,
        { y: -0.08, duration: b * 0.9, ease: "sine.inOut" },
        t + b * 0.6
      );

      tl.to(
        [leftLeg.rotation, rightLeg.rotation],
        {
          z: dir * 0.48,
          x: 0.28,
          duration: b * 1.1,
          ease: "back.out(1.6)",
        },
        t
      );

      tl.to(
        body.rotation,
        {
          z: -dir * 0.2,
          y: dir * 0.35,
          x: 0.24,
          duration: b * 1.1,
          ease: "back.out(1.5)",
        },
        t
      );

      tl.to(
        head.rotation,
        {
          y: -dir * 0.4,
          z: dir * 0.22,
          x: 0.18,
          duration: b,
          ease: "power2.out",
        },
        t
      );

      if (dir === 1) {
        tl.to(leftArm.rotation, { z: -1.25, x: -0.4, duration: b * 0.85, ease: "back.out(2)" }, t).to(
          rightArm.rotation,
          { z: -0.55, x: 0.72, duration: b * 0.85, ease: "back.out(2)" },
          t
        );
      } else {
        tl.to(rightArm.rotation, { z: 1.25, x: -0.4, duration: b * 0.85, ease: "back.out(2)" }, t).to(
          leftArm.rotation,
          { z: 0.55, x: 0.72, duration: b * 0.85, ease: "back.out(2)" },
          t
        );
      }

      if (coreMat) {
        tl.fromTo(
          coreMat,
          { emissiveIntensity: 3.5 },
          { emissiveIntensity: 1.4, duration: b * 1.2, ease: "power2.out" },
          t
        );
      }
    }

    // 3. Final crisp "W" victory pose (outward & up along +X/-X)
    const end = beats * (b * 2);
    tl.to(root.position, { y: 0.08, duration: 0.2, ease: "back.out(2)" }, end)
      .to([body.rotation, head.rotation, leftLeg.rotation, rightLeg.rotation], { x: 0, y: 0, z: 0, duration: 0.2 }, end)
      .to(leftArm.rotation, { z: -2.2, x: -0.15, duration: 0.2, ease: "back.out(2)" }, end)
      .to(rightArm.rotation, { z: 2.2, x: -0.15, duration: 0.2, ease: "back.out(2)" }, end);

    return () => {
      cancelled = true;
      tl.kill();
      root.userData.isBusy = false;
    };
  }, [action, actionToken, danceDelay]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    // Dynamic ground shadow scales down and fades as the bot jumps or flips airborne
    if (shadowRef.current && rootRef.current) {
      const height = Math.max(0, rootRef.current.position.y + 0.12);
      const s = Math.max(0.42, 1.0 - height * 0.42);
      shadowRef.current.scale.set(s, s, 1);
      const mat = shadowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0.14, 0.48 - height * 0.26);
    }

    // Let GSAP own all joints exclusively while dancing or flipping
    if (rootRef.current?.userData.isBusy) return;

    if (rootRef.current) {
      if (action === "spin") {
        rootRef.current.position.y = Math.sin(t * 5) * 0.12 - 0.1;
        rootRef.current.rotation.y += dt * 7.5;
        rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, 0, dt * 6);
      } else {
        rootRef.current.position.y = Math.sin(t * 1.35) * 0.045 - 0.12;
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          pointerRef.current.x * 0.22 + Math.sin(t * 0.45) * 0.04,
          dt * 3
        );
        rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, 0, dt * 6);
      }
    }

    if (headRef.current) {
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, 0, dt * 6);
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        pointerRef.current.x * 0.45,
        dt * 4
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        -pointerRef.current.y * 0.24,
        dt * 4
      );
    }

    if (rightArmRef.current) {
      if (action === "wave") {
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.z,
          2.2 + Math.sin(t * 6) * 0.22,
          dt * 6
        );
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.x,
          -0.2,
          dt * 5
        );
      } else if (action === "spin") {
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 1.3, dt * 8);
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, dt * 6);
      } else {
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.z,
          0.16 + Math.sin(t * 1.2) * 0.035,
          dt * 4
        );
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.x,
          0,
          dt * 4
        );
      }
    }

    if (leftArmRef.current) {
      if (action === "spin") {
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -1.3, dt * 8);
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, dt * 6);
      } else {
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(
          leftArmRef.current.rotation.z,
          -0.16 - Math.sin(t * 1.2) * 0.035,
          dt * 4
        );
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, dt * 4);
      }
    }

    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, dt * 6);
      leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, 0, dt * 6);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, dt * 6);
      rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0, dt * 6);
    }

    if (coreMatRef.current) {
      const targetIntensity = isTourActive
        ? 2.6 + Math.sin(t * 5) * 0.55
        : 1.7 + Math.sin(t * 2.4) * 0.35;
      coreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        coreMatRef.current.emissiveIntensity,
        targetIntensity,
        dt * 6
      );
    }

    // Subtle periodic eye blink for lifelike idle presence
    const blinkCycle = t % 3.8;
    const targetEyeScaleY = blinkCycle > 3.64 ? 0.14 : 1.0;
    if (leftEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, targetEyeScaleY, dt * 18);
    }
    if (rightEyeRef.current) {
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, targetEyeScaleY, dt * 18);
    }
  });

  // 1. Dark Anodized Obsidian Chassis (subtle automotive clearcoat)
  const chassisMatProps = {
    color: "#0b0f14",
    metalness: 0.85,
    roughness: 0.28,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
  };

  // 2. Brushed Dark Titanium Joints / Servos / Bezels
  const jointMatProps = {
    color: "#222933",
    metalness: 0.9,
    roughness: 0.42,
  };

  // 3. Ultra-clear anti-reflective glass sheen (subtle specular glint, zero dimming)
  const visorGlassMatProps = {
    color: "#ffffff",
    metalness: 0.0,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
  };

  // 4. Crisp Per-Bot Emissive Accent Trim (Electric Lime on lead bot, varied accents for crew)
  const accentTrimMatProps = {
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 2.2,
    toneMapped: false,
  };

  return (
    <group ref={slotRef} position={slotPosition}>
      {/* Dynamic ground shadow plane reacting to jump / flip altitude */}
      <mesh ref={shadowRef} position={[0, -1.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.88, 32]} />
        <meshBasicMaterial color="#08090c" transparent opacity={0.48} depthWrite={false} />
      </mesh>

      <group ref={rootRef} scale={targetScale} position={[0, 0, 0]}>
        {/* Thruster burst light pulsing underneath during backflip launch */}
        <pointLight ref={thrusterLightRef} position={[0, -0.95, 0.2]} intensity={0} distance={4} color={accentColor} />

        {/* Center-of-mass pivot: head, torso, arms & legs rotate together cleanly for flips/handstands */}
        <group ref={bodyRef} position={[0, 0, 0]}>
          {/* Head */}
          <group ref={headRef} position={[0, 1.02, 0]}>
        <RoundedBox args={[0.68, 0.72, 0.62]} radius={0.28} smoothness={5}>
          <meshPhysicalMaterial {...chassisMatProps} />
        </RoundedBox>
        {/* Recessed titanium visor frame bezel */}
        <RoundedBox args={[0.58, 0.42, 0.14]} radius={0.11} smoothness={4} position={[0, 0.02, 0.24]}>
          <meshStandardMaterial {...jointMatProps} roughness={0.35} />
        </RoundedBox>
        {/* Flat matte jet-black OLED display backing (front face at z = 0.325) */}
        <RoundedBox args={[0.51, 0.35, 0.04]} radius={0.085} smoothness={4} position={[0, 0.02, 0.305]}>
          <meshStandardMaterial color="#050608" metalness={0.05} roughness={0.9} />
        </RoundedBox>
        {/* Crisp OLED glowing eyes — unlit flat display pills sitting cleanly in front (z = 0.338) */}
        <mesh ref={leftEyeRef} position={[-0.115, 0.055, 0.338]} scale={[1, 1, 0.28]}>
          <capsuleGeometry args={[0.042, 0.055, 10, 16]} />
          <meshBasicMaterial color={eyeColor} toneMapped={false} />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.115, 0.055, 0.338]} scale={[1, 1, 0.28]}>
          <capsuleGeometry args={[0.042, 0.055, 10, 16]} />
          <meshBasicMaterial color={eyeColor} toneMapped={false} />
        </mesh>
        {/* Minimal horizontal status/smile bar on OLED screen */}
        <mesh position={[0, -0.068, 0.338]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.28]}>
          <capsuleGeometry args={[0.014, 0.08, 6, 12]} />
          <meshBasicMaterial color={mouthColor} toneMapped={false} />
        </mesh>
        {/* Ultra-clear anti-reflective glass sheen (subtle specular glint, zero dimming) */}
        <RoundedBox args={[0.51, 0.35, 0.012]} radius={0.085} smoothness={4} position={[0, 0.02, 0.354]}>
          <meshPhysicalMaterial {...visorGlassMatProps} />
        </RoundedBox>
        {/* Dual side audio/sensor ear pods with thin cyan rings */}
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

      {/* Ribbed titanium neck piston + thin neon-cyan collar ring */}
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

      {/* Torso (inside center-of-mass bodyRef pivot) */}
      <group>
        {/* Main anodized obsidian chassis */}
        <RoundedBox args={[0.92, 0.94, 0.52]} radius={0.22} smoothness={5} position={[0, 0.12, 0]}>
          <meshPhysicalMaterial {...chassisMatProps} />
        </RoundedBox>
        {/* Layered front chest armor panel seam */}
        <RoundedBox args={[0.66, 0.58, 0.1]} radius={0.12} smoothness={4} position={[0, 0.2, 0.23]}>
          <meshPhysicalMaterial {...chassisMatProps} roughness={0.22} clearcoat={0.85} />
        </RoundedBox>
        {/* Recessed titanium bezel housing around the glowing core */}
        <mesh position={[0, 0.23, 0.285]}>
          <torusGeometry args={[0.125, 0.018, 12, 28]} />
          <meshStandardMaterial {...jointMatProps} />
        </mesh>
        {/* Glowing cyan chest core ring + inner pulse dot */}
        <mesh position={[0, 0.23, 0.29]}>
          <ringGeometry args={[0.068, 0.105, 28]} />
          <meshStandardMaterial
            ref={coreMatRef}
            color={accentColor}
            emissive={accentColor}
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

      {/* Waist / Hip Joint with subtle servo cylinder */}
      <group position={[0, -0.44, 0]}>
        <RoundedBox args={[0.64, 0.22, 0.38]} radius={0.08} smoothness={3}>
          <meshStandardMaterial {...jointMatProps} />
        </RoundedBox>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.72, 20]} />
          <meshStandardMaterial {...jointMatProps} roughness={0.35} />
        </mesh>
      </group>

      {/* Right Arm (waving / Subject Three outward on +X) */}
      <group ref={rightArmRef} position={[0.61, 0.42, 0]}>
        {/* Shoulder ball socket */}
        <mesh>
          <sphereGeometry args={[0.16, 22, 22]} />
          <meshStandardMaterial {...jointMatProps} />
        </mesh>
        {/* Upper arm armor */}
        <RoundedBox args={[0.23, 0.28, 0.23]} radius={0.08} smoothness={4} position={[0.04, -0.18, 0]}>
          <meshPhysicalMaterial {...chassisMatProps} />
        </RoundedBox>
        {/* Elbow titanium drum */}
        <mesh position={[0.04, -0.35, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.095, 0.095, 0.21, 18]} />
          <meshStandardMaterial {...jointMatProps} />
        </mesh>
        {/* Forearm shell */}
        <RoundedBox args={[0.21, 0.27, 0.21]} radius={0.08} smoothness={4} position={[0.04, -0.51, 0]}>
          <meshPhysicalMaterial {...chassisMatProps} />
        </RoundedBox>
        {/* Thin neon-cyan wrist ring */}
        <mesh position={[0.04, -0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.095, 0.01, 10, 24]} />
          <meshStandardMaterial {...accentTrimMatProps} emissiveIntensity={2.0} />
        </mesh>
        {/* Hand */}
        <mesh position={[0.04, -0.71, 0]}>
          <sphereGeometry args={[0.105, 18, 18]} />
          <meshPhysicalMaterial {...chassisMatProps} />
        </mesh>
      </group>

      {/* Left Arm (outward on -X) */}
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

      {/* Articulated Layered Legs (pivoting cleanly at hip joints) */}
      {[
        { ref: leftLegRef, x: -0.22 },
        { ref: rightLegRef, x: 0.22 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, -0.54, 0]}>
          {/* Thigh armor */}
          <RoundedBox args={[0.27, 0.27, 0.29]} radius={0.09} smoothness={4} position={[0, -0.14, 0]}>
            <meshPhysicalMaterial {...chassisMatProps} />
          </RoundedBox>
          {/* Knee servo drum */}
          <mesh position={[0, -0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.1, 0.1, 0.24, 18]} />
            <meshStandardMaterial {...jointMatProps} />
          </mesh>
          {/* Lower shin */}
          <RoundedBox args={[0.25, 0.24, 0.27]} radius={0.08} smoothness={4} position={[0, -0.45, 0]}>
            <meshPhysicalMaterial {...chassisMatProps} />
          </RoundedBox>
          {/* Foot */}
          <RoundedBox args={[0.26, 0.1, 0.34]} radius={0.045} smoothness={3} position={[0, -0.59, 0.04]}>
            <meshStandardMaterial {...jointMatProps} />
          </RoundedBox>
        </group>
      ))}
        </group>
      </group>
    </group>
  );
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = ["Dance", "Flip", "Handstand", "Synapse"];

export function RobotTourGuide() {
  const [mounted, setMounted] = useState(false);
  const [roomExploreOpen, setRoomExploreOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<"tour" | "ask">("tour");
  const [isMinimized, setIsMinimized] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [botAction, setBotAction] = useState<BotAction>("wave");
  const [actionToken, setActionToken] = useState(0);
  const [pendingDanceChoice, setPendingDanceChoice] = useState(false);
  const [isSquadStageOpen, setIsSquadStageOpen] = useState(false);
  const [showCrew, setShowCrew] = useState(false);
  const [isCrewExiting, setIsCrewExiting] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Ask me anything about Mujeeb's projects, stack, AI tools, or ask me to dance!",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [aiMode, setAiMode] = useState<"gemini" | "openai" | "local" | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const pointerRef = useRef({ x: 0, y: 0 });
  const actionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const crewTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const cancelScrollRef = useRef<(() => void) | null>(null);

  const clearCrewTimers = () => {
    crewTimersRef.current.forEach((id) => clearTimeout(id));
    crewTimersRef.current = [];
  };

  const triggerAction = (nextAction: BotAction, ms?: number) => {
    setBotAction(nextAction);
    setActionToken((prev) => prev + 1);
    if (actionTimerRef.current) {
      clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    if (ms && ms > 0) {
      actionTimerRef.current = setTimeout(() => setBotAction("idle"), ms);
    }
  };

  // Called by the lead bot's GSAP timeline ONLY after the full routine + W pose hold completes
  const onActionCompleteRef = useRef<(a: BotAction) => void>(() => {});
  onActionCompleteRef.current = (completedAction: BotAction) => {
    setBotAction("idle");
    if (completedAction === "dance" && showCrew) {
      clearCrewTimers();
      setIsCrewExiting(true);
      crewTimersRef.current.push(
        setTimeout(() => {
          setShowCrew(false);
          setIsCrewExiting(false);
          setIsSquadStageOpen(false);
        }, 320)
      );
    }
  };

  const handleLeadActionComplete = (completedAction: BotAction) => {
    onActionCompleteRef.current(completedAction);
  };

  const handleDanceChoice = (withFriends: boolean) => {
    setPendingDanceChoice(false);
    setAutoPlay(false);
    soundManager.playSuccess();
    clearCrewTimers();

    if (withFriends) {
      setMessages((prev) => [
        ...prev,
        { role: "user", content: "Call friends" },
        { role: "assistant", content: "Say less! *calling the squad... full 16-beat crew Subject Three!*" },
      ]);
      setIsSquadStageOpen(true);
      setIsCrewExiting(false);
      setShowCrew(true);

      // Wait briefly for stage expansion + crew pop-in, then start everyone together
      crewTimersRef.current.push(
        setTimeout(() => {
          triggerAction("dance"); // No hardcoded end timeout — GSAP onActionComplete collapses the stage!
        }, 420)
      );
    } else {
      setMessages((prev) => [
        ...prev,
        { role: "user", content: "Dance alone" },
        { role: "assistant", content: "Got it — full solo Subject Three showcase!" },
      ]);
      triggerAction("dance"); // Driven solely by GSAP onActionComplete
    }
  };

  const triggerWave = (ms = 2200) => triggerAction("wave", ms);

  const scrollToStop = (stop: TourStop, pauseOnManualScroll = false) => {
    cancelScrollRef.current?.();
    const targetY = stop.id
      ? Math.max(0, (document.getElementById(stop.id)?.getBoundingClientRect().top ?? 0) + window.scrollY - 24)
      : 0;

    if (reducedMotion) {
      window.scrollTo({ top: targetY, behavior: "auto" });
      return;
    }

    cancelScrollRef.current = gentleScrollTo(targetY, SCROLL_DURATION_MS, () => {
      if (pauseOnManualScroll) setAutoPlay(false);
    });
  };

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onMqChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMqChange);

    // Friendly hello wave on entry
    triggerWave(2200);

    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerRef.current.y = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      mq.removeEventListener("change", onMqChange);
      window.removeEventListener("pointermove", onMove);
      if (actionTimerRef.current) clearTimeout(actionTimerRef.current);
      clearCrewTimers();
      cancelScrollRef.current?.();
    };
  }, []);

  const goToStop = (index: number) => {
    const wrapped = (index + TOUR_STOPS.length) % TOUR_STOPS.length;
    setStepIndex(wrapped);
    triggerWave(1400);
    soundManager.playClick();
    scrollToStop(TOUR_STOPS[wrapped], false);
  };

  // Auto-advance calmly every 10s when Auto Tour is enabled, and pause if user manually scrolls
  useEffect(() => {
    if (!isOpen || !autoPlay) return;

    const pauseOnUserScroll = () => setAutoPlay(false);
    window.addEventListener("wheel", pauseOnUserScroll, { passive: true });
    window.addEventListener("touchstart", pauseOnUserScroll, { passive: true });

    const timer = setTimeout(() => {
      const next = stepIndex + 1;
      if (next >= TOUR_STOPS.length) {
        setAutoPlay(false);
        return;
      }
      setStepIndex(next);
      triggerWave(1200);
      scrollToStop(TOUR_STOPS[next], true);
    }, AUTO_TOUR_DURATION_MS);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("wheel", pauseOnUserScroll);
      window.removeEventListener("touchstart", pauseOnUserScroll);
    };
  }, [isOpen, autoPlay, stepIndex]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, isThinking, pendingDanceChoice]);

  const sendQuestion = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isThinking) return;

    soundManager.playClick();
    setChatInput("");
    setAutoPlay(false);

    // Interactive two-step crew dance prompt
    if (/\b(dance|boogie|groove|subject three|kemusan)\b/i.test(text)) {
      setMessages((prev) => [
        ...prev,
        { role: "user", content: text },
        { role: "assistant", content: "Can I call my friends to dance along, or should I dance alone?" },
      ]);
      setPendingDanceChoice(true);
      triggerWave(1400);
      return;
    }

    setPendingDanceChoice(false);
    const nextHistory: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(nextHistory);
    setIsThinking(true);
    triggerWave(1600);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: nextHistory.slice(-6) }),
      });

      const data = (await res.json()) as {
        reply?: string;
        mode?: "gemini" | "openai" | "local";
        navigateTo?: string | null;
        action?: "dance" | "wave" | "spin" | "backflip" | "handstand" | null;
      };

      const reply = data.reply || "Try asking about Mujeeb's projects, skills, or contact info!";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      if (data.mode) setAiMode(data.mode);
      soundManager.playSuccess();

      if (data.action) {
        const dur =
          data.action === "dance"
            ? 4900
            : data.action === "handstand"
              ? 2900
              : data.action === "backflip"
                ? 2100
                : 2200;
        triggerAction(data.action, dur);
      }

      if (data.navigateTo) {
        const stopIdx = TOUR_STOPS.findIndex((s) => s.id === data.navigateTo);
        if (stopIdx !== -1) {
          setStepIndex(stopIdx);
          scrollToStop(TOUR_STOPS[stopIdx], false);
        } else {
          document.getElementById(data.navigateTo)?.scrollIntoView({ behavior: "smooth" });
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Connection hiccup — try asking again in a moment." },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  useEffect(() => {
    const onExplore = (e: Event) => {
      const open = (e as CustomEvent<{ open?: boolean }>).detail?.open;
      setRoomExploreOpen(Boolean(open));
    };
    window.addEventListener("webgl:explore-room", onExplore);
    return () => window.removeEventListener("webgl:explore-room", onExplore);
  }, []);

  if (!mounted || roomExploreOpen) return null;

  if (isMinimized) {
    return (
      <motion.button
        type="button"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={() => {
          setIsMinimized(false);
          setIsOpen(true);
          triggerWave(1600);
        }}
        className="fixed bottom-5 right-5 z-[9990] flex items-center gap-2 rounded-full bg-[#191B20]/95 border border-[#252830] px-4 py-2.5 text-xs font-mono font-semibold text-[#B7E34B] shadow-[0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-xl hover:border-[#B7E34B]/50 hover:text-[#F2F4F8] transition-colors"
        aria-label="Open Robot Tour Guide"
      >
        <Compass className="w-4 h-4 text-[#B7E34B]" />
        <span>Tour Guide</span>
      </motion.button>
    );
  }

  const currentStop = TOUR_STOPS[stepIndex];

  return (
    <div
      className={`fixed bottom-4 right-4 z-[9990] flex gap-2 sm:gap-3 pointer-events-none select-none ${
        isSquadStageOpen ? "flex-col items-end" : "items-end"
      }`}
    >
      {/* Speech Bubble & Guided Tour Controls */}
      <AnimatePresence mode="wait">
        {isOpen ? (
          <motion.div
            key="tour-card"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto mb-3 w-[262px] sm:w-[290px] rounded-2xl glass-card p-3.5 text-left"
          >
            {/* Minimal mode toggle: Tour | Ask */}
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-[#101114] p-0.5 border border-[#252830]">
                <button
                  type="button"
                  onClick={() => {
                    setPanelMode("tour");
                    soundManager.playClick();
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono transition-colors ${
                    panelMode === "tour"
                      ? "bg-[#B7E34B] text-[#101114] font-bold"
                      : "text-[#949AA8] hover:text-[#F2F4F8]"
                  }`}
                >
                  Tour
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setPanelMode("ask");
                    soundManager.playClick();
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono transition-colors ${
                    panelMode === "ask"
                      ? "bg-[#B7E34B] text-[#101114] font-bold"
                      : "text-[#949AA8] hover:text-[#F2F4F8]"
                  }`}
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  Ask
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {panelMode === "ask" && aiMode && (
                  <span
                    className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                      aiMode === "gemini" || aiMode === "openai"
                        ? "border-[#35C982]/35 text-[#35C982] bg-[#35C982]/10"
                        : "border-[#B7E34B]/30 text-[#B7E34B] bg-[#B7E34B]/10"
                    }`}
                  >
                    {aiMode === "gemini" || aiMode === "openai" ? "AI Live" : "Smart"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setIsOpen(false);
                  }}
                  aria-label="Close bot panel"
                  className="p-0.5 rounded text-[#949AA8] hover:text-[#F2F4F8] transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {panelMode === "tour" ? (
              <>
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#B7E34B] mb-1">
                  {stepIndex + 1}/{TOUR_STOPS.length} · {currentStop.label}
                </div>

                <p className="text-[12px] text-[#e5e8ef] leading-snug mb-3 min-h-[34px]">
                  {currentStop.message}
                </p>

                {/* Minimal hairline progress bar with calm auto-advance fill */}
                <div className="flex gap-1 mb-2.5">
                  {TOUR_STOPS.map((stop, i) => (
                    <button
                      key={stop.label}
                      type="button"
                      onClick={() => {
                        setAutoPlay(false);
                        goToStop(i);
                      }}
                      aria-label={`Go to ${stop.label}`}
                      className="relative h-[2px] flex-1 rounded-full bg-[#252830] hover:bg-[#3a404d] overflow-hidden transition-colors"
                    >
                      {i < stepIndex && <span className="absolute inset-0 bg-[#35C982]/70" />}
                      {i === stepIndex && (
                        autoPlay ? (
                          <motion.span
                            key={`fill-${stepIndex}`}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: AUTO_TOUR_DURATION_MS / 1000, ease: "linear" }}
                            style={{ transformOrigin: "left" }}
                            className="absolute inset-0 bg-[#B7E34B]"
                          />
                        ) : (
                          <span className="absolute inset-0 bg-[#B7E34B]" />
                        )
                      )}
                    </button>
                  ))}
                </div>

                {/* Minimal controls */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoPlay(false);
                        goToStop(stepIndex - 1);
                      }}
                      aria-label="Previous stop"
                      className="p-1 rounded-md text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !autoPlay;
                        setAutoPlay(next);
                        if (next && stepIndex === TOUR_STOPS.length - 1) {
                          goToStop(0);
                        }
                        soundManager.playClick();
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/8 hover:bg-white/15 text-[10px] font-mono text-cyan-200 transition-colors"
                    >
                      {autoPlay ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                      {autoPlay ? "Pause" : "Auto"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoPlay(false);
                        goToStop(stepIndex + 1);
                      }}
                      aria-label="Next stop"
                      className="p-1 rounded-md text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      setIsOpen(false);
                      setIsMinimized(true);
                    }}
                    className="text-[10px] font-mono text-neutral-400 hover:text-white transition-colors"
                  >
                    Hide
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Scrollable chat panel isolated from Lenis page smooth-scroll */}
                <div
                  ref={chatScrollRef}
                  data-lenis-prevent
                  data-lenis-prevent-wheel
                  data-lenis-prevent-touch
                  onWheel={(e) => e.stopPropagation()}
                  onTouchMove={(e) => e.stopPropagation()}
                  className="bot-chat-scroll max-h-[210px] overflow-y-auto overscroll-contain space-y-2 pr-1.5 mb-2.5 select-text"
                >
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`text-[11.5px] leading-snug rounded-xl px-2.5 py-1.5 ${
                        m.role === "user"
                          ? "bg-[#B7E34B]/18 border border-[#B7E34B]/30 text-[#F2F4F8] ml-6 text-right"
                          : "bg-[#101114] border border-[#252830] text-[#e5e8ef] mr-4"
                      }`}
                    >
                      {m.content}
                    </div>
                  ))}
                  {pendingDanceChoice && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleDanceChoice(true)}
                        className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-[#B7E34B] text-[#101114] hover:bg-[#c5ec63] transition-colors"
                      >
                        Call friends
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDanceChoice(false)}
                        className="px-3 py-1 rounded-full text-[11px] font-mono border border-[#252830] bg-[#101114] text-[#cbd0dc] hover:border-[#3a404d] hover:text-[#F2F4F8] transition-colors"
                      >
                        Dance alone
                      </button>
                    </div>
                  )}
                  {isThinking && (
                    <div className="text-[11px] font-mono text-[#B7E34B]/85 px-2 py-1">
                      thinking...
                    </div>
                  )}
                </div>

                {/* Quick prompts */}
                <div className="flex flex-wrap gap-1 mb-2">
                  {QUICK_PROMPTS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        if (chip === "Dance") {
                          soundManager.playClick();
                          setAutoPlay(false);
                          setMessages((prev) => [
                            ...prev,
                            { role: "user", content: "Hit Subject Three!" },
                            { role: "assistant", content: "Can I call my friends to dance along, or should I dance alone?" },
                          ]);
                          setPendingDanceChoice(true);
                          triggerWave(1400);
                          return;
                        }
                        if (chip === "Flip") {
                          soundManager.playSuccess();
                          setAutoPlay(false);
                          setMessages((prev) => [
                            ...prev,
                            { role: "user", content: "Do a backflip!" },
                            { role: "assistant", content: "Watch this! *executing aerial backflip sequence*" },
                          ]);
                          triggerAction("backflip", 2100);
                          return;
                        }
                        if (chip === "Handstand") {
                          soundManager.playSuccess();
                          setAutoPlay(false);
                          setMessages((prev) => [
                            ...prev,
                            { role: "user", content: "Hold a handstand!" },
                            { role: "assistant", content: "Engaging gyroscopes... *holding inverted handstand*" },
                          ]);
                          triggerAction("handstand", 2900);
                          return;
                        }
                        sendQuestion(chip);
                      }}
                      className="px-2 py-0.5 rounded-full bg-white/6 hover:bg-cyan-500/20 border border-white/10 text-[9.5px] font-mono text-neutral-300 hover:text-cyan-200 transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Input bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendQuestion(chatInput);
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-[#101114] border border-[#252830] px-2.5 py-1.5 focus-within:border-[#B7E34B]/60 transition-colors"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask about Mujeeb..."
                    className="flex-1 bg-transparent text-[11.5px] text-[#F2F4F8] placeholder:text-[#636978] outline-none border-none p-0 focus:ring-0"
                  />
                  <button
                    type="submit"
                    disabled={isThinking || !chatInput.trim()}
                    aria-label="Send message"
                    className="p-1 rounded-lg bg-[#B7E34B] hover:bg-[#c5ec63] disabled:opacity-35 text-[#101114] transition-colors"
                  >
                    <Send className="w-3 h-3" />
                  </button>
                </form>
              </>
            )}
          </motion.div>
        ) : (
          <motion.button
            key="tour-chip"
            type="button"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            onClick={() => {
              setIsOpen(true);
              triggerWave(2000);
              soundManager.playClick();
            }}
            className="pointer-events-auto mb-5 hidden sm:inline-flex items-center gap-2 rounded-full bg-[#191B20]/95 border border-[#252830] px-3.5 py-2 text-xs font-mono font-semibold text-[#F2F4F8] shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-xl hover:border-[#B7E34B]/50 hover:text-[#B7E34B] transition-all"
          >
            <span className="w-2 h-2 rounded-full bg-[#35C982]" />
            <span>Take a Tour</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Interactive 3D Robot / Expandable Crew Dance Stage */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          triggerWave(1800);
          soundManager.playClick();
        }}
        aria-label="Toggle robot tour guide"
        className={`pointer-events-auto relative rounded-2xl overflow-hidden group transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isSquadStageOpen
            ? "w-[calc(100vw-32px)] max-w-[460px] h-[230px] sm:h-[268px] glass-card !border-[#B7E34B]/45 shadow-[0_18px_48px_rgba(0,0,0,0.55),0_0_32px_rgba(183,227,75,0.16)]"
            : "w-[96px] h-[118px] sm:w-[126px] sm:h-[150px] glass-card hover:!border-[#B7E34B]/50"
        }`}
      >
        {isSquadStageOpen && (
          <div className="pointer-events-none absolute top-2.5 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#101114]/80 border border-[#B7E34B]/30 px-2.5 py-0.5 text-[9.5px] font-mono uppercase tracking-wider text-[#B7E34B]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#35C982] animate-pulse" />
            Crew Mode · Subject Three
          </div>
        )}
        {!reducedMotion ? (
          <Canvas
            camera={{ position: [0, 0.25, 4.6], fov: 40 }}
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
          >
            <CameraRig isCrewStage={isSquadStageOpen} />
            <hemisphereLight args={["#3a4252", "#0c0d10", 0.65]} />
            {/* Key light (cool white top-front-right) */}
            <directionalLight position={[4, 6, 5]} intensity={2.4} color="#f8fafc" />
            {/* Muted electric-lime rim light tracing the obsidian silhouettes */}
            <pointLight position={[-2.5, 1.5, -2.8]} intensity={3.2} color="#b7e34b" />
            <pointLight position={[2.8, 1.5, -2.5]} intensity={isSquadStageOpen ? 2.8 : 0.8} color="#35c982" />
            {/* Subtle warm-silver fill bounce */}
            <directionalLight position={[-4, 1.5, 3]} intensity={1.0} color="#dbe4c8" />
            {/* Procedural studio softbox HDRI reflections for clearcoat obsidian chassis */}
            <Environment resolution={128} frames={1}>
              <Lightformer intensity={3.0} position={[0, 4.5, 3]} scale={[9, 3.5, 1]} color="#f8fafc" />
              <Lightformer intensity={2.2} position={[-4.5, 1.2, 2]} rotation={[0, Math.PI / 3, 0]} scale={[6, 4.5, 1]} color="#e2e8f0" />
              <Lightformer intensity={2.0} position={[4.5, 0.6, -1.5]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 4.5, 1]} color="#b7e34b" />
              <Lightformer intensity={1.0} position={[0, -3.5, 2]} rotation={[-Math.PI / 2, 0, 0]} scale={[8, 6, 1]} color="#35c982" />
            </Environment>

            {/* Lead Bot (Center Front — Electric Lime signature accent) */}
            <GlossyRobot
              pointerRef={pointerRef}
              action={botAction}
              actionToken={actionToken}
              isTourActive={isOpen}
              slotPosition={isSquadStageOpen ? [0, -0.02, 0.28] : [0, -0.02, 0]}
              targetScale={0.86}
              accentColor="#b7e34b"
              eyeColor="#d2f76a"
              mouthColor="#35c982"
              onActionComplete={handleLeadActionComplete}
            />

            {/* Backup Street Dance Crew (V-formation pop-in with staggered Subject Three timing) */}
            {showCrew &&
              CREW_SPECS.map((spec) => (
                <GlossyRobot
                  key={spec.id}
                  pointerRef={pointerRef}
                  action={botAction === "dance" ? "dance" : "wave"}
                  actionToken={actionToken}
                  isTourActive={true}
                  slotPosition={[spec.x, -0.02, spec.z]}
                  targetScale={spec.scale}
                  accentColor={spec.accentColor}
                  eyeColor={spec.eyeColor}
                  mouthColor={spec.mouthColor}
                  danceDelay={spec.delay}
                  isCrewMember={true}
                  isExiting={isCrewExiting}
                />
              ))}
          </Canvas>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#B7E34B]">
            <Compass className="w-7 h-7" />
            <span className="text-[10px] font-mono uppercase tracking-wider">Tour</span>
          </div>
        )}
      </button>
    </div>
  );
}
