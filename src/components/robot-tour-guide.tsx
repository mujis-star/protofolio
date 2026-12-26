"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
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
    message: "Meet Mujeeb — computer lab assistant, systems engineer & AI workflow builder.",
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

type BotAction = "idle" | "wave" | "dance" | "spin";

interface BotModelProps {
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  action: BotAction;
  isTourActive: boolean;
}

/**
 * Glossy obsidian-black articulated humanoid bot inspired by clean studio robotics.
 * Tracks the user's cursor gently with its head and waves, dances, or spins on command.
 */
function GlossyRobot({ pointerRef, action, isTourActive }: BotModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (rootRef.current) {
      if (action === "dance") {
        rootRef.current.position.y = Math.abs(Math.sin(t * 9)) * 0.2 - 0.14;
        rootRef.current.rotation.y = Math.sin(t * 4.5) * 0.55;
        rootRef.current.rotation.z = Math.sin(t * 9) * 0.14;
      } else if (action === "spin") {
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
      if (action === "dance") {
        headRef.current.rotation.z = Math.sin(t * 9) * 0.22;
        headRef.current.rotation.x = Math.sin(t * 9) * 0.12;
      } else {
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
    }

    if (rightArmRef.current) {
      if (action === "dance") {
        rightArmRef.current.rotation.z = 2.0 + Math.sin(t * 9) * 0.7;
        rightArmRef.current.rotation.x = Math.cos(t * 9) * 0.5;
      } else if (action === "wave") {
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
      if (action === "dance") {
        leftArmRef.current.rotation.z = -2.0 + Math.sin(t * 9) * 0.7;
        leftArmRef.current.rotation.x = -Math.cos(t * 9) * 0.5;
      } else if (action === "spin") {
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

    if (coreMatRef.current) {
      const targetIntensity =
        action === "dance"
          ? 3.6 + Math.sin(t * 18) * 1.2
          : isTourActive
            ? 2.4 + Math.sin(t * 5) * 0.6
            : 1.4 + Math.sin(t * 2.4) * 0.3;
      coreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        coreMatRef.current.emissiveIntensity,
        targetIntensity,
        dt * 6
      );
    }
  });

  const obsidianMatProps = {
    color: "#11151d",
    metalness: 0.92,
    roughness: 0.14,
  };

  const jointMatProps = {
    color: "#334155",
    metalness: 0.85,
    roughness: 0.32,
  };

  return (
    <group ref={rootRef} scale={0.94} position={[0, -0.05, 0]}>
      {/* Head */}
      <group ref={headRef} position={[0, 1.02, 0]}>
        <RoundedBox args={[0.68, 0.72, 0.62]} radius={0.28} smoothness={5}>
          <meshStandardMaterial {...obsidianMatProps} />
        </RoundedBox>
        {/* Visor */}
        <mesh position={[0, 0.02, 0.24]} scale={[1.0, 0.82, 0.5]}>
          <sphereGeometry args={[0.29, 28, 28]} />
          <meshStandardMaterial color="#05080f" metalness={0.95} roughness={0.08} />
        </mesh>
        {/* Expressive glowing eyes */}
        <mesh position={[-0.1, 0.04, 0.36]}>
          <capsuleGeometry args={[0.032, 0.045, 8, 12]} />
          <meshStandardMaterial color="#67e8f9" emissive="#22d3ee" emissiveIntensity={2.8} toneMapped={false} />
        </mesh>
        <mesh position={[0.1, 0.04, 0.36]}>
          <capsuleGeometry args={[0.032, 0.045, 8, 12]} />
          <meshStandardMaterial color="#67e8f9" emissive="#22d3ee" emissiveIntensity={2.8} toneMapped={false} />
        </mesh>
      </group>

      {/* Neck */}
      <mesh position={[0, 0.64, 0]}>
        <cylinderGeometry args={[0.12, 0.14, 0.18, 20]} />
        <meshStandardMaterial {...jointMatProps} />
      </mesh>

      {/* Torso */}
      <RoundedBox args={[0.92, 0.96, 0.52]} radius={0.22} smoothness={5} position={[0, 0.12, 0]}>
        <meshStandardMaterial {...obsidianMatProps} />
      </RoundedBox>
      {/* Glowing chest core */}
      <mesh position={[0, 0.24, 0.26]}>
        <ringGeometry args={[0.06, 0.1, 24]} />
        <meshStandardMaterial
          ref={coreMatRef}
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={1.6}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Waist / Hip Joint */}
      <RoundedBox args={[0.64, 0.22, 0.38]} radius={0.08} smoothness={3} position={[0, -0.44, 0]}>
        <meshStandardMaterial {...jointMatProps} />
      </RoundedBox>

      {/* Right Arm (waving arm from viewer's right) */}
      <group ref={rightArmRef} position={[0.6, 0.42, 0]}>
        <mesh>
          <sphereGeometry args={[0.16, 20, 20]} />
          <meshStandardMaterial {...jointMatProps} />
        </mesh>
        <RoundedBox args={[0.24, 0.62, 0.24]} radius={0.1} smoothness={4} position={[0.04, -0.34, 0]}>
          <meshStandardMaterial {...obsidianMatProps} />
        </RoundedBox>
        <mesh position={[0.04, -0.7, 0]}>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshStandardMaterial {...obsidianMatProps} />
        </mesh>
      </group>

      {/* Left Arm */}
      <group ref={leftArmRef} position={[-0.6, 0.42, 0]}>
        <mesh>
          <sphereGeometry args={[0.16, 20, 20]} />
          <meshStandardMaterial {...jointMatProps} />
        </mesh>
        <RoundedBox args={[0.24, 0.62, 0.24]} radius={0.1} smoothness={4} position={[-0.04, -0.34, 0]}>
          <meshStandardMaterial {...obsidianMatProps} />
        </RoundedBox>
        <mesh position={[-0.04, -0.7, 0]}>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshStandardMaterial {...obsidianMatProps} />
        </mesh>
      </group>

      {/* Upper Legs */}
      <RoundedBox args={[0.28, 0.56, 0.3]} radius={0.1} smoothness={4} position={[-0.22, -0.82, 0]}>
        <meshStandardMaterial {...obsidianMatProps} />
      </RoundedBox>
      <RoundedBox args={[0.28, 0.56, 0.3]} radius={0.1} smoothness={4} position={[0.22, -0.82, 0]}>
        <meshStandardMaterial {...obsidianMatProps} />
      </RoundedBox>
    </group>
  );
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = ["Synapse", "Projects", "AI Tools", "Contact"];

export function RobotTourGuide() {
  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<"tour" | "ask">("tour");
  const [isMinimized, setIsMinimized] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [botAction, setBotAction] = useState<BotAction>("wave");

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Ask me anything about Mujeeb's projects, stack, AI tools, or ask me to dance!",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [aiMode, setAiMode] = useState<"gemini" | "openai" | "local" | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const pointerRef = useRef({ x: 0, y: 0 });
  const actionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelScrollRef = useRef<(() => void) | null>(null);

  const triggerAction = (nextAction: BotAction, ms = 2200) => {
    setBotAction(nextAction);
    if (actionTimerRef.current) clearTimeout(actionTimerRef.current);
    actionTimerRef.current = setTimeout(() => setBotAction("idle"), ms);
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
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const sendQuestion = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isThinking) return;

    soundManager.playClick();
    setChatInput("");
    setAutoPlay(false);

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
        action?: "dance" | "wave" | "spin" | null;
      };

      const reply = data.reply || "Try asking about Mujeeb's projects, skills, or contact info!";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      if (data.mode) setAiMode(data.mode);
      soundManager.playSuccess();

      if (data.action) {
        triggerAction(data.action, data.action === "dance" ? 4500 : 2200);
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

  if (!mounted) return null;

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
        className="fixed bottom-5 right-5 z-[9990] flex items-center gap-2 rounded-full bg-slate-900/90 border border-cyan-400/35 px-4 py-2.5 text-xs font-mono font-bold text-cyan-300 shadow-[0_10px_30px_rgba(15,23,42,0.55)] backdrop-blur-xl hover:border-cyan-300/70 hover:text-white transition-colors"
        aria-label="Open Robot Tour Guide"
      >
        <Compass className="w-4 h-4 text-cyan-400" />
        <span>Tour Guide</span>
      </motion.button>
    );
  }

  const currentStop = TOUR_STOPS[stepIndex];

  return (
    <div className="fixed bottom-4 right-4 z-[9990] flex items-end gap-2 sm:gap-3 pointer-events-none select-none">
      {/* Speech Bubble & Guided Tour Controls */}
      <AnimatePresence mode="wait">
        {isOpen ? (
          <motion.div
            key="tour-card"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto mb-3 w-[262px] sm:w-[290px] rounded-2xl bg-slate-900/86 border border-white/12 backdrop-blur-xl p-3.5 shadow-[0_12px_32px_rgba(15,23,42,0.5)] text-left"
          >
            {/* Minimal mode toggle: Tour | Ask */}
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/6 p-0.5 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setPanelMode("tour");
                    soundManager.playClick();
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono transition-colors ${
                    panelMode === "tour"
                      ? "bg-cyan-500/25 text-cyan-200 font-bold"
                      : "text-neutral-400 hover:text-white"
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
                      ? "bg-cyan-500/25 text-cyan-200 font-bold"
                      : "text-neutral-400 hover:text-white"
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
                        ? "border-emerald-400/30 text-emerald-300 bg-emerald-500/10"
                        : "border-cyan-400/25 text-cyan-300/80 bg-cyan-500/10"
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
                  className="p-0.5 rounded text-neutral-400 hover:text-white transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {panelMode === "tour" ? (
              <>
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300/85 mb-1">
                  {stepIndex + 1}/{TOUR_STOPS.length} · {currentStop.label}
                </div>

                <p className="text-[12px] text-slate-200/95 leading-snug mb-3 min-h-[34px]">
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
                      className="relative h-[2px] flex-1 rounded-full bg-white/15 hover:bg-white/30 overflow-hidden transition-colors"
                    >
                      {i < stepIndex && <span className="absolute inset-0 bg-cyan-400/55" />}
                      {i === stepIndex && (
                        autoPlay ? (
                          <motion.span
                            key={`fill-${stepIndex}`}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: AUTO_TOUR_DURATION_MS / 1000, ease: "linear" }}
                            style={{ transformOrigin: "left" }}
                            className="absolute inset-0 bg-cyan-400"
                          />
                        ) : (
                          <span className="absolute inset-0 bg-cyan-400" />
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
                {/* Compact intelligent chat panel */}
                <div className="max-h-[155px] overflow-y-auto space-y-2 pr-1 mb-2.5 scrollbar-none">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`text-[11.5px] leading-snug rounded-xl px-2.5 py-1.5 ${
                        m.role === "user"
                          ? "bg-blue-600/30 border border-blue-400/25 text-white ml-6 text-right"
                          : "bg-white/6 border border-white/10 text-slate-200 mr-4"
                      }`}
                    >
                      {m.content}
                    </div>
                  ))}
                  {isThinking && (
                    <div className="text-[11px] font-mono text-cyan-300/80 px-2 py-1">
                      thinking...
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick prompts */}
                <div className="flex flex-wrap gap-1 mb-2">
                  {QUICK_PROMPTS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => sendQuestion(chip)}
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
                  className="flex items-center gap-1.5 rounded-xl bg-black/35 border border-white/12 px-2.5 py-1.5 focus-within:border-cyan-400/50 transition-colors"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask about Mujeeb..."
                    className="flex-1 bg-transparent text-[11.5px] text-white placeholder:text-neutral-500 outline-none border-none p-0 focus:ring-0"
                  />
                  <button
                    type="submit"
                    disabled={isThinking || !chatInput.trim()}
                    aria-label="Send message"
                    className="p-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 disabled:opacity-35 text-cyan-200 transition-colors"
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
            className="pointer-events-auto mb-5 hidden sm:inline-flex items-center gap-2 rounded-full bg-slate-900/85 border border-cyan-400/35 px-3.5 py-2 text-xs font-mono font-bold text-slate-100 shadow-[0_8px_24px_rgba(15,23,42,0.45)] backdrop-blur-xl hover:border-cyan-300/70 hover:text-cyan-200 transition-all"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span>Take a Tour</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Interactive 3D Robot Container */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          triggerWave(1800);
          soundManager.playClick();
        }}
        aria-label="Toggle robot tour guide"
        className="pointer-events-auto relative w-[96px] h-[118px] sm:w-[126px] sm:h-[150px] rounded-2xl bg-gradient-to-b from-slate-200/15 via-slate-400/10 to-slate-900/35 border border-white/15 backdrop-blur-md shadow-[0_14px_38px_rgba(15,23,42,0.45)] hover:border-cyan-300/50 transition-all overflow-hidden group"
      >
        {!reducedMotion ? (
          <Canvas
            camera={{ position: [0, 0.22, 4.25], fov: 40 }}
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
          >
            <ambientLight intensity={0.65} />
            <directionalLight position={[4, 6, 5]} intensity={2.2} color="#f8fafc" />
            <directionalLight position={[-4, 2, 3]} intensity={1.4} color="#7dd3fc" />
            <pointLight position={[0, -1, 2]} intensity={0.85} color="#38bdf8" />
            {/* Procedural studio reflections so the glossy obsidian shell catches crisp silver-blue rim lights */}
            <Environment resolution={64} frames={1}>
              <Lightformer intensity={2.6} position={[0, 4, 3]} scale={[8, 4, 1]} color="#f8fafc" />
              <Lightformer intensity={1.8} position={[-4, 1, 2]} rotation={[0, Math.PI / 3, 0]} scale={[5, 5, 1]} color="#bae6fd" />
              <Lightformer intensity={1.5} position={[4, 0, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[5, 5, 1]} color="#cbd5e1" />
            </Environment>
            <GlossyRobot pointerRef={pointerRef} action={botAction} isTourActive={isOpen} />
            <ContactShadows position={[0, -1.18, 0]} opacity={0.45} scale={3} blur={2.4} far={2} />
          </Canvas>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-cyan-300">
            <Compass className="w-7 h-7" />
            <span className="text-[10px] font-mono uppercase tracking-wider">Tour</span>
          </div>
        )}
      </button>
    </div>
  );
}
