"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import {
  Bot,
  Camera,
  ExternalLink,
  Fan,
  Lightbulb,
  Monitor,
  Orbit,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { EarthGlobe, EARTH_RADIUS } from "@/components/webgl/earth-globe";
import { smoothScrollTo } from "@/components/smooth-scroll";
import { MONITOR_SLIDES } from "@/components/gaming-room/screen-textures";
import { DesktopOS } from "@/components/gaming-room/desktop-os";
import type { DeskBotAction } from "@/components/gaming-room/mini-pet-robot";
import { RoomArchitecture } from "@/components/gaming-room/room-architecture";
import { BattleStation } from "@/components/gaming-room/battle-station";
import { PCTower } from "@/components/gaming-room/pc-tower";
import { RoomProps } from "@/components/gaming-room/room-props";
import { MiniPetRobot } from "@/components/gaming-room/mini-pet-robot";
import {
  CAMERA_PRESETS,
  CameraPresetId,
  FanSpeedMode,
  LIGHTING_PALETTES,
  LightingMode,
  ThemePalette,
} from "@/components/gaming-room/types";

type JourneyPhase = "ORBIT" | "DESCENT" | "STATION" | "SCREEN";

function WarpStreaks({
  scrollProgressRef,
}: {
  scrollProgressRef: React.MutableRefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);

  const lines = useMemo(() => {
    const count = 72;
    const positions = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.15;
      const radius = 0.8 + Math.random() * 4.5;
      const z = -12 + Math.random() * 20;
      const len = 1.4 + Math.random() * 2.4;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      positions[i * 6 + 0] = x;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x;
      positions[i * 6 + 4] = y;
      positions[i * 6 + 5] = z + len;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const matRef = useRef<THREE.LineBasicMaterial>(null);

  useEffect(() => {
    return () => lines.dispose();
  }, [lines]);

  useFrame((_, delta) => {
    const p = scrollProgressRef.current;
    // Peak visibility during atmospheric descent (0.36 -> 0.62)
    const warpIn = THREE.MathUtils.smoothstep(p, 0.32, 0.45);
    const warpOut = 1 - THREE.MathUtils.smoothstep(p, 0.54, 0.66);
    const strength = warpIn * warpOut;

    if (!groupRef.current || !matRef.current) return;
    groupRef.current.visible = strength > 0.01;
    if (strength <= 0.01) return;

    groupRef.current.position.z = ((groupRef.current.position.z + delta * 26) % 12) - 4;
    matRef.current.opacity = strength * 0.42;
  });

  return (
    <group ref={groupRef}>
      <lineSegments geometry={lines}>
        <lineBasicMaterial
          ref={matRef}
          color="#b7e34b"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}

interface UnifiedSceneProps {
  isHome: boolean;
  exploreMode: boolean;
  lightingMode: LightingMode;
  presetId: CameraPresetId;
  monitorsOn: boolean;
  isRoomVisibleRef: React.MutableRefObject<boolean>;
  activeSlideIndex: number;
  slideProgressRef: React.MutableRefObject<number>;
  onSelectSlide: (idx: number) => void;
  fanSpeed: FanSpeedMode;
  roomLightsOn: boolean;
  autoOrbit: boolean;
  palette: ThemePalette;
  onToggleMonitors: () => void;
  onCycleFanSpeed: () => void;
  onInteract: (label: string) => void;
  onPhaseChange: (phase: JourneyPhase) => void;
  onProgressSample: (progress: number) => void;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _spaceBg = new THREE.Color("#090b10");
const _roomBg = new THREE.Color("#040806");
const _tempColor = new THREE.Color();

function UnifiedScene({
  isHome,
  exploreMode,
  lightingMode,
  presetId,
  monitorsOn,
  isRoomVisibleRef,
  activeSlideIndex,
  slideProgressRef,
  onSelectSlide,
  fanSpeed,
  roomLightsOn,
  autoOrbit,
  palette,
  onToggleMonitors,
  onCycleFanSpeed,
  onInteract,
  onPhaseChange,
  onProgressSample,
}: UnifiedSceneProps) {
  const { camera, scene, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const earthGroupRef = useRef<THREE.Group>(null);
  const roomGroupRef = useRef<THREE.Group>(null);

  const scrollProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const earthVisRef = useRef(1);
  const lastReportedPhase = useRef<JourneyPhase>("ORBIT");

  const roomAmbientRef = useRef<THREE.AmbientLight>(null);
  const roomHemiRef = useRef<THREE.HemisphereLight>(null);
  const roomSpotRef = useRef<THREE.SpotLight>(null);
  const roomDeskLightRef = useRef<THREE.PointLight>(null);
  const roomHexLightRef = useRef<THREE.PointLight>(null);

  const isPresetTransitioning = useRef(false);
  const desiredPresetPos = useRef(new THREE.Vector3(4.6, 3.1, 4.8));
  const desiredPresetTarget = useRef(new THREE.Vector3(0, 1.1, -0.3));

  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (preset && exploreMode) {
      desiredPresetPos.current.set(...preset.position);
      desiredPresetTarget.current.set(...preset.target);
      isPresetTransitioning.current = true;
    }
  }, [presetId, exploreMode]);

  useEffect(() => {
    if (exploreMode) {
      const preset = CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0];
      desiredPresetPos.current.set(...preset.position);
      desiredPresetTarget.current.set(...preset.target);
      isPresetTransitioning.current = true;
    }
  }, [exploreMode, presetId]);

  useFrame((state, delta) => {
    const clampedDelta = Math.min(delta, 0.05);

    if (!isHome && !exploreMode) {
      // Calm orbital backdrop on subpages
      earthVisRef.current = 0.65;
      if (earthGroupRef.current) {
        earthGroupRef.current.position.set(2.4, -0.4, -2.5);
        earthGroupRef.current.scale.setScalar(0.85);
      }
      if (roomGroupRef.current) roomGroupRef.current.visible = false;
      camera.position.lerp(_camPos.set(0, 0.2, 10.5), clampedDelta * 2);
      camera.lookAt(0, 0, 0);
      return;
    }

    // Read normalized scroll progress on homepage
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const rawTarget = exploreMode
      ? 1
      : THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);

    scrollProgressRef.current = rawTarget;
    smoothProgressRef.current = THREE.MathUtils.lerp(
      smoothProgressRef.current,
      rawTarget,
      Math.min(1, clampedDelta * 4.5)
    );

    const p = exploreMode ? 1 : smoothProgressRef.current;

    // Phase visibility curves
    // Orbit: 0.00 -> 0.30 | Descent: 0.30 -> 0.54 | Station: 0.54 -> 0.78 | Screen Zoom: 0.78 -> 1.00
    const earthVis = exploreMode ? 0 : 1 - THREE.MathUtils.smoothstep(p, 0.44, 0.56);
    const roomMix = exploreMode ? 1 : THREE.MathUtils.smoothstep(p, 0.50, 0.66);
    earthVisRef.current = earthVis;

    // Update progress bar DOM directly and only trigger React state when crossing a phase boundary
    const phase: JourneyPhase =
      p < 0.30 ? "ORBIT" : p < 0.54 ? "DESCENT" : p < 0.78 ? "STATION" : "SCREEN";
    onProgressSample(p);
    if (phase !== lastReportedPhase.current) {
      lastReportedPhase.current = phase;
      onPhaseChange(phase);
    }

    // Background & fog seamlessly morph from deep orbital space -> dark emerald Battle Station
    _tempColor.copy(_spaceBg).lerp(
      exploreMode ? new THREE.Color(palette.fogColor) : _roomBg,
      roomMix
    );
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(_tempColor);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(_tempColor);
      scene.fog.near = THREE.MathUtils.lerp(18, 6.2, roomMix);
      scene.fog.far = THREE.MathUtils.lerp(42, 16.5, roomMix);
    }

    // Position Earth planet (offset gently on Hero, centered during Descent dive)
    if (earthGroupRef.current) {
      const centerMix = THREE.MathUtils.smoothstep(p, 0.05, 0.38);
      earthGroupRef.current.position.x = THREE.MathUtils.lerp(1.4, 0, centerMix);
      earthGroupRef.current.position.y = THREE.MathUtils.lerp(-0.2, 0.15, centerMix);
      earthGroupRef.current.position.z = THREE.MathUtils.lerp(-1.2, 0, centerMix);
      const diveScale = 1 + THREE.MathUtils.smoothstep(p, 0.34, 0.60) * 1.45;
      earthGroupRef.current.scale.setScalar(diveScale);
    }

    // Show/hide real Battle Station room and drive lighting intensity with roomMix
    const roomVis = roomMix > 0.01;
    isRoomVisibleRef.current = roomVis;
    if (roomGroupRef.current) {
      roomGroupRef.current.visible = roomVis;
      // Subtle rise-into-place feel when emerging through the roof
      const dropY = (1 - roomMix) * -0.9;
      roomGroupRef.current.position.y = dropY;
    }

    if (roomAmbientRef.current) {
      roomAmbientRef.current.intensity =
        (roomLightsOn ? palette.ambientIntensity : 0.08) * roomMix;
    }
    if (roomHemiRef.current) {
      roomHemiRef.current.intensity = (roomLightsOn ? 0.38 : 0.12) * roomMix;
    }
    if (roomSpotRef.current) {
      roomSpotRef.current.intensity = (roomLightsOn ? 14 : 3.6) * roomMix;
    }
    if (roomDeskLightRef.current) {
      roomDeskLightRef.current.intensity = 2.6 * roomMix;
    }
    if (roomHexLightRef.current) {
      roomHexLightRef.current.intensity = 2.1 * roomMix;
    }

    // Camera choreography
    if (exploreMode) {
      if (controlsRef.current && isPresetTransitioning.current) {
        const step = Math.min(1, clampedDelta * 3.8);
        camera.position.lerp(desiredPresetPos.current, step);
        controlsRef.current.target.lerp(desiredPresetTarget.current, step);
        controlsRef.current.update();

        if (
          camera.position.distanceTo(desiredPresetPos.current) < 0.03 &&
          controlsRef.current.target.distanceTo(desiredPresetTarget.current) < 0.03
        ) {
          isPresetTransitioning.current = false;
        }
      }
      return;
    }

    if (p < 0.30) {
      // Act 1: Orbital overview drifting toward Earth
      const t = p / 0.30;
      _camPos.set(
        THREE.MathUtils.lerp(-0.4, 0.15, t),
        THREE.MathUtils.lerp(0.65, 1.05, t),
        THREE.MathUtils.lerp(11.4, 7.6, t)
      );
      _camTarget.set(
        THREE.MathUtils.lerp(0.5, 0, t),
        THREE.MathUtils.lerp(0, 0.25, t),
        0
      );
    } else if (p < 0.54) {
      // Act 2: Plunge into Kannur beacon on Earth's surface
      const t = (p - 0.30) / (0.54 - 0.30);
      const ease = t * t * (3 - 2 * t);
      _camPos.set(
        THREE.MathUtils.lerp(0.15, 0.0, ease),
        THREE.MathUtils.lerp(1.05, 0.85, ease),
        THREE.MathUtils.lerp(7.6, EARTH_RADIUS + 0.15, ease)
      );
      _camTarget.set(0, THREE.MathUtils.lerp(0.25, 0.6, ease), 0);
    } else if (p < 0.78) {
      // Act 3: Glide into the official 3D Battle Station Room
      const t = (p - 0.54) / (0.78 - 0.54);
      const ease = t * t * (3 - 2 * t);
      _camPos.set(
        THREE.MathUtils.lerp(5.2, 2.1, ease),
        THREE.MathUtils.lerp(3.9, 1.75, ease),
        THREE.MathUtils.lerp(5.5, 2.4, ease)
      );
      _camTarget.set(
        THREE.MathUtils.lerp(0, -0.18, ease),
        THREE.MathUtils.lerp(1.25, 1.18, ease),
        THREE.MathUtils.lerp(-0.4, -1.45, ease)
      );
    } else {
      // Act 4: Zoom cleanly into the full triple-monitor desk (showing monitors, desk robot & wall bulbs)
      const t = THREE.MathUtils.clamp((p - 0.78) / 0.22, 0, 1);
      const ease = t * t * (3 - 2 * t);
      const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
      const fovRad = ((camera as THREE.PerspectiveCamera).fov || 48) * (Math.PI / 180);
      const tanHalfFov = Math.tan(fovRad * 0.5);
      // Fit the entire triple-monitor spread (~2.25 x 1.05) cleanly with room breathing around it
      const distForWidth = (2.35 / 0.86) / (2 * tanHalfFov * aspect);
      const distForHeight = (1.15 / 0.78) / (2 * tanHalfFov);
      const idealDist = Math.max(distForWidth, distForHeight);
      const stationZ = -1.35 + idealDist;

      _camPos.set(
        THREE.MathUtils.lerp(2.1, -0.14, ease),
        THREE.MathUtils.lerp(1.75, 1.48, ease),
        THREE.MathUtils.lerp(2.4, stationZ, ease)
      );
      _camTarget.set(-0.14, 1.18, -1.35);
    }

    camera.position.lerp(_camPos, Math.min(1, clampedDelta * 5.2));
    camera.lookAt(_camTarget);
  });

  return (
    <>
      <color attach="background" args={["#090b10"]} />
      <fog attach="fog" args={["#090b10", 18, 42]} />

      {/* Space lighting (always lights Earth globe crisply) */}
      <ambientLight intensity={0.42} />
      <directionalLight position={[8, 6, 10]} intensity={1.35} color="#ecfdf5" />
      <directionalLight position={[-10, -4, -6]} intensity={0.75} color="#b7e34b" />

      {/* Starfield backdrop */}
      {!exploreMode && (
        <Stars
          radius={90}
          depth={45}
          count={700}
          factor={2.4}
          saturation={0}
          fade
          speed={0.45}
        />
      )}

      {/* Act 1 & 2: Digital Earth Planet + Kannur Beacon */}
      <group ref={earthGroupRef}>
        <EarthGlobe
          visibilityRef={earthVisRef}
          scrollProgressRef={scrollProgressRef}
        />
      </group>

      {/* Act 2: Atmospheric Entry Warp Lines */}
      {isHome && !exploreMode && (
        <WarpStreaks scrollProgressRef={scrollProgressRef} />
      )}

      {/* Act 3: Official Battle Station / Gaming Room */}
      <group ref={roomGroupRef} visible={false}>
        <ambientLight ref={roomAmbientRef} intensity={0} />
        <hemisphereLight
          ref={roomHemiRef}
          args={["#1a2e22", "#040605", 0]}
        />
        <spotLight
          ref={roomSpotRef}
          position={[0.5, 3.6, 1.2]}
          angle={0.75}
          penumbra={0.8}
          intensity={0}
          color={roomLightsOn ? "#d1fae5" : palette.secondary}
        />
        <pointLight
          ref={roomDeskLightRef}
          position={[0, 0.45, -1.2]}
          color={palette.primary}
          intensity={0}
          distance={3.6}
          decay={2}
        />
        <pointLight
          ref={roomHexLightRef}
          position={[-0.6, 2.2, -1.8]}
          color={palette.primary}
          intensity={0}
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
          isRoomVisibleRef={isRoomVisibleRef}
          activeSlideIndex={activeSlideIndex}
          slideProgressRef={slideProgressRef}
          onSelectSlide={onSelectSlide}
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
      </group>

      {exploreMode && (
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.06}
          enableZoom
          enablePan
          enableRotate
          autoRotate={autoOrbit}
          autoRotateSpeed={0.65}
          minDistance={0.55}
          maxDistance={13.5}
          maxPolarAngle={Math.PI / 2 - 0.02}
          minPolarAngle={0.08}
          onStart={() => {
            isPresetTransitioning.current = false;
          }}
        />
      )}
    </>
  );
}

const FAN_MODES: FanSpeedMode[] = ["idle", "gaming", "overclock"];

export function AnimatedBackground() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const [mounted, setMounted] = useState(false);
  const [exploreMode, setExploreMode] = useState(false);
  const [pcOsOpen, setPcOsOpen] = useState(false);
  const [lightingMode, setLightingMode] = useState<LightingMode>("emerald");
  const [presetId, setPresetId] = useState<CameraPresetId>("overview");
  const [monitorsOn, setMonitorsOn] = useState(true);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const slideProgressRef = useRef(0);
  const isRoomVisibleRef = useRef(false);
  const [fanSpeed, setFanSpeed] = useState<FanSpeedMode>("gaming");
  const [roomLightsOn, setRoomLightsOn] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [phase, setPhase] = useState<JourneyPhase>("ORBIT");
  const progressRef = useRef(0);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  // Desk Bot AI Assistant state
  const [botChatOpen, setBotChatOpen] = useState(false);
  const [botMessages, setBotMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: "Hey! I live right on the desk. Ask me about Mujeeb's projects, or tell me to dance, backflip, or handstand!",
    },
  ]);
  const [botInput, setBotInput] = useState("");
  const [botThinking, setBotThinking] = useState(false);
  const [botMode, setBotMode] = useState<string>("AI LIVE");
  const botScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onBotChat = (e: Event) => {
      const open = (e as CustomEvent<{ open?: boolean }>).detail?.open;
      setBotChatOpen(open === undefined ? true : Boolean(open));
    };
    window.addEventListener("deskbot:chat", onBotChat);
    return () => window.removeEventListener("deskbot:chat", onBotChat);
  }, []);

  useEffect(() => {
    if (botScrollRef.current) {
      botScrollRef.current.scrollTo({
        top: botScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [botMessages, botChatOpen]);

  const dispatchBotAction = useCallback((action: DeskBotAction, toast?: string) => {
    // If user is high up on the page (outside the Battle Station), glide smoothly down to watch the desk bot!
    if (action !== "wave" && !exploreMode && progressRef.current < 0.6) {
      smoothScrollTo("station");
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent("deskbot:action", { detail: { action } }));
      }, 650);
    } else {
      window.dispatchEvent(new CustomEvent("deskbot:action", { detail: { action } }));
    }
    if (toast) {
      setStatusToast(toast);
      setTimeout(() => {
        setStatusToast((prev) => (prev === toast ? null : prev));
      }, 2200);
    }
  }, [exploreMode]);

  const sendBotMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || botThinking) return;
      setBotInput("");
      const nextHistory = [...botMessages, { role: "user" as const, content: text }];
      setBotMessages(nextHistory);

      const lower = text.toLowerCase();
      if (lower.includes("backflip") || lower.includes("flip") || lower.includes("acrobat")) {
        dispatchBotAction("backflip", "Mini-Bot — Aerial Backflip!");
        setBotMessages((prev) => [...prev, { role: "assistant", content: "Watch this! *executing aerial backflip on the desk*" }]);
        return;
      }
      if (lower.includes("handstand")) {
        dispatchBotAction("handstand", "Mini-Bot — Handstand!");
        setBotMessages((prev) => [...prev, { role: "assistant", content: "Engaging gyros... *holding inverted handstand*" }]);
        return;
      }
      if (lower.includes("dance") || lower.includes("kemusan") || lower.includes("subject three")) {
        dispatchBotAction("dance", "Mini-Bot — Subject Three Dance!");
        setBotMessages((prev) => [...prev, { role: "assistant", content: "Say less! *hitting the Subject Three right on the desk*" }]);
        return;
      }
      if (lower.includes("spin")) {
        dispatchBotAction("spin", "Mini-Bot — 360° Spin!");
        setBotMessages((prev) => [...prev, { role: "assistant", content: "*spinning 360° on the desk*" }]);
        return;
      }
      if (lower.includes("wave") || lower === "hi" || lower === "hello") {
        dispatchBotAction("wave", "Mini-Bot — Hey!");
      }

      setBotThinking(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: botMessages.slice(-6),
          }),
        });
        const data = await res.json();
        setBotMode(data.mode === "openai" || data.mode === "gemini" ? "AI LIVE" : "SMART");
        if (data.navigateTo) {
          smoothScrollTo(data.navigateTo);
        }
        if (data.action) {
          dispatchBotAction(data.action as DeskBotAction);
        }
        setBotMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply || "Ask me about Mujeeb's projects or tell me to dance!" },
        ]);
      } catch {
        setBotMode("SMART");
        setBotMessages((prev) => [
          ...prev,
          { role: "assistant", content: "Connection hiccup — try asking about Synapse, Telemetry 2.0, or say 'dance'!" },
        ]);
      } finally {
        setBotThinking(false);
      }
    },
    [botMessages, botThinking, dispatchBotAction]
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const setExploreOpen = useCallback((open: boolean) => {
    setExploreMode(open);
    window.dispatchEvent(new CustomEvent("webgl:explore-room", { detail: { open } }));
  }, []);

  // Listen for explore-room events from #station portal or ESC key
  useEffect(() => {
    const onExplore = (e: Event) => {
      const detail = (e as CustomEvent<{ open?: boolean; preset?: CameraPresetId }>).detail;
      if (detail?.preset) setPresetId(detail.preset);
      setExploreMode(Boolean(detail?.open));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExploreOpen(false);
      }
    };
    const onOpenPc = (e: Event) => {
      const open = (e as CustomEvent<{ open?: boolean }>).detail?.open;
      setPcOsOpen(open === undefined ? true : Boolean(open));
    };
    window.addEventListener("webgl:explore-room", onExplore);
    window.addEventListener("webgl:open-pc", onOpenPc);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("webgl:explore-room", onExplore);
      window.removeEventListener("webgl:open-pc", onOpenPc);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [setExploreOpen]);

  // Lock both body scroll AND Lenis wheel interception while exploring the room or using Desktop OS
  useEffect(() => {
    const locked = exploreMode || pcOsOpen;
    if (!locked) {
      window.dispatchEvent(new CustomEvent("cursor:3d-target", { detail: null }));
      window.dispatchEvent(new CustomEvent("lenis:lock", { detail: { locked: false } }));
      return;
    }
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("lenis:lock", { detail: { locked: true } }));
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.dispatchEvent(new CustomEvent("lenis:lock", { detail: { locked: false } }));
    };
  }, [exploreMode, pcOsOpen]);

  const triggerToast = useCallback((msg: string) => {
    setStatusToast(msg);
    setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const cycleFanSpeed = useCallback(() => {
    setFanSpeed((prev) => {
      const next = FAN_MODES[(FAN_MODES.indexOf(prev) + 1) % FAN_MODES.length];
      triggerToast(`PC Cooling: ${next.toUpperCase()}`);
      return next;
    });
  }, [triggerToast]);

  const toggleMonitors = useCallback(() => {
    setMonitorsOn((prev) => {
      const next = !prev;
      triggerToast(next ? "Triple Monitors: ONLINE" : "Triple Monitors: STANDBY");
      return next;
    });
  }, [triggerToast]);

  const handlePhaseChange = useCallback((nextPhase: JourneyPhase) => {
    setPhase(nextPhase);
  }, []);

  const handleProgressSample = useCallback((nextProgress: number) => {
    progressRef.current = nextProgress;
    if (progressBarRef.current) {
      progressBarRef.current.style.width = `${Math.round(nextProgress * 100)}%`;
    }
  }, []);

  // Auto-cycle the real portfolio slides on the 3D computer screens (via ref to avoid React re-renders!)
  useEffect(() => {
    if (!monitorsOn) return;
    const duration = 6000;
    let start = performance.now();
    const tick = window.setInterval(() => {
      if (!isRoomVisibleRef.current) {
        start = performance.now() - slideProgressRef.current * duration;
        return;
      }
      const elapsed = performance.now() - start;
      if (elapsed >= duration) {
        start = performance.now();
        slideProgressRef.current = 0;
        setActiveSlideIndex((prev) => (prev + 1) % MONITOR_SLIDES.length);
      } else {
        slideProgressRef.current = elapsed / duration;
      }
    }, 150);
    return () => window.clearInterval(tick);
  }, [monitorsOn, activeSlideIndex]);

  useEffect(() => {
    const onSelectEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ index?: number; delta?: number }>).detail;
      if (typeof detail?.index === "number") {
        setActiveSlideIndex(detail.index % MONITOR_SLIDES.length);
        slideProgressRef.current = 0;
      } else if (typeof detail?.delta === "number") {
        setActiveSlideIndex((prev) => (prev + detail.delta! + MONITOR_SLIDES.length) % MONITOR_SLIDES.length);
        slideProgressRef.current = 0;
      }
    };
    window.addEventListener("webgl:screen-slide", onSelectEvent);
    return () => window.removeEventListener("webgl:screen-slide", onSelectEvent);
  }, []);

  const handleSelectSlide = useCallback((idx: number) => {
    setActiveSlideIndex(idx % MONITOR_SLIDES.length);
    slideProgressRef.current = 0;
  }, []);

  const palette = LIGHTING_PALETTES[lightingMode];
  const currentSlide = MONITOR_SLIDES[activeSlideIndex % MONITOR_SLIDES.length];

  if (!mounted) {
    return (
      <div
        className="fixed inset-0 z-[-2]"
        style={{ background: "#090b10" }}
      />
    );
  }

  return (
    <>
      {/* Official Unified WebGL Canvas */}
      <div
        className={`fixed inset-0 transition-all duration-300 ${
          exploreMode ? "z-40 pointer-events-auto" : "z-[-2] pointer-events-none"
        }`}
        style={{
          background:
            "radial-gradient(ellipse 90% 65% at 50% 0%, #12171d 0%, #090b10 70%)",
        }}
      >
        <Canvas
          camera={{ position: [-0.4, 0.65, 11.4], fov: 48, near: 0.1, far: 140 }}
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
        >
          <UnifiedScene
            isHome={isHome}
            exploreMode={exploreMode}
            lightingMode={lightingMode}
            presetId={presetId}
            monitorsOn={monitorsOn}
            isRoomVisibleRef={isRoomVisibleRef}
            activeSlideIndex={activeSlideIndex}
            slideProgressRef={slideProgressRef}
            onSelectSlide={handleSelectSlide}
            fanSpeed={fanSpeed}
            roomLightsOn={roomLightsOn}
            autoOrbit={autoOrbit}
            palette={palette}
            onToggleMonitors={toggleMonitors}
            onCycleFanSpeed={cycleFanSpeed}
            onInteract={triggerToast}
            onPhaseChange={handlePhaseChange}
            onProgressSample={handleProgressSample}
          />
        </Canvas>

        {/* Subtle editorial vignette when scrolling behind content */}
        {!exploreMode && (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_48%,rgba(6,8,12,0.58)_100%)] pointer-events-none" />
        )}
      </div>

      {/* Compact Orbital Telemetry Pill (Homepage only, bottom-left) */}
      {isHome && !exploreMode && (
        <button
          type="button"
          onClick={() => {
            if (phase === "STATION" || phase === "SCREEN") {
              setExploreOpen(true);
            } else {
              smoothScrollTo("station");
            }
          }}
          data-cursor-label={phase === "SCREEN" ? "IN-MONITOR VIEW" : phase === "STATION" ? "EXPLORE ROOM" : "JUMP TO STATION"}
          data-cursor-meta={
            phase === "ORBIT"
              ? "ORBITAL VIEW · KANNUR, IN"
              : phase === "DESCENT"
                ? "ATMOSPHERIC ENTRY IN PROGRESS"
                : phase === "SCREEN"
                  ? "CONTENT LIVE INSIDE 3D MONITOR"
                  : "CLICK FOR INTERACTIVE CONTROLS"
          }
          data-cursor-status={phase}
          className="hidden sm:flex fixed bottom-16 left-5 z-30 items-center gap-3 px-3.5 py-2 rounded-full bg-[#101318]/80 backdrop-blur-xl border border-white/[0.1] hover:border-[#35C982]/50 transition-all cursor-pointer"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              phase === "STATION" || phase === "SCREEN" ? "bg-[#B7E34B]" : "bg-[#35C982]"
            } animate-pulse`}
          />
          <span className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#cbd0dc]">
            {phase === "ORBIT"
              ? "01 ORBIT"
              : phase === "DESCENT"
                ? "02 DESCENT"
                : phase === "STATION"
                  ? "03 STATION"
                  : "04 MONITOR"}
          </span>
          <span className="w-14 h-1 rounded-full bg-white/10 overflow-hidden">
            <span
              ref={progressBarRef}
              className="block h-full bg-gradient-to-r from-[#35C982] to-[#B7E34B]"
              style={{ width: "0%" }}
            />
          </span>
        </button>
      )}

      {/* Interactive Battle Station Controls (shown only in Explore Mode) */}
      {exploreMode && (
        <div className="fixed inset-0 z-50 pointer-events-none select-none">
          {/* Top-left title */}
          <div className="absolute top-24 left-4 sm:left-6 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-[#00ff66]/30 shadow-[0_0_25px_rgba(0,255,102,0.12)]">
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: palette.primary }}
            />
            <div>
              <p className="text-xs font-mono font-bold tracking-wider uppercase text-white">
                Battle Station // Official WebGL
              </p>
              <p className="text-[10px] font-mono text-[#00ff66]/80">
                Drag to orbit • Scroll to zoom • Click Mini-Bot, PC, Chair, Monitors, or Hex Wall
              </p>
            </div>
          </div>

          {/* Top-right Exit button */}
          <button
            type="button"
            onClick={() => setExploreOpen(false)}
            data-cursor-label="EXIT ROOM"
            data-cursor-meta="ESC · RETURN TO PORTFOLIO"
            data-cursor-status="CLOSE"
            className="pointer-events-auto absolute top-24 right-4 sm:right-6 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-black/80 backdrop-blur-md border border-[#B7E34B]/50 text-xs font-mono font-semibold text-[#B7E34B] hover:bg-[#B7E34B] hover:text-[#101114] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit Room</span>
          </button>

          {/* Center interaction toast */}
          {statusToast && (
            <div className="absolute top-38 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/85 border border-[#00ff66]/50 text-[#00ff66] text-xs font-mono tracking-wider uppercase shadow-[0_0_20px_rgba(0,255,102,0.25)]">
              {statusToast}
            </div>
          )}

          {/* Bottom interactive control dock */}
          <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 w-[95%] max-w-4xl flex flex-col gap-2">
            {/* Monitor Portfolio Deck Switcher */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-2xl bg-black/75 backdrop-blur-md border border-[#B7E34B]/25">
              <button
                type="button"
                onClick={() => setPcOsOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-bold bg-[#B7E34B] text-[#101114] hover:bg-[#c5ec63] transition-all cursor-pointer mr-1"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Use Computer</span>
              </button>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#B7E34B] mr-1">
                SCREEN:
              </span>
              {MONITOR_SLIDES.map((s, idx) => {
                const active = idx === activeSlideIndex % MONITOR_SLIDES.length;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      handleSelectSlide(idx);
                      if (!monitorsOn) setMonitorsOn(true);
                      triggerToast(`Screen: ${s.title}`);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                      active
                        ? "bg-[#B7E34B] text-[#101114] font-bold"
                        : "bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-800"
                    }`}
                  >
                    {s.shortLabel}
                  </button>
                );
              })}
              {currentSlide.url && (
                <a
                  href={currentSlide.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-[#35C982]/15 border border-[#35C982]/50 text-[#35C982] hover:bg-[#35C982]/25 transition-all"
                >
                  <span>Open Live</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-2xl bg-black/75 backdrop-blur-md border border-[#00ff66]/25">
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 mr-1">
                <Camera className="w-3.5 h-3.5 text-[#00ff66]" />
                CAM:
              </span>
              {CAMERA_PRESETS.map((preset) => {
                const active = presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPresetId(preset.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                      active
                        ? "bg-[#00ff66] text-black font-bold shadow-[0_0_12px_rgba(0,255,102,0.45)]"
                        : "bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-800"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-black/75 backdrop-blur-md border border-[#00ff66]/25">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 mr-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#00ff66]" />
                  THEME:
                </span>
                {(Object.keys(LIGHTING_PALETTES) as LightingMode[]).map((mode) => {
                  const active = lightingMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setLightingMode(mode);
                        triggerToast(`Theme: ${LIGHTING_PALETTES[mode].name}`);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                        active
                          ? "bg-[#00ff66]/20 text-[#00ff66] border border-[#00ff66]/60 font-semibold"
                          : "bg-zinc-900/90 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
                      }`}
                    >
                      {LIGHTING_PALETTES[mode].name}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMonitors}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
                    monitorsOn
                      ? "bg-[#00ff66]/15 border-[#00ff66]/50 text-[#00ff66]"
                      : "bg-zinc-900 border-zinc-800 text-zinc-400"
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Screens</span>
                </button>
                <button
                  type="button"
                  onClick={cycleFanSpeed}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono bg-[#00ff66]/15 border border-[#00ff66]/50 text-[#00ff66] hover:bg-[#00ff66]/25 transition-all cursor-pointer"
                >
                  <Fan className="w-3.5 h-3.5" />
                  <span className="uppercase">{fanSpeed}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoomLightsOn((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
                    roomLightsOn
                      ? "bg-[#00ff66]/15 border-[#00ff66]/50 text-[#00ff66]"
                      : "bg-zinc-900 border-zinc-800 text-zinc-400"
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{roomLightsOn ? "Ambient" : "Neon Only"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAutoOrbit((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
                    autoOrbit
                      ? "bg-[#00ff66]/15 border-[#00ff66]/50 text-[#00ff66]"
                      : "bg-zinc-900 border-zinc-800 text-zinc-400"
                  }`}
                >
                  <Orbit className="w-3.5 h-3.5" />
                  <span>Orbit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBotChatOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
                    botChatOpen
                      ? "bg-[#B7E34B] border-[#B7E34B] text-[#101114] font-bold"
                      : "bg-[#B7E34B]/15 border-[#B7E34B]/50 text-[#B7E34B] hover:bg-[#B7E34B]/25"
                  }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Ask Bot</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real Working Interactive Desktop OS (zero-lag HTML/React computer experience!) */}
      <DesktopOS
        open={pcOsOpen}
        lightingMode={lightingMode}
        onChangeLighting={(mode) => {
          setLightingMode(mode);
          triggerToast(`Theme: ${LIGHTING_PALETTES[mode].name}`);
        }}
        onBotAction={(action, toast) => {
          window.dispatchEvent(new CustomEvent("deskbot:action", { detail: { action } }));
          if (toast) triggerToast(toast);
        }}
        onClose={() => setPcOsOpen(false)}
      />

      {/* Persistent Zero-Lag Floating "Ask Bot" Button — visible everywhere on the site! */}
      {isHome && !exploreMode && !botChatOpen && (
        <button
          type="button"
          onClick={() => {
            setBotChatOpen(true);
            window.dispatchEvent(new CustomEvent("deskbot:action", { detail: { action: "wave" } }));
          }}
          data-cursor-label="ASK LAB-BOT"
          data-cursor-meta="AI CHAT · DANCE · BACKFLIP · HANDSTAND"
          data-cursor-status={botMode}
          className="fixed bottom-5 right-5 z-[60] flex items-center gap-2.5 rounded-full bg-[#101318]/90 backdrop-blur-xl border border-[#B7E34B]/45 px-4 py-2.5 text-xs font-mono font-bold text-[#F2F4F8] shadow-[0_10px_30px_rgba(0,0,0,0.5)] hover:border-[#B7E34B] hover:text-[#B7E34B] transition-all cursor-pointer"
          aria-label="Open Desk Lab-Bot AI chat"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#B7E34B] opacity-70" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#B7E34B]" />
          </span>
          <Bot className="w-4 h-4 text-[#B7E34B]" />
          <span>Ask Bot</span>
        </button>
      )}

      {/* Sleek Frosted Desk-Bot AI Chat Popover (connected to live /api/chat & desk animations) */}
      {botChatOpen && (
        <div
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
          className="fixed bottom-24 right-4 sm:right-6 z-[60] w-[calc(100vw-2rem)] max-w-[330px] rounded-2xl bg-[#0d1115]/88 backdrop-blur-2xl border border-[#B7E34B]/30 shadow-[0_18px_48px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/[0.08] bg-[#14181e]/70">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#B7E34B]" />
              <span className="text-xs font-mono font-bold text-[#F2F4F8] tracking-wider uppercase">
                Desk Lab-Bot
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#35C982]/15 text-[#35C982] border border-[#35C982]/35">
                {botMode}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {!exploreMode && phase !== "STATION" && phase !== "SCREEN" && (
                <button
                  type="button"
                  onClick={() => smoothScrollTo("station")}
                  className="px-2 py-0.5 rounded-md text-[9px] font-mono border border-[#35C982]/40 text-[#35C982] hover:bg-[#35C982]/15 transition-colors cursor-pointer"
                >
                  View Bot
                </button>
              )}
              <button
                type="button"
                onClick={() => setBotChatOpen(false)}
                aria-label="Close bot chat"
                className="p-1 rounded-md text-[#949AA8] hover:text-[#F2F4F8] hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={botScrollRef}
            onWheel={(e) => e.stopPropagation()}
            className="p-3 space-y-2 max-h-[210px] overflow-y-auto overscroll-contain bot-chat-scroll"
          >
            {botMessages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[86%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#B7E34B]/20 border border-[#B7E34B]/40 text-[#f7fee7]"
                      : "bg-[#171b22]/90 border border-white/[0.08] text-[#e2e8f0]"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {botThinking && (
              <div className="text-[11px] font-mono text-[#35C982] px-2 animate-pulse">
                thinking…
              </div>
            )}
          </div>

          {/* Quick AI & Acrobatics Pills */}
          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {(
              [
                { label: "Backflip", prompt: "backflip" },
                { label: "Handstand", prompt: "handstand" },
                { label: "Dance", prompt: "dance" },
                { label: "Spin", prompt: "spin" },
                { label: "Wave", prompt: "wave" },
                { label: "Synapse", prompt: "Tell me about Synapse" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={() => sendBotMessage(pill.prompt)}
                className="px-2.5 py-1 rounded-full text-[10px] font-mono border border-white/[0.12] bg-white/[0.04] text-[#cbd0dc] hover:border-[#B7E34B]/60 hover:text-[#B7E34B] transition-colors cursor-pointer"
              >
                {pill.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendBotMessage(botInput);
            }}
            className="flex items-center gap-2 p-2.5 border-t border-white/[0.08] bg-[#101318]/90"
          >
            <input
              type="text"
              value={botInput}
              onChange={(e) => setBotInput(e.target.value)}
              placeholder="Ask AI or say 'dance'..."
              className="flex-1 bg-transparent text-xs text-[#F2F4F8] placeholder:text-[#6f7685] outline-none px-1.5 font-sans"
            />
            <button
              type="submit"
              disabled={botThinking}
              aria-label="Send message"
              className="w-7 h-7 rounded-full bg-[#B7E34B] text-[#101114] flex items-center justify-center hover:bg-[#c5ec63] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
