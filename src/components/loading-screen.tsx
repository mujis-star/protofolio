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
  const [isVisible, setIsVisible] = useState(true);
  const [visibleLines, setVisibleLines] = useState(1);
  const [progress, setProgress] = useState(2);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const finishedRef = useRef(false);

  useEffect(() => {
    const finish = (markVisited = true) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (markVisited) {
        try {
          localStorage.setItem("hasVisited", "true");
        } catch {
          // ignore storage restrictions
        }
      }
      setIsVisible(false);
      onCompleteRef.current();
    };

    try {
      if (localStorage.getItem("hasVisited") === "true") {
        finish(false);
        return;
      }
    } catch {
      // proceed with boot sequence if storage unavailable
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish(true);
    };
    window.addEventListener("keydown", onKeyDown);

    // Deterministic timer-driven boot steps so lines & bar never stall blank
    const lineTimers = [
      setTimeout(() => setVisibleLines(2), 380),
      setTimeout(() => setVisibleLines(3), 780),
      setTimeout(() => setVisibleLines(4), 1180),
    ];

    const start = performance.now();
    const durationMs = 1550;
    const progressTimer = setInterval(() => {
      const ratio = Math.min(1, (performance.now() - start) / durationMs);
      setProgress(Math.max(2, Math.round(ratio * 20)));
      if (ratio >= 1) clearInterval(progressTimer);
    }, 55);

    const exitTimer = setTimeout(() => finish(true), 1750);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      lineTimers.forEach(clearTimeout);
      clearInterval(progressTimer);
      clearTimeout(exitTimer);
    };
  }, []);

  const handleSkip = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      localStorage.setItem("hasVisited", "true");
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
          className="fixed inset-0 z-[1000] grid place-items-center bg-[#101114] font-mono p-6"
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
              <div className="text-xs space-y-1.5 min-h-[82px]">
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
