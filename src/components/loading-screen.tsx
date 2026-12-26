"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

export function LoadingScreen({ onComplete }: { onComplete: () => void }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const hasVisited = localStorage.getItem("hasVisited");
    
    if (hasVisited) {
      setIsVisible(false);
      onComplete();
      return;
    }

    const skip = () => {
      setIsVisible(false);
      localStorage.setItem("hasVisited", "true");
      onComplete();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    window.addEventListener("keydown", handleKeyDown);

    // Show loading screen for at least 2.0 seconds
    const timer = setTimeout(() => {
      setIsVisible(false);
      localStorage.setItem("hasVisited", "true");
      setTimeout(onComplete, 800);
    }, 2000);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setIsVisible(false);
    localStorage.setItem("hasVisited", "true");
    onComplete();
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.1, filter: "blur(10px)", transition: { duration: 0.8, ease: "easeInOut" } }}
          className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-[#101114] font-mono"
        >
          {/* Subtle Grid Background */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(183,227,75,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(183,227,75,0.025)_1px,transparent_1px)] bg-[size:40px_40px]" />

          <div className="relative flex flex-col items-center max-w-md w-full px-6">
            {/* Unique Hexagon Loader */}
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
              <div className="text-xs text-[#35C982]/90 space-y-1">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>{">"} INITIALIZING PFSENSE GATEWAY & RADIUS AUTH...</motion.div>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>{">"} MOUNTING NFS POOLS & EXTENDING LVM STORAGE...</motion.div>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}>{">"} SYNCHRONIZING SAMBA AD DIRECTORY & VEYON FLEET...</motion.div>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.0 }} className="text-[#B7E34B]">{">"} LAB ENVIRONMENT ONLINE. WELCOME MUJEEB.</motion.div>
              </div>
            </div>

            {/* Segmented Progress Bar */}
            <div className="w-full flex gap-1 h-1 mb-4">
              {[...Array(20)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0.15 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex-1 bg-[#B7E34B] rounded-sm"
                />
              ))}
            </div>

            <button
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
