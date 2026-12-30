"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { ThemePalette } from "./types";
import { Targetable3D } from "./targetable-3d";

interface MiniPetRobotProps {
  palette: ThemePalette;
  onInteract?: (label: string) => void;
  presenterMixRef?: React.MutableRefObject<number>;
  travelSpeedRef?: React.MutableRefObject<number>;
  hoverboardMixRef?: React.MutableRefObject<number>;
  heroParkMixRef?: React.MutableRefObject<number>;
  deskParkMixRef?: React.MutableRefObject<number>;
}

export type DeskBotAction =
  | "roam"
  | "wave"
  | "spin"
  | "hop"
  | "dance"
  | "backflip"
  | "handstand";

// Safe open right-front desk runway (clear of desk mat x<=0.41, headset stand x>=0.65, front edge z=-0.79)
const DESK_SURFACE_Y = 0.785;
const PET_SCALE = 0.17;
// Exact sneaker sole bottom offset: (0.42 + 0.735 + 0.045 + 0.0275) * 0.17 = 0.209
const PET_GROUNDED_Y = 0.209;
// Flying/riding hoverboard dimensions (directly beneath sneaker soles)
const BOARD_RIDE_SCALE = 0.68;
const BOARD_RIDE_Y = 0.045;
const PET_BOARD_Y = PET_GROUNDED_Y + 0.053; // soles flush on foot bindings while airborne

// Dedicated rooftop hoverboard charging pad atop the PC Tower ([1.14, 0.785, -1.24], rotY=-0.44)
const BOARD_DOCK_SCALE = 0.56;
const PC_DOCK_POS: [number, number, number] = [1.14, 1.372, -1.24];
const PC_DOCK_ROT_Y = Math.PI / 2 - 0.44; // aligns elongated board neatly along PC tower roof depth

// Compact standby parking spot right beside robot's left sneaker on Hero Terminal top bezel
const BOARD_HERO_SCALE = 0.44;
const HERO_PARK_POS: [number, number, number] = [-0.29, 0.03, 0.04];
const HERO_PARK_ROT_Y = 0.22;

const WAYPOINTS: [number, number][] = [
  [0.52, -0.94],
  [0.56, -1.02],
  [0.49, -0.91],
  [0.55, -0.96],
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
 * Studio-sculpted two-tone ceramic-titanium & gunmetal 3D Lab-Bot companion.
 * High-contrast bevels, articulated hands, shoulder pauldrons, rear backpack,
 * sneaker boots, curved OLED visor, and full acrobatics / presenter choreography.
 */
export function MiniPetRobot({
  palette,
  onInteract,
  presenterMixRef,
  travelSpeedRef,
  hoverboardMixRef,
  heroParkMixRef,
  deskParkMixRef,
}: MiniPetRobotProps) {
  const petRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const hoverboardRef = useRef<THREE.Group>(null);
  const rotorRefs = useRef<(THREE.Group | null)[]>([]);
  const downwashRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const rotorSpeedRef = useRef(0);
  const haloGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const deckGlowMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const antennaMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const thrusterMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const [mood, setMood] = useState<DeskBotAction>("roam");
  const isChatOpenRef = useRef(false);
  const actionElapsedRef = useRef(0);
  const waypointIdxRef = useRef(0);
  const pauseTimerRef = useRef(1.4);
  const didIntroWaveRef = useRef(false);
  const nextBlinkRef = useRef(2.8);
  const blinkTimerRef = useRef(0);
  const lastOledDrawRef = useRef(0);

  // Live 256x160 OLED Face Canvas — renders 6 crisp expressive emotions with zero extra geometry!
  const oledFace = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      if (!ctx) return;
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
      ctx.fill();
    };

    const draw = (
      emotion: "idle" | "happy" | "hype" | "focus" | "chat" | "curious",
      t: number,
      blinkAmt: number
    ) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, 256, 160);
      // Deep obsidian OLED base
      ctx.fillStyle = "#060b10";
      ctx.fillRect(0, 0, 256, 160);

      // Subtle OLED scanline sheen
      ctx.fillStyle = "rgba(183, 227, 75, 0.03)";
      for (let y = 0; y < 160; y += 6) {
        ctx.fillRect(0, y, 256, 1);
      }

      // Soft cheek blush pips
      const blushAlpha = emotion === "happy" || emotion === "chat" ? 0.65 : 0.35;
      ctx.fillStyle = `rgba(53, 201, 130, ${blushAlpha})`;
      ctx.beginPath();
      ctx.arc(42, 108, 9, 0, Math.PI * 2);
      ctx.arc(214, 108, 9, 0, Math.PI * 2);
      ctx.fill();

      const lx = 84;
      const rx = 172;
      const ey = 68;
      const openScale = Math.max(0.12, 1 - blinkAmt);

      if (emotion === "happy") {
        // Adorable ^ ^ smiling eyes
        ctx.strokeStyle = "#B7E34B";
        ctx.lineWidth = 11;
        ctx.lineCap = "round";
        for (const cx of [lx, rx]) {
          ctx.beginPath();
          ctx.arc(cx, ey + 10, 20, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
        }
        // Bright cheerful grin
        ctx.strokeStyle = "#35C982";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(128, 104, 24, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else if (emotion === "hype") {
        // Beat-pulsing energetic wide eyes
        const pulse = 1 + Math.abs(Math.sin(t * 14)) * 0.18;
        ctx.fillStyle = "#B7E34B";
        for (const cx of [lx, rx]) {
          ctx.save();
          ctx.translate(cx, ey);
          ctx.scale(pulse, pulse);
          drawRoundedRect(-17, -23, 34, 46, 15);
          ctx.fillStyle = "#f7fee7";
          ctx.beginPath();
          ctx.arc(-5, -9, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#B7E34B";
          ctx.restore();
        }
        // Animated mini equalizer mouth
        ctx.fillStyle = "#35C982";
        for (let i = 0; i < 7; i++) {
          const h = 6 + Math.abs(Math.sin(t * 12 + i * 1.1)) * 18;
          drawRoundedRect(92 + i * 11, 122 - h * 0.5, 7, h, 3);
        }
      } else if (emotion === "focus") {
        // Sleek determined angled visor eyes (backflip / handstand / high-speed flight)
        ctx.fillStyle = "#B7E34B";
        ctx.save();
        ctx.translate(lx, ey);
        ctx.rotate(0.18);
        drawRoundedRect(-20, -14 * openScale, 40, 28 * openScale, 10);
        ctx.restore();
        ctx.save();
        ctx.translate(rx, ey);
        ctx.rotate(-0.18);
        drawRoundedRect(-20, -14 * openScale, 40, 28 * openScale, 10);
        ctx.restore();
        // Horizontal focused dash mouth
        ctx.fillStyle = "#35C982";
        drawRoundedRect(104, 113, 48, 8, 4);
      } else if (emotion === "curious") {
        // Playful asymmetric curious eyes
        ctx.fillStyle = "#B7E34B";
        drawRoundedRect(lx - 17, ey - 22 * openScale, 34, 44 * openScale, 15);
        drawRoundedRect(rx - 19, ey - 26 * openScale, 38, 52 * openScale, 17);
        ctx.fillStyle = "#f7fee7";
        ctx.beginPath();
        ctx.arc(lx - 5, ey - 10, 5, 0, Math.PI * 2);
        ctx.arc(rx - 6, ey - 12, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#35C982";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(134, 116, 10, 0, Math.PI * 2);
        ctx.stroke();
      } else if (emotion === "chat") {
        // Friendly attentive eyes + animated talking waveform mouth
        ctx.fillStyle = "#B7E34B";
        for (const cx of [lx, rx]) {
          drawRoundedRect(cx - 17, ey - 21 * openScale, 34, 42 * openScale, 15);
          if (openScale > 0.45) {
            ctx.fillStyle = "#f7fee7";
            ctx.beginPath();
            ctx.arc(cx - 5, ey - 9, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#B7E34B";
          }
        }
        ctx.fillStyle = "#35C982";
        for (let i = 0; i < 5; i++) {
          const h = 7 + Math.abs(Math.sin(t * 9 + i * 0.9)) * 16;
          drawRoundedRect(101 + i * 12, 118 - h * 0.5, 8, h, 4);
        }
      } else {
        // Default calm idle: crisp glowing rounded eyes with specular glint + gentle smile
        ctx.fillStyle = "#B7E34B";
        for (const cx of [lx, rx]) {
          drawRoundedRect(cx - 17, ey - 22 * openScale, 34, 44 * openScale, 15);
          if (openScale > 0.45) {
            ctx.fillStyle = "#ecfccb";
            ctx.beginPath();
            ctx.arc(cx - 5, ey - 9, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#B7E34B";
          }
        }
        ctx.strokeStyle = "#35C982";
        ctx.lineWidth = 7.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(128, 102, 20, 0.22 * Math.PI, 0.78 * Math.PI);
        ctx.stroke();
      }

      texture.needsUpdate = true;
    };

    draw("idle", 0, 0);
    return { texture, draw, dispose: () => texture.dispose() };
  }, []);

  useEffect(() => {
    return () => {
      oledFace.dispose();
    };
  }, [oledFace]);

  // Soft fake contact shadow texture (grounds feet cleanly with zero real-time shadow cost)
  const contactShadowTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
      grad.addColorStop(0.55, "rgba(0, 0, 0, 0.34)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      contactShadowTex.dispose();
    };
  }, [contactShadowTex]);

  // Elongated chamfered-octagon (snowboard-like) tubular geometries matching Song Xingyu's 10-motor hoverboard
  const boardGeos = useMemo(() => {
    const buildChamferedOctagonLoop = (
      hw: number,
      hd: number,
      cx: number,
      cz: number,
      y = 0
    ) => {
      // 8 chamfered vertices with slight double-point beveling for crisp straight edges & clean bends
      const verts: [number, number][] = [
        [hw - cx, hd],
        [-hw + cx, hd],
        [-hw, hd - cz],
        [-hw, -hd + cz],
        [-hw + cx, -hd],
        [hw - cx, -hd],
        [hw, -hd + cz],
        [hw, hd - cz],
      ];
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < verts.length; i++) {
        const [x0, z0] = verts[i];
        const [x1, z1] = verts[(i + 1) % verts.length];
        pts.push(
          new THREE.Vector3(
            THREE.MathUtils.lerp(x0, x1, 0.06),
            y,
            THREE.MathUtils.lerp(z0, z1, 0.06)
          )
        );
        pts.push(
          new THREE.Vector3(
            THREE.MathUtils.lerp(x0, x1, 0.94),
            y,
            THREE.MathUtils.lerp(z0, z1, 0.94)
          )
        );
      }
      return new THREE.CatmullRomCurve3(pts, true, "centripetal", 0.08);
    };

    // Elongated sideways snowboard-stance chamfered octagon (long along X between left & right boots!)
    const neonCurve = buildChamferedOctagonLoop(0.255, 0.132, 0.055, 0.048);
    const frameCurve = buildChamferedOctagonLoop(0.242, 0.12, 0.052, 0.044);
    const neonCoreGeo = new THREE.TubeGeometry(neonCurve, 96, 0.005, 10, true);
    const neonGlowGeo = new THREE.TubeGeometry(neonCurve, 96, 0.011, 10, true);
    const trussGeo = new THREE.TubeGeometry(frameCurve, 96, 0.0065, 8, true);
    const downwashGeo = new THREE.CylinderGeometry(0.016, 0.028, 0.068, 14, 1, true);

    return { neonCoreGeo, neonGlowGeo, trussGeo, downwashGeo };
  }, []);

  // Soft vertical alpha gradient texture for thruster downwash plumes
  const downwashTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0, "rgba(183, 255, 240, 0.85)");
      grad.addColorStop(0.35, "rgba(45, 212, 191, 0.42)");
      grad.addColorStop(1, "rgba(45, 212, 191, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 16, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      boardGeos.neonCoreGeo.dispose();
      boardGeos.neonGlowGeo.dispose();
      boardGeos.trussGeo.dispose();
      boardGeos.downwashGeo.dispose();
      downwashTex.dispose();
    };
  }, [boardGeos, downwashTex]);

  // Listen for external commands & AI chat state dispatched from chat / action buttons
  useEffect(() => {
    const onCommand = (e: Event) => {
      const action = (e as CustomEvent<{ action?: DeskBotAction }>).detail?.action;
      if (!action) return;
      setMood(action);
      actionElapsedRef.current = 0;
    };
    const onChat = (e: Event) => {
      const open = (e as CustomEvent<{ open?: boolean }>).detail?.open;
      isChatOpenRef.current = open === undefined ? true : Boolean(open);
    };
    window.addEventListener("deskbot:action", onCommand);
    window.addEventListener("deskbot:chat", onChat);
    return () => {
      window.removeEventListener("deskbot:action", onCommand);
      window.removeEventListener("deskbot:chat", onChat);
    };
  }, []);

  // Friendly presenter intro wave shortly after arrival on Hero
  useEffect(() => {
    if (!presenterMixRef) return;
    const id = window.setTimeout(() => {
      if (!didIntroWaveRef.current && presenterMixRef.current > 0.5) {
        didIntroWaveRef.current = true;
        setMood("wave");
        actionElapsedRef.current = 0;
      }
    }, 1100);
    return () => window.clearTimeout(id);
  }, [presenterMixRef]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const presenterMix = presenterMixRef ? presenterMixRef.current : 0;
    const isPresenting = presenterMix > 0.35;
    const boardActive = THREE.MathUtils.clamp(
      hoverboardMixRef ? hoverboardMixRef.current : 0,
      0,
      1
    );
    const heroParkMix = heroParkMixRef ? heroParkMixRef.current : 0;
    const deskParkMix = deskParkMixRef ? deskParkMixRef.current : 1;
    // Robot stands on his own two sneaker feet on Hero & Desk; lifts smoothly onto bindings in flight
    const petBaseY = THREE.MathUtils.lerp(PET_GROUNDED_Y, PET_BOARD_Y, boardActive);

    if (!petRef.current || !bodyRef.current) return;

    // Keep position mathematically synced between Hero/Hover origin [0,0,0] and Battle Station desk
    if (presenterMix > 0.001) {
      petRef.current.position.set(
        THREE.MathUtils.lerp(0.52, 0, presenterMix),
        THREE.MathUtils.lerp(DESK_SURFACE_Y, 0, presenterMix),
        THREE.MathUtils.lerp(-0.94, 0, presenterMix)
      );
    } else if (
      Math.abs(petRef.current.position.y - DESK_SURFACE_Y) > 0.005 ||
      petRef.current.position.x < 0.4 ||
      petRef.current.position.x > 0.68 ||
      petRef.current.position.z < -1.12 ||
      petRef.current.position.z > -0.82
    ) {
      petRef.current.position.set(0.52, DESK_SURFACE_Y, -0.94);
    }

    const resetLimbs = (speed = 10) => {
      const k = Math.min(1, dt * speed);
      bodyRef.current!.rotation.x = THREE.MathUtils.lerp(bodyRef.current!.rotation.x, 0, k);
      bodyRef.current!.rotation.y = THREE.MathUtils.lerp(bodyRef.current!.rotation.y, 0, k);
      bodyRef.current!.rotation.z = THREE.MathUtils.lerp(bodyRef.current!.rotation.z, 0, k);
      headRef.current && (headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0, k));
      headRef.current && (headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, Math.sin(t * 1.1) * 0.2, k));
      headRef.current && (headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, Math.sin(t * 0.7) * 0.06, k));
      leftArmRef.current && (leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.06, k));
      leftArmRef.current && (leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.2 - Math.sin(t * 1.4) * 0.04, k));
      rightArmRef.current && (rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.06, k));
      rightArmRef.current && (rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.2 + Math.sin(t * 1.4) * 0.04, k));
      leftForearmRef.current && (leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.18, k));
      rightForearmRef.current && (rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.18, k));
      leftLegRef.current && (leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, k));
      leftLegRef.current && (leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, -0.04, k));
      rightLegRef.current && (rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, k));
      rightLegRef.current && (rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0.04, k));
    };

    if (mood !== "roam") {
      actionElapsedRef.current += dt;
      // Always face the camera/visitor when waving, dancing, flipping, or doing handstands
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
      if (isPresenting) {
        // === HERO PRESENTER IDLE: Perched on Terminal bezel, tracking cursor & gesturing ===
        const pointer = state.pointer;
        const targetYaw = THREE.MathUtils.clamp(-0.26 + pointer.x * 0.24, -0.56, 0.16);
        let diff = targetYaw - petRef.current.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        petRef.current.rotation.y += diff * Math.min(1, dt * 6);

        bodyRef.current.position.y = petBaseY + Math.sin(t * 1.4) * 0.008;
        const breathe = 1 + Math.sin(t * 1.3) * 0.008;
        bodyRef.current.scale.set(PET_SCALE * (1 + Math.sin(t * 1.3) * 0.004), PET_SCALE * breathe, PET_SCALE * (1 + Math.sin(t * 1.3) * 0.004));
        const k = Math.min(1, dt * 8);
        bodyRef.current.rotation.x = THREE.MathUtils.damp(bodyRef.current.rotation.x, 0.02, 5, dt);
        bodyRef.current.rotation.y = THREE.MathUtils.damp(bodyRef.current.rotation.y, 0, 5, dt);
        bodyRef.current.rotation.z = THREE.MathUtils.damp(bodyRef.current.rotation.z, Math.sin(t * 0.9) * 0.025, 5, dt);
        headRef.current && (headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, THREE.MathUtils.clamp(pointer.x * 0.26, -0.24, 0.24), 5, dt));
        headRef.current && (headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, THREE.MathUtils.clamp(-pointer.y * 0.14, -0.12, 0.12), 5, dt));
        headRef.current && (headRef.current.rotation.z = THREE.MathUtils.damp(headRef.current.rotation.z, Math.sin(t * 0.75) * 0.04, 5, dt));
        // Expressive presenter gesture with bent elbow toward headline/terminal
        const gesture = Math.max(0, Math.sin(t * 0.85)) * 0.6;
        leftArmRef.current && (leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.32 - gesture * 0.72, k));
        leftArmRef.current && (leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.18 - gesture * 0.48, k));
        leftForearmRef.current && (leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.42 - gesture * 0.25, k));
        rightArmRef.current && (rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.22 + Math.sin(t * 1.5) * 0.05, k));
        rightArmRef.current && (rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.1, k));
        rightForearmRef.current && (rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.32, k));
        leftLegRef.current && (leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, k));
        leftLegRef.current && (leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, -0.06, k));
        rightLegRef.current && (rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, k));
        rightLegRef.current && (rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0.06, k));
        if (coreMatRef.current) {
          const boost = travelSpeedRef ? travelSpeedRef.current * 1.9 : 0;
          coreMatRef.current.emissiveIntensity = 2.0 + Math.sin(t * 3.2) * 0.35 + boost;
        }
        // Subtle aerodynamic leg tuck while boosting fast between chapters
        const boostTuck = travelSpeedRef ? travelSpeedRef.current * 0.28 : 0;
        if (boostTuck > 0.02) {
          leftLegRef.current && (leftLegRef.current.rotation.x = THREE.MathUtils.damp(leftLegRef.current.rotation.x, boostTuck, 12, dt));
          rightLegRef.current && (rightLegRef.current.rotation.x = THREE.MathUtils.damp(rightLegRef.current.rotation.x, boostTuck * 0.75, 12, dt));
          leftArmRef.current && (leftArmRef.current.rotation.x = THREE.MathUtils.damp(leftArmRef.current.rotation.x, boostTuck * 1.2, 12, dt));
          rightArmRef.current && (rightArmRef.current.rotation.x = THREE.MathUtils.damp(rightArmRef.current.rotation.x, boostTuck * 1.2, 12, dt));
        }
      } else {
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

        if (!isWalking) {
          let diff = -0.22 - petRef.current.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          petRef.current.rotation.y += diff * Math.min(1, dt * 5);
        }

        bodyRef.current.position.y =
          petBaseY +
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
      }
    } else if (mood === "wave") {
      bodyRef.current.position.y = petBaseY + Math.sin(t * 3) * 0.016;
      resetLimbs(10);
      headRef.current && (headRef.current.rotation.z = 0.14);
      rightArmRef.current && (rightArmRef.current.rotation.z = 2.2 + Math.sin(t * 10) * 0.28);
      rightArmRef.current && (rightArmRef.current.rotation.x = -0.25);
      rightForearmRef.current && (rightForearmRef.current.rotation.x = -0.3);
      coreMatRef.current && (coreMatRef.current.emissiveIntensity = 2.6);
    } else if (mood === "spin") {
      bodyRef.current.rotation.y = e * Math.PI * 2 * 1.4;
      bodyRef.current.position.y = petBaseY + Math.sin((e / ACTION_DURATION.spin) * Math.PI) * 0.18;
      leftArmRef.current && (leftArmRef.current.rotation.z = -1.25);
      rightArmRef.current && (rightArmRef.current.rotation.z = 1.25);
      coreMatRef.current && (coreMatRef.current.emissiveIntensity = 3.0);
    } else if (mood === "hop") {
      bodyRef.current.position.y = petBaseY + Math.abs(Math.sin(e * 8.5)) * 0.16;
      leftArmRef.current && (leftArmRef.current.rotation.z = -2.3);
      rightArmRef.current && (rightArmRef.current.rotation.z = 2.3);
      coreMatRef.current && (coreMatRef.current.emissiveIntensity = 2.8);
    } else if (mood === "dance") {
      // === SUBJECT THREE (KEMUSAN) 16-BEAT CHOREOGRAPHY + "W" FINISH POSE ===
      const beat = 0.23;
      const routineEnd = 16 * (beat * 2);
      const k = Math.min(1, dt * 14);

      if (e < routineEnd) {
        const beatIdx = Math.floor(e / (beat * 2));
        const phase = (e % (beat * 2)) / (beat * 2);
        const dir = beatIdx % 2 === 0 ? 1 : -1;
        const bounce = Math.sin(phase * Math.PI);

        bodyRef.current.position.y = petBaseY - 0.032 + bounce * 0.034;
        bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, -dir * 0.2, k);
        bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, dir * 0.34, k);
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0.2, k);

        leftLegRef.current && (leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, dir * 0.44, k));
        rightLegRef.current && (rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, dir * 0.44, k));
        leftLegRef.current && (leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0.26, k));
        rightLegRef.current && (rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0.26, k));

        headRef.current && (headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, -dir * 0.38, k));
        headRef.current && (headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, dir * 0.2, k));
        headRef.current && (headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0.16, k));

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

        if (coreMatRef.current) {
          coreMatRef.current.emissiveIntensity = 1.6 + (1 - phase) * 2.4;
        }
      } else {
        bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, petBaseY + 0.025, k);
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, k);
        bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, 0, k);
        bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, 0, k);
        leftLegRef.current && leftLegRef.current.rotation.set(0, 0, -0.05);
        rightLegRef.current && rightLegRef.current.rotation.set(0, 0, 0.05);
        headRef.current && headRef.current.rotation.set(-0.08, 0, 0);
        leftArmRef.current && (leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -2.25, k));
        leftArmRef.current && (leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.15, k));
        rightArmRef.current && (rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 2.25, k));
        rightArmRef.current && (rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.15, k));
        if (coreMatRef.current) coreMatRef.current.emissiveIntensity = 3.2;
      }
    } else if (mood === "backflip") {
      if (e < 0.25) {
        const p = e / 0.25;
        bodyRef.current.position.y = petBaseY - p * 0.055;
        bodyRef.current.rotation.x = p * 0.35;
        leftArmRef.current && (leftArmRef.current.rotation.x = p * 0.9);
        rightArmRef.current && (rightArmRef.current.rotation.x = p * 0.9);
        leftLegRef.current && (leftLegRef.current.rotation.x = -p * 0.45);
        rightLegRef.current && (rightLegRef.current.rotation.x = -p * 0.45);
      } else if (e < 1.15) {
        const p = (e - 0.25) / 0.9;
        const arc = Math.sin(p * Math.PI);
        bodyRef.current.position.y = petBaseY + arc * 0.36;
        bodyRef.current.rotation.x = -p * Math.PI * 2;
        const tuck = Math.sin(p * Math.PI);
        leftLegRef.current && (leftLegRef.current.rotation.x = -tuck * 1.1);
        rightLegRef.current && (rightLegRef.current.rotation.x = -tuck * 1.1);
        leftArmRef.current && (leftArmRef.current.rotation.x = -tuck * 1.2);
        rightArmRef.current && (rightArmRef.current.rotation.x = -tuck * 1.2);
        if (coreMatRef.current) coreMatRef.current.emissiveIntensity = 3.8;
      } else {
        const p = (e - 1.15) / 0.4;
        bodyRef.current.position.y = petBaseY - Math.sin(p * Math.PI) * 0.04;
        resetLimbs(14);
      }
    } else if (mood === "handstand") {
      const k = Math.min(1, dt * 10);
      if (e < 0.55) {
        const p = e / 0.55;
        const ease = p * p * (3 - 2 * p);
        bodyRef.current.rotation.z = ease * Math.PI;
        bodyRef.current.position.y = petBaseY + ease * 0.14;
      } else if (e < 2.25) {
        bodyRef.current.rotation.z = Math.PI;
        bodyRef.current.position.y = petBaseY + 0.14 + Math.sin(e * 6) * 0.012;
        const kick = Math.sin((e - 0.55) * 9) * 0.52;
        leftLegRef.current && (leftLegRef.current.rotation.x = kick);
        rightLegRef.current && (rightLegRef.current.rotation.x = -kick);
        leftArmRef.current && (leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.1, k));
        rightArmRef.current && (rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.1, k));
        if (coreMatRef.current) coreMatRef.current.emissiveIntensity = 2.8;
      } else {
        const p = (e - 2.25) / 0.65;
        const ease = p * p * (3 - 2 * p);
        bodyRef.current.rotation.z = Math.PI + ease * Math.PI;
        bodyRef.current.position.y = petBaseY + (1 - ease) * 0.14;
      }
    }

    // Natural irregular eye blink + throttled live OLED face expression rendering (~12 fps)
    blinkTimerRef.current += dt;
    let blinkAmt = 0;
    if (blinkTimerRef.current >= nextBlinkRef.current) {
      const into = blinkTimerRef.current - nextBlinkRef.current;
      if (into < 0.14) {
        blinkAmt = Math.sin((into / 0.14) * Math.PI);
      } else {
        blinkTimerRef.current = 0;
        nextBlinkRef.current = 2.4 + Math.random() * 2.8;
      }
    }

    const boostAmt = travelSpeedRef ? travelSpeedRef.current : 0;
    const faceEmotion: "idle" | "happy" | "hype" | "focus" | "chat" | "curious" =
      mood === "dance"
        ? "hype"
        : mood === "wave" || mood === "hop"
          ? "happy"
          : mood === "backflip" || mood === "handstand" || boostAmt > 0.35
            ? "focus"
            : mood === "spin"
              ? "curious"
              : isChatOpenRef.current
                ? "chat"
                : "idle";

    if (t - lastOledDrawRef.current > 0.08) {
      lastOledDrawRef.current = t;
      oledFace.draw(faceEmotion, t, blinkAmt);
    }

    // Sync antenna orb & backpack thruster nozzles with mood & boost velocity
    if (antennaMatRef.current) {
      antennaMatRef.current.emissive.set(
        faceEmotion === "hype" || boostAmt > 0.35 ? "#B7E34B" : palette.primary
      );
      antennaMatRef.current.emissiveIntensity =
        1.5 + boostAmt * 2.0 + (faceEmotion === "chat" ? Math.abs(Math.sin(t * 7)) * 1.1 : Math.sin(t * 3) * 0.25);
    }
    if (thrusterMatRef.current) {
      thrusterMatRef.current.opacity = 0.25 + boostAmt * 0.72;
      thrusterMatRef.current.color.set(boostAmt > 0.35 ? "#B7E34B" : "#35C982");
    }

    // Single REAL physical 10-motor hoverboard:
    // - Hero perch: parked flat beside robot's left sneaker on Terminal bezel (0 RPM standby)
    // - Scroll flight: slides cleanly under sneaker boots, spools up all 10 rotors & carves down margins
    // - Battle Station desk: flies onto the dedicated charging pad atop the PC Tower & powers down to standby!
    const targetRpm = boardActive > 0.05 ? 28 + boostAmt * 42 : 0;
    rotorSpeedRef.current = THREE.MathUtils.damp(rotorSpeedRef.current, targetRpm, boardActive > 0.05 ? 8 : 3.2, dt);

    if (hoverboardRef.current) {
      hoverboardRef.current.visible = true;

      // Start from active riding position right under petRef's feet
      let bx = petRef.current.position.x;
      let by = petRef.current.position.y + BOARD_RIDE_Y + (boardActive > 0.05 ? Math.sin(t * 4.5) * 0.005 * boardActive : 0);
      let bz = petRef.current.position.z + 0.01;
      let bScale = BOARD_RIDE_SCALE;
      let bRotX = boardActive * 0.22;
      let bRotY = petRef.current.rotation.y + boardActive * (-0.2 + Math.sin(t * 1.4) * 0.05);
      let bRotZ = boardActive * Math.sin(t * 2.1) * 0.032;

      // Blend cleanly to Hero Terminal bezel standby parking spot
      if (heroParkMix > 0.001) {
        const arc = Math.sin(heroParkMix * Math.PI) * 0.04;
        bx = THREE.MathUtils.lerp(bx, HERO_PARK_POS[0], heroParkMix);
        by = THREE.MathUtils.lerp(by, HERO_PARK_POS[1], heroParkMix) + arc;
        bz = THREE.MathUtils.lerp(bz, HERO_PARK_POS[2], heroParkMix);
        bScale = THREE.MathUtils.lerp(bScale, BOARD_HERO_SCALE, heroParkMix);
        bRotX = THREE.MathUtils.lerp(bRotX, 0, heroParkMix);
        bRotY = THREE.MathUtils.lerp(bRotY, HERO_PARK_ROT_Y, heroParkMix);
        bRotZ = THREE.MathUtils.lerp(bRotZ, 0, heroParkMix);
      }

      // Blend cleanly to PC Tower rooftop charging pad when docked at Battle Station
      if (deskParkMix > 0.001) {
        const arc = Math.sin(deskParkMix * Math.PI) * 0.14;
        bx = THREE.MathUtils.lerp(bx, PC_DOCK_POS[0], deskParkMix);
        by = THREE.MathUtils.lerp(by, PC_DOCK_POS[1], deskParkMix) + arc;
        bz = THREE.MathUtils.lerp(bz, PC_DOCK_POS[2], deskParkMix);
        bScale = THREE.MathUtils.lerp(bScale, BOARD_DOCK_SCALE, deskParkMix);
        bRotX = THREE.MathUtils.lerp(bRotX, 0, deskParkMix);
        bRotY = THREE.MathUtils.lerp(bRotY, PC_DOCK_ROT_Y, deskParkMix);
        bRotZ = THREE.MathUtils.lerp(bRotZ, 0, deskParkMix);
      }

      hoverboardRef.current.position.set(bx, by, bz);
      hoverboardRef.current.scale.setScalar(bScale);
      hoverboardRef.current.rotation.set(bRotX, bRotY, bRotZ);

      const spinStep = dt * rotorSpeedRef.current;
      for (let i = 0; i < 10; i++) {
        const rotor = rotorRefs.current[i];
        if (rotor && spinStep > 0.0005) {
          rotor.rotation.y += i % 2 === 0 ? spinStep : -spinStep;
        }
        const dw = downwashRefs.current[i];
        if (dw) {
          dw.opacity =
            boardActive > 0.04
              ? (0.32 + boostAmt * 0.48 + Math.sin(t * 14 + i) * 0.05) * boardActive
              : 0;
        }
      }
    }
    if (haloGlowMatRef.current) {
      haloGlowMatRef.current.opacity = THREE.MathUtils.lerp(
        0.08 + Math.sin(t * 2.2) * 0.03, // calm standby breath while parked on dock
        0.3 + boostAmt * 0.2 + Math.sin(t * 6) * 0.04, // bright flight glow
        boardActive
      );
    }
    if (deckGlowMatRef.current) {
      deckGlowMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        0.55 + Math.sin(t * 2.2) * 0.14, // dim standby cyan LED on charging dock
        2.35 + boostAmt * 2.0, // full neon brightness when airborne
        boardActive
      );
    }
  });

  const handlePetClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setMood("wave");
    actionElapsedRef.current = 0;
    window.dispatchEvent(new CustomEvent("deskbot:chat", { detail: { open: true } }));
    onInteract?.("AI Ready — Ask or pick a move!");
  };

  // Five-material studio-grade look-dev system (clear separation of ceramic vs metal vs gunmetal vs glass)
  const shellMatProps = {
    color: "#cfd9df", // Satin ceramic armor
    metalness: 0.2,
    roughness: 0.32,
    clearcoat: 0.42,
    clearcoatRoughness: 0.26,
  };

  const secondaryShellMatProps = {
    color: "#7b8a97", // Brushed titanium silver trim
    metalness: 0.72,
    roughness: 0.26,
  };

  const jointMatProps = {
    color: "#1f2730", // Gunmetal mechanical joint housings
    metalness: 0.65,
    roughness: 0.42,
  };

  const visorMatProps = {
    color: "#080d13", // Obsidian curved OLED glass
    metalness: 0.25,
    roughness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  };

  const limeGlowProps = {
    color: "#B7E34B",
    emissive: "#B7E34B",
    emissiveIntensity: 1.75,
    toneMapped: false,
  };

  const emeraldGlowProps = {
    color: palette.primary,
    emissive: palette.primary,
    emissiveIntensity: 1.8,
    toneMapped: false,
  };

  // Helper renders an articulated sculpted arm with pauldron, elbow disc, flared cuff & mitt hand
  const renderArm = (side: "left" | "right") => {
    const s = side === "left" ? -1 : 1;
    const armRef = side === "left" ? leftArmRef : rightArmRef;
    const forearmRef = side === "left" ? leftForearmRef : rightForearmRef;

    return (
      <group ref={armRef} position={[s * 0.56, 0.38, 0]}>
        {/* Inner shoulder ball joint */}
        <mesh>
          <sphereGeometry args={[0.125, 20, 20]} />
          <meshStandardMaterial {...jointMatProps} />
        </mesh>
        {/* Sculpted titanium shoulder pauldron cap */}
        <RoundedBox
          args={[0.25, 0.19, 0.24]}
          radius={0.085}
          smoothness={2}
          position={[s * 0.055, 0.06, 0]}
          rotation={[0, 0, s * -0.22]}
        >
          <meshPhysicalMaterial {...shellMatProps} />
        </RoundedBox>
        {/* Upper arm armor sleeve */}
        <RoundedBox args={[0.15, 0.24, 0.15]} radius={0.065} smoothness={2} position={[s * 0.03, -0.16, 0]}>
          <meshStandardMaterial {...secondaryShellMatProps} />
        </RoundedBox>
        {/* Forearm pivot group (bends naturally at elbow!) */}
        <group ref={forearmRef} position={[s * 0.03, -0.31, 0]}>
          {/* Exposed elbow disc joint + silver retaining rings */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.078, 0.078, 0.145, 18]} />
            <meshStandardMaterial {...jointMatProps} />
          </mesh>
          {[-0.074, 0.074].map((rx) => (
            <mesh key={rx} position={[rx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.068, 0.008, 8, 18]} />
              <meshStandardMaterial {...secondaryShellMatProps} />
            </mesh>
          ))}
          {/* Tapered flared ceramic forearm cuff */}
          <RoundedBox args={[0.185, 0.27, 0.185]} radius={0.075} smoothness={2} position={[0, -0.17, 0]}>
            <meshPhysicalMaterial {...shellMatProps} />
          </RoundedBox>
          {/* Glowing wrist ring */}
          <mesh position={[0, -0.275, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.088, 0.012, 10, 24]} />
            <meshStandardMaterial {...emeraldGlowProps} />
          </mesh>
          {/* Sculpted hand (palm + thumb + curled finger mitt) */}
          <group position={[0, -0.365, 0.01]}>
            <RoundedBox args={[0.14, 0.13, 0.09]} radius={0.04} smoothness={2}>
              <meshStandardMaterial {...jointMatProps} />
            </RoundedBox>
            {/* Rounded finger pad */}
            <RoundedBox args={[0.125, 0.075, 0.072]} radius={0.032} smoothness={2} position={[0, -0.072, 0.018]} rotation={[0.25, 0, 0]}>
              <meshPhysicalMaterial {...shellMatProps} />
            </RoundedBox>
            {/* Sculpted opposing thumb */}
            <RoundedBox args={[0.052, 0.078, 0.055]} radius={0.024} smoothness={2} position={[-s * 0.075, -0.005, 0.025]} rotation={[0.2, 0, s * 0.55]}>
              <meshPhysicalMaterial {...shellMatProps} />
            </RoundedBox>
          </group>
        </group>
      </group>
    );
  };

  // Helper renders a sculpted armored leg with thigh plate, knee cap, shin guard & futuristic sneaker boot
  const renderLeg = (side: "left" | "right") => {
    const s = side === "left" ? -1 : 1;
    const legRef = side === "left" ? leftLegRef : rightLegRef;

    return (
      <group ref={legRef} position={[s * 0.215, -0.42, 0]}>
        {/* Hip socket ball */}
        <mesh position={[0, -0.02, 0]}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial {...jointMatProps} />
        </mesh>
        {/* Sculpted thigh armor */}
        <RoundedBox args={[0.215, 0.29, 0.23]} radius={0.085} smoothness={2} position={[0, -0.17, 0]}>
          <meshPhysicalMaterial {...shellMatProps} />
        </RoundedBox>
        {/* Exposed knee joint cylinder + silver retaining rings + titanium knee cap */}
        <mesh position={[0, -0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.082, 0.082, 0.165, 18]} />
          <meshStandardMaterial {...jointMatProps} />
        </mesh>
        {[-0.084, 0.084].map((rx) => (
          <mesh key={rx} position={[rx, -0.34, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.074, 0.009, 8, 18]} />
            <meshStandardMaterial {...secondaryShellMatProps} />
          </mesh>
        ))}
        <RoundedBox args={[0.135, 0.11, 0.085]} radius={0.04} smoothness={2} position={[0, -0.34, 0.105]}>
          <meshStandardMaterial {...secondaryShellMatProps} />
        </RoundedBox>
        {/* Armored tapered shin guard */}
        <RoundedBox args={[0.225, 0.31, 0.24]} radius={0.085} smoothness={2} position={[0, -0.52, -0.01]}>
          <meshPhysicalMaterial {...shellMatProps} />
        </RoundedBox>
        {/* Ankle cuff */}
        <mesh position={[0, -0.66, 0]}>
          <cylinderGeometry args={[0.09, 0.095, 0.075, 18]} />
          <meshStandardMaterial {...jointMatProps} />
        </mesh>
        {/* Sculpted futuristic sneaker boot */}
        <group position={[0, -0.735, 0.055]}>
          {/* Boot upper */}
          <RoundedBox args={[0.26, 0.14, 0.38]} radius={0.065} smoothness={2} position={[0, 0.02, 0]}>
            <meshPhysicalMaterial {...shellMatProps} />
          </RoundedBox>
          {/* Toe accent stripe */}
          <RoundedBox args={[0.22, 0.055, 0.12]} radius={0.026} smoothness={2} position={[0, -0.005, 0.135]}>
            <meshStandardMaterial {...secondaryShellMatProps} />
          </RoundedBox>
          {/* Dark sole tread */}
          <RoundedBox args={[0.275, 0.055, 0.40]} radius={0.025} smoothness={2} position={[0, -0.045, 0]}>
            <meshStandardMaterial {...jointMatProps} />
          </RoundedBox>
          {/* Subtle glowing emerald sole rim */}
          <RoundedBox args={[0.28, 0.016, 0.405]} radius={0.008} smoothness={1} position={[0, -0.022, 0]}>
            <meshStandardMaterial {...emeraldGlowProps} emissiveIntensity={1.2} />
          </RoundedBox>
        </group>
      </group>
    );
  };

  return (
    <group>
      {/* Song Xingyu ("Amazing Ayu") 10-Motor Flying Hoverboard — sibling of robot so it parks independently on the PC Tower dock or Hero bezel! */}
      <group
        ref={hoverboardRef}
        position={PC_DOCK_POS}
        rotation={[0, PC_DOCK_ROT_Y, 0]}
        scale={BOARD_DOCK_SCALE}
      >
          {/* Narrow Longitudinal Central Spine Truss running nose-to-tail (left -X to right +X) */}
          <RoundedBox args={[0.47, 0.016, 0.068]} radius={0.005} smoothness={2} position={[0, -0.008, 0]}>
            <meshPhysicalMaterial {...shellMatProps} />
          </RoundedBox>
          <RoundedBox args={[0.4, 0.014, 0.052]} radius={0.004} smoothness={1} position={[0, -0.02, 0]}>
            <meshStandardMaterial {...jointMatProps} roughness={0.5} metalness={0.68} />
          </RoundedBox>

          {/* Signature Boxy White Ceramic Battery / Electronics Bay RIGHT BETWEEN the rider's left & right legs! */}
          <group position={[0, 0.022, 0]}>
            <RoundedBox args={[0.042, 0.05, 0.112]} radius={0.006} smoothness={2}>
              <meshPhysicalMaterial {...shellMatProps} />
            </RoundedBox>
            {/* Dark side intake vent slots */}
            {[-0.022, 0.022].map((vx) => (
              <mesh key={vx} position={[vx, 0.004, 0]}>
                <boxGeometry args={[0.003, 0.02, 0.068]} />
                <meshStandardMaterial color="#101418" roughness={0.85} />
              </mesh>
            ))}
            {/* Tiny green/lime charge-level status LEDs on front face */}
            {[-0.018, 0, 0.018].map((lz, idx) => (
              <mesh key={lz} position={[0, 0.026, lz]}>
                <boxGeometry args={[0.014, 0.003, 0.008]} />
                <meshBasicMaterial color={idx === 2 ? "#B7E34B" : "#35C982"} toneMapped={false} />
              </mesh>
            ))}
          </group>

          {/* Dual Snowboard Foot Bindings / Anti-Slip Pads directly beneath left & right sneaker boots */}
          {[-0.068, 0.068].map((fx, i) => (
            <group key={fx} position={[fx, 0.002, 0]} rotation={[0, i === 0 ? 0.14 : -0.14, 0]}>
              <RoundedBox args={[0.072, 0.012, 0.105]} radius={0.004} smoothness={1}>
                <meshStandardMaterial {...secondaryShellMatProps} />
              </RoundedBox>
              {[-0.032, 0, 0.032].map((gz) => (
                <RoundedBox key={gz} args={[0.062, 0.004, 0.018]} radius={0.002} smoothness={1} position={[0, 0.008, gz]}>
                  <meshStandardMaterial color="#14191f" roughness={0.92} metalness={0.08} />
                </RoundedBox>
              ))}
            </group>
          ))}

          {/* Elongated Chamfered-Octagon Structural Outer Truss Frame */}
          <mesh geometry={boardGeos.trussGeo} position={[0, -0.009, 0]}>
            <meshPhysicalMaterial {...shellMatProps} />
          </mesh>

          {/* Continuous Cyan LED Perimeter Halo Tube + Soft Additive Glow Sleeve */}
          <mesh geometry={boardGeos.neonCoreGeo} position={[0, -0.004, 0]}>
            <meshStandardMaterial
              ref={deckGlowMatRef}
              color="#ccfbf1"
              emissive="#2dd4bf"
              emissiveIntensity={2.35}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={boardGeos.neonGlowGeo} position={[0, -0.004, 0]}>
            <meshBasicMaterial
              ref={haloGlowMatRef}
              color="#5eead4"
              transparent
              opacity={0.3}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {/* Transverse Cross-Brace Struts connecting central spine to octagonal outer frame */}
          {[-0.145, -0.048, 0.048, 0.145].map((bx) => (
            <group key={bx}>
              <mesh position={[bx, -0.011, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.0048, 0.0048, 0.24, 10]} />
                <meshStandardMaterial {...secondaryShellMatProps} />
              </mesh>
              {[-0.12, 0.12].map((cz) => (
                <mesh key={cz} position={[bx, -0.008, cz]}>
                  <cylinderGeometry args={[0.009, 0.009, 0.015, 10]} />
                  <meshStandardMaterial {...jointMatProps} />
                </mesh>
              ))}
            </group>
          ))}

          {/* Low-Profile Vertical Landing Skid Legs extending downward from outer frame */}
          {(
            [
              [-0.145, -0.11],
              [-0.145, 0.11],
              [0.145, -0.11],
              [0.145, 0.11],
            ] as [number, number][]
          ).map(([lx, lz], i) => (
            <group key={i} position={[lx, -0.036, lz]}>
              <mesh>
                <cylinderGeometry args={[0.0045, 0.0045, 0.048, 8]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <mesh position={[0, -0.024, 0]}>
                <sphereGeometry args={[0.0068, 8, 8]} />
                <meshStandardMaterial color="#0d1117" roughness={0.9} />
              </mesh>
            </group>
          ))}

          {/* EXACTLY 10 Radial Carbon-Fiber Motor Arms: 4 Front + 4 Back + 1 Nose (-X) + 1 Tail (+X) */}
          {(
            [
              // 4 Front long-side booms (+Z)
              [-0.145, 0.198],
              [-0.048, 0.208],
              [0.048, 0.208],
              [0.145, 0.198],
              // 4 Rear long-side booms (-Z)
              [-0.145, -0.198],
              [-0.048, -0.208],
              [0.048, -0.208],
              [0.145, -0.198],
              // 1 Left nose boom (-X) + 1 Right tail boom (+X)
              [-0.315, 0.0],
              [0.315, 0.0],
            ] as [number, number][]
          ).map(([tx, tz], i) => {
            const len = Math.hypot(tx, tz);
            const ang = Math.atan2(tx, tz);
            return (
              <group key={i}>
                {/* Cylindrical carbon-fiber boom arm */}
                <mesh
                  position={[tx * 0.5, -0.017, tz * 0.5]}
                  rotation={[Math.PI / 2, 0, -ang]}
                >
                  <cylinderGeometry args={[0.005, 0.0068, len, 10]} />
                  <meshStandardMaterial color="#1a2027" roughness={0.38} metalness={0.55} />
                </mesh>
                {/* Thin amber brushless ESC power lead hugging underside of boom */}
                <mesh
                  position={[tx * 0.55, -0.023, tz * 0.55]}
                  rotation={[Math.PI / 2, 0, -ang]}
                >
                  <cylinderGeometry args={[0.0017, 0.0017, len * 0.85, 6]} />
                  <meshStandardMaterial color="#d97706" roughness={0.55} metalness={0.3} />
                </mesh>
                {/* Machined root clamp collar */}
                <mesh
                  position={[tx * 0.26, -0.017, tz * 0.26]}
                  rotation={[Math.PI / 2, 0, -ang]}
                >
                  <cylinderGeometry args={[0.0105, 0.0105, 0.013, 10]} />
                  <meshStandardMaterial {...secondaryShellMatProps} />
                </mesh>

                {/* Underslung Brushless Ducted Motor Pod + Low-Profile Vertical Landing Mount */}
                <group position={[tx, -0.026, tz]}>
                  <RoundedBox args={[0.028, 0.013, 0.028]} radius={0.004} smoothness={1} position={[0, 0.012, 0]}>
                    <meshStandardMaterial {...jointMatProps} />
                  </RoundedBox>
                  {/* Exposed copper-wound brushless stator bell */}
                  <mesh position={[0, 0.001, 0]}>
                    <cylinderGeometry args={[0.0155, 0.0155, 0.0095, 16]} />
                    <meshStandardMaterial color="#c26e22" metalness={0.85} roughness={0.28} />
                  </mesh>
                  {/* Machined aluminum cooling collar */}
                  <mesh position={[0, 0.0065, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.0162, 0.0026, 8, 16]} />
                    <meshStandardMaterial {...secondaryShellMatProps} />
                  </mesh>
                  {/* Outer cylindrical duct shroud */}
                  <mesh position={[0, -0.014, 0]}>
                    <cylinderGeometry args={[0.023, 0.02, 0.021, 18, 1, true]} />
                    <meshStandardMaterial {...jointMatProps} side={THREE.DoubleSide} />
                  </mesh>
                  {/* Bottom duct lip ring */}
                  <mesh position={[0, -0.024, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.02, 0.0024, 8, 18]} />
                    <meshStandardMaterial {...secondaryShellMatProps} />
                  </mesh>

                  {/* Spinning 3-Blade Micro-Rotor Assembly + Motion Blur Disc */}
                  <group
                    ref={(el) => {
                      rotorRefs.current[i] = el;
                    }}
                    position={[0, -0.012, 0]}
                  >
                    <mesh>
                      <cylinderGeometry args={[0.0055, 0.0055, 0.009, 10]} />
                      <meshStandardMaterial {...secondaryShellMatProps} />
                    </mesh>
                    {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ba) => (
                      <mesh key={ba} position={[Math.sin(ba) * 0.01, 0, Math.cos(ba) * 0.01]} rotation={[0.18, ba, 0]}>
                        <boxGeometry args={[0.0042, 0.0014, 0.0175]} />
                        <meshStandardMaterial color="#0b0f14" roughness={0.35} metalness={0.5} />
                      </mesh>
                    ))}
                    <mesh rotation={[-Math.PI / 2, 0, 0]}>
                      <circleGeometry args={[0.0195, 16]} />
                      <meshBasicMaterial color="#99f6e4" transparent opacity={0.14} side={THREE.DoubleSide} />
                    </mesh>
                  </group>

                  {/* Soft Vertical Cyan-Emerald Plasma Downwash Exhaust Cone */}
                  <mesh geometry={boardGeos.downwashGeo} position={[0, -0.058, 0]}>
                    <meshBasicMaterial
                      ref={(el) => {
                        downwashRefs.current[i] = el;
                      }}
                      map={downwashTex}
                      color="#5eead4"
                      transparent
                      opacity={0.38}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                      toneMapped={false}
                    />
                  </mesh>
                </group>
              </group>
            );
          })}
        </group>

      {/* Studio-sculpted robot body — stands cleanly on its own sneaker feet when parked on Hero bezel or Battle Station desk! */}
      <Targetable3D
        label="MUJEEB AI"
        meta="AI · DANCE · BACKFLIP · CLICK TO CHAT"
        status="AI LIVE"
      >
        <group
          ref={petRef}
          position={[0.52, DESK_SURFACE_Y, -0.94]}
          rotation={[0, -0.25, 0]}
          onClick={handlePetClick}
        >
          {/* Compact grounded contact shadow + subtle lime ring right beneath sneakers */}
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.24, 0.18]} />
            <meshBasicMaterial map={contactShadowTex} transparent opacity={0.78} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.105, 0.118, 36]} />
            <meshBasicMaterial color="#B7E34B" transparent opacity={0.22} />
          </mesh>

          <group ref={bodyRef} scale={PET_SCALE} position={[0, PET_GROUNDED_Y, 0]}>
          {/* === HEAD & SCULPTED HELMET === */}
          <group ref={headRef} position={[0, 1.05, 0]}>
            {/* Main ceramic-titanium helmet shell */}
            <RoundedBox args={[0.78, 0.72, 0.66]} radius={0.3} smoothness={3}>
              <meshPhysicalMaterial {...shellMatProps} />
            </RoundedBox>
            {/* Subtle brushed crown ridge fin */}
            <RoundedBox args={[0.12, 0.09, 0.42]} radius={0.04} smoothness={2} position={[0, 0.35, -0.02]}>
              <meshStandardMaterial {...secondaryShellMatProps} />
            </RoundedBox>
            {/* Cute sleek antenna mast with glowing lime orb */}
            <group position={[0.21, 0.36, -0.04]} rotation={[0, 0, -0.22]}>
              <mesh position={[0, 0.09, 0]}>
                <cylinderGeometry args={[0.018, 0.026, 0.18, 12]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <mesh position={[0, 0.2, 0]}>
                <sphereGeometry args={[0.048, 16, 16]} />
                <meshStandardMaterial ref={antennaMatRef} {...limeGlowProps} />
              </mesh>
            </group>

            {/* Sleek brushed-titanium forehead brow trim seam */}
            <RoundedBox args={[0.56, 0.032, 0.06]} radius={0.015} smoothness={1} position={[0, 0.275, 0.29]}>
              <meshStandardMaterial {...secondaryShellMatProps} />
            </RoundedBox>

            {/* Recessed dark titanium visor bezel */}
            <RoundedBox args={[0.64, 0.44, 0.14]} radius={0.14} smoothness={2} position={[0, 0.015, 0.26]}>
              <meshStandardMaterial {...jointMatProps} />
            </RoundedBox>
            {/* Glossy obsidian OLED visor glass */}
            <RoundedBox args={[0.56, 0.36, 0.05]} radius={0.11} smoothness={2} position={[0, 0.015, 0.315]}>
              <meshPhysicalMaterial {...visorMatProps} />
            </RoundedBox>

            {/* Live Dynamic Expressive OLED Face Screen (6 emotions + blinks + talking wave) */}
            <mesh position={[0, 0.015, 0.343]}>
              <planeGeometry args={[0.48, 0.3]} />
              <meshBasicMaterial map={oledFace.texture} toneMapped={false} />
            </mesh>

            {/* Sleek headset comms mic boom curving from left ear-pod toward cheek */}
            <group position={[-0.39, -0.02, 0.08]}>
              <mesh position={[0.05, -0.04, 0.12]} rotation={[Math.PI * 0.46, 0, -0.35]}>
                <cylinderGeometry args={[0.011, 0.013, 0.28, 10]} />
                <meshStandardMaterial {...jointMatProps} />
              </mesh>
              <mesh position={[0.1, -0.06, 0.255]}>
                <sphereGeometry args={[0.022, 10, 10]} />
                <meshBasicMaterial color="#35C982" toneMapped={false} />
              </mesh>
            </group>

            {/* Sculpted Layered Headphone Ear-Pods */}
            {[-0.41, 0.41].map((xPos) => (
              <group key={xPos} position={[xPos, 0.025, 0]} rotation={[0, 0, Math.PI / 2]}>
                <mesh>
                  <cylinderGeometry args={[0.145, 0.145, 0.095, 24]} />
                  <meshStandardMaterial {...jointMatProps} />
                </mesh>
                <mesh position={[0, xPos < 0 ? 0.02 : -0.02, 0]}>
                  <cylinderGeometry args={[0.11, 0.11, 0.09, 20]} />
                  <meshStandardMaterial {...secondaryShellMatProps} />
                </mesh>
                <mesh position={[0, xPos < 0 ? 0.055 : -0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.088, 0.012, 10, 24]} />
                  <meshStandardMaterial {...emeraldGlowProps} />
                </mesh>
              </group>
            ))}
          </group>

          {/* === ARTICULATED NECK & COLLAR === */}
          <group position={[0, 0.65, 0]}>
            <mesh>
              <cylinderGeometry args={[0.115, 0.155, 0.19, 20]} />
              <meshStandardMaterial {...jointMatProps} />
            </mesh>
            <mesh position={[0, -0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.195, 0.016, 10, 28]} />
              <meshStandardMaterial {...emeraldGlowProps} />
            </mesh>
          </group>

          {/* === SCULPTED TWO-TONE TORSO + REAR BACKPACK === */}
          <group>
            {/* Dark inner structural core */}
            <RoundedBox args={[0.78, 0.88, 0.48]} radius={0.2} smoothness={2} position={[0, 0.1, 0]}>
              <meshStandardMaterial {...jointMatProps} />
            </RoundedBox>
            {/* Sculpted ceramic-titanium outer chest shell */}
            <RoundedBox args={[0.88, 0.62, 0.56]} radius={0.22} smoothness={3} position={[0, 0.24, 0]}>
              <meshPhysicalMaterial {...shellMatProps} />
            </RoundedBox>
            {/* Front beveled sternum plate */}
            <RoundedBox args={[0.58, 0.44, 0.12]} radius={0.11} smoothness={2} position={[0, 0.26, 0.25]}>
              <meshStandardMaterial {...secondaryShellMatProps} />
            </RoundedBox>
            {/* Recessed Chest Telemetry Arc Core */}
            <mesh position={[0, 0.26, 0.315]}>
              <torusGeometry args={[0.12, 0.022, 12, 28]} />
              <meshStandardMaterial {...jointMatProps} />
            </mesh>
            <mesh position={[0, 0.26, 0.322]}>
              <ringGeometry args={[0.068, 0.102, 28]} />
              <meshStandardMaterial
                ref={coreMatRef}
                color="#B7E34B"
                emissive="#B7E34B"
                emissiveIntensity={2.0}
                toneMapped={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 0.26, 0.326]}>
              <circleGeometry args={[0.036, 20]} />
              <meshStandardMaterial {...emeraldGlowProps} />
            </mesh>
            {/* Subtle collar shoulder trim pips */}
            {[-0.24, 0.24].map((x) => (
              <RoundedBox key={x} args={[0.09, 0.025, 0.025]} radius={0.01} smoothness={1} position={[x, 0.44, 0.26]}>
                <meshStandardMaterial {...emeraldGlowProps} emissiveIntensity={1.6} />
              </RoundedBox>
            ))}

            {/* Sculpted Rear Telemetry Backpack (looks great during spins & backflips!) */}
            <group position={[0, 0.24, -0.32]}>
              <RoundedBox args={[0.56, 0.5, 0.2]} radius={0.08} smoothness={2}>
                <meshStandardMaterial {...secondaryShellMatProps} />
              </RoundedBox>
              <RoundedBox args={[0.42, 0.34, 0.06]} radius={0.05} smoothness={2} position={[0, 0, -0.1]}>
                <meshStandardMaterial {...jointMatProps} />
              </RoundedBox>
              {[-0.1, 0, 0.1].map((px, i) => (
                <mesh key={px} position={[px, 0.06, -0.135]}>
                  <circleGeometry args={[0.024, 12]} />
                  <meshBasicMaterial color={i === 1 ? "#B7E34B" : "#35C982"} toneMapped={false} />
                </mesh>
              ))}
              {/* Twin sleek rear thruster nozzles that flare brighter during fast aero scroll jumps! */}
              {[-0.16, 0.16].map((tx) => (
                <group key={tx} position={[tx, -0.27, -0.02]}>
                  <mesh>
                    <cylinderGeometry args={[0.065, 0.085, 0.11, 14]} />
                    <meshStandardMaterial {...jointMatProps} />
                  </mesh>
                  <mesh position={[0, -0.058, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.062, 14]} />
                    <meshBasicMaterial
                      ref={tx > 0 ? thrusterMatRef : undefined}
                      color="#35C982"
                      transparent
                      opacity={0.35}
                      toneMapped={false}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          </group>

          {/* === TAPERED WAIST & BELT CHASSIS === */}
          <group position={[0, -0.34, 0]}>
            <RoundedBox args={[0.62, 0.2, 0.4]} radius={0.08} smoothness={2}>
              <meshStandardMaterial {...jointMatProps} />
            </RoundedBox>
            <RoundedBox args={[0.66, 0.065, 0.44]} radius={0.03} smoothness={2} position={[0, 0.02, 0]}>
              <meshStandardMaterial {...secondaryShellMatProps} />
            </RoundedBox>
            {/* Tiny belt buckle emerald indicator */}
            <RoundedBox args={[0.14, 0.032, 0.03]} radius={0.01} smoothness={1} position={[0, 0.02, 0.22]}>
              <meshStandardMaterial {...emeraldGlowProps} emissiveIntensity={1.5} />
            </RoundedBox>
          </group>

          {/* === ARTICULATED ARMS & LEGS === */}
          {renderArm("left")}
          {renderArm("right")}
          {renderLeg("left")}
          {renderLeg("right")}
          </group>
        </group>
      </Targetable3D>
    </group>
  );
}
