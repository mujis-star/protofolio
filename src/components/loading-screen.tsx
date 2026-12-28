"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const BOOT_LINES = [
  { text: "> INITIALIZING PFSENSE GATEWAY & RADIUS AUTH...", accent: false },
  { text: "> MOUNTING NFS POOLS & EXTENDING LVM STORAGE...", accent: false },
  { text: "> SYNCHRONIZING SAMBA AD & SYNAPSE FLEET...", accent: false },
  { text: "> LAB ENVIRONMENT ONLINE. WELCOME.", accent: true },
];

export function LoadingScreen({ onComplete }: { onComplete: () => void }) {
  // Start hidden during SSR/hydration so returning visitors never see a broken 1-frame flash
  const [isVisible, setIsVisible] = useState(false);
  const [visibleLines, setVisibleLines] = useState(1);
  const [progress, setProgress] = useState(2);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const finishedRef = useRef(false);

  useEffect(() => {
    let activeTimer: ReturnType<typeof setTimeout> | null = null;
    let progressTimer: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;

    const finish = (markVisited = true) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (markVisited) {
        try {
          sessionStorage.setItem("bootShown", "true");
        } catch {
          // ignore storage restrictions
        }
      }
      setIsVisible(false);
      onCompleteRef.current();
    };

    try {
      // Show once per browser tab/session cleanly (no broken flash on route switches/reloads inside session)
      if (sessionStorage.getItem("bootShown") === "true") {
        finish(false);
        return;
      }
    } catch {
      // proceed if storage is blocked
    }

    setIsVisible(true);
    setVisibleLines(1);
    setProgress(3);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish(true);
    };
    window.addEventListener("keydown", onKeyDown);

    // Chained step-by-step progression so a WebGL compile hiccup never skips lines all at once
    const steps: Array<{ lines: number; targetBar: number; delayMs: number }> = [
      { lines: 2, targetBar: 8, delayMs: 420 },
      { lines: 3, targetBar: 14, delayMs: 460 },
      { lines: 4, targetBar: 20, delayMs: 460 },
    ];

    let stepIndex = 0;
    const runNextStep = () => {
      if (cancelled || finishedRef.current) return;
      if (stepIndex >= steps.length) {
        activeTimer = setTimeout(() => {
          if (!cancelled) finish(true);
        }, 420);
        return;
      }
      const step = steps[stepIndex++];
      activeTimer = setTimeout(() => {
        if (cancelled || finishedRef.current) return;
        setVisibleLines(step.lines);
        setProgress(step.targetBar);
        runNextStep();
      }, step.delayMs);
    };

    // Smooth micro-tick in between steps so the segmented bar glides steadily
    progressTimer = setInterval(() => {
      if (cancelled || finishedRef.current) return;
      setProgress((prev) => (prev < 19 ? prev + 1 : prev));
    }, 115);

    runNextStep();

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKeyDown);
      if (activeTimer) clearTimeout(activeTimer);
      if (progressTimer) clearInterval(progressTimer);
    };
  }, []);

  const handleSkip = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      sessionStorage.setItem("bootShown", "true");
    } catch {
      // ignore storage restrictions
    }
    setIsVisible(false);
    onCompleteRef.current();
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: "easeOut" } }}
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#101114] font-mono p-6"
        >
          {/* Subtle Grid Background */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(183,227,75,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(183,227,75,0.025)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

          <div className="relative flex flex-col items-center w-full max-w-md mx-auto">
            {/* Hexagon Loader */}
            <div className="relative w-24 h-24 mb-8">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0"
              >
                <svg viewBox="0 0 100 100" className="w-full h-full fill-transparent stroke-[#252830] stroke-[1.5]">
                  <polygon points="50,5 90,27.5 90,72.5 50,95 10,72.5 10,27.5" />
                </svg>
              </motion.div>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="absolute inset-2"
              >
                <svg viewBox="0 0 100 100" className="w-full h-full fill-transparent stroke-[#B7E34B] stroke-[2]" strokeDasharray="20 10">
                  <polygon points="50,5 90,27.5 90,72.5 50,95 10,72.5 10,27.5" />
                </svg>
              </motion.div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-bold text-[#F2F4F8] tracking-tighter">
                  MUJEEB<span className="text-[#B7E34B]">.</span>
                </span>
              </div>
            </div>

            {/* Terminal Boot Sequence */}
            <div className="w-full bg-[#191B20] border border-[#252830] rounded-xl p-4 mb-6">
              <div className="flex items-center gap-2 mb-3 border-b border-[#252830] pb-2">
                <div className="w-2 h-2 rounded-full bg-neutral-600" />
                <div className="w-2 h-2 rounded-full bg-neutral-500" />
                <div className="w-2 h-2 rounded-full bg-[#35C982]" />
                <span className="text-[10px] text-[#949AA8] ml-2">sys_boot.sh</span>
              </div>
              <div className="text-xs space-y-1.5 min-h-[88px]">
                {BOOT_LINES.slice(0, visibleLines).map((line) => (
                  <div
                    key={line.text}
                    className={line.accent ? "text-[#B7E34B] font-semibold" : "text-[#35C982]"}
                  >
                    {line.text}
                  </div>
                ))}
              </div>
            </div>

            {/* Segmented Progress Bar */}
            <div className="w-full flex gap-1 h-1.5 mb-4">
              {Array.from({ length: 20 }).map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 rounded-sm transition-opacity duration-150 bg-[#B7E34B] ${
                    i < progress ? "opacity-100" : "opacity-15"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleSkip}
              className="text-[10px] text-[#949AA8] hover:text-[#B7E34B] font-mono tracking-widest uppercase transition-colors py-1.5 px-3 rounded-lg border border-[#252830] hover:border-[#B7E34B]/40 cursor-pointer"
            >
              Skip Boot Sequence [ESC]
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
