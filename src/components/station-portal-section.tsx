"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { Bot, ChevronLeft, ChevronRight, Compass, Monitor, Orbit } from "lucide-react";

export function StationPortalSection() {
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#station") {
      const id = window.setTimeout(() => {
        document.getElementById("station")?.scrollIntoView({ behavior: "smooth" });
      }, 350);
      return () => window.clearTimeout(id);
    }
  }, []);

  const openRoom = (preset: "overview" | "screen-focus") => {
    window.dispatchEvent(
      new CustomEvent("webgl:explore-room", { detail: { open: true, preset } })
    );
  };

  const stepSlide = (delta: number) => {
    window.dispatchEvent(new CustomEvent("webgl:screen-slide", { detail: { delta } }));
  };

  return (
    <section
      id="station"
      aria-label="In-Monitor Portfolio Display"
      className="relative min-h-[100vh] flex flex-col justify-end pb-10 pt-24 overflow-hidden bg-transparent pointer-events-none"
    >
      {/* Clean minimal bar hugging the bottom edge so the zoomed-in 3D monitor fills the viewport unobstructed */}
      <div className="container mx-auto px-6 relative z-10 flex flex-wrap items-center justify-center sm:justify-between gap-3">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5 }}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full glass-card px-2 py-1.5"
        >
          <button
            type="button"
            onClick={() => stepSlide(-1)}
            aria-label="Previous monitor slide"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#cbd0dc] hover:text-[#B7E34B] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 text-[10px] font-mono uppercase tracking-[0.16em] text-[#B7E34B]">
            Live Inside Monitor
          </span>
          <button
            type="button"
            onClick={() => stepSlide(1)}
            aria-label="Next monitor slide"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#cbd0dc] hover:text-[#B7E34B] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="pointer-events-auto flex flex-wrap items-center gap-2.5"
        >
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("webgl:open-pc", { detail: { open: true } }))}
            data-cursor-label="USE COMPUTER"
            data-cursor-meta="MUJEEB OS · TERMINAL · BROWSER · APPS"
            data-cursor-status="OS LIVE"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#B7E34B] px-4 text-xs font-bold text-[#101114] transition-all hover:bg-[#c5ec63] cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Use Computer</span>
          </button>
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("deskbot:chat", { detail: { open: true } }));
              window.dispatchEvent(new CustomEvent("deskbot:action", { detail: { action: "wave" } }));
            }}
            data-cursor-label="ASK DESK BOT"
            data-cursor-meta="AI CHAT · DANCE · BACKFLIP · HANDSTAND"
            data-cursor-status="AI LIVE"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#B7E34B]/45 bg-[#B7E34B]/12 backdrop-blur-md px-4 text-xs font-mono font-semibold text-[#B7E34B] hover:bg-[#B7E34B]/22 transition-all cursor-pointer"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Ask Bot</span>
          </button>
          <button
            type="button"
            onClick={() => openRoom("overview")}
            data-cursor-label="STEP BACK TO ROOM"
            data-cursor-meta="ORBIT FULL 3D BATTLE STATION"
            data-cursor-status="ROOM"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#35C982]/40 bg-[#101318]/85 backdrop-blur-md px-4 text-xs font-mono font-semibold text-[#35C982] hover:bg-[#35C982]/15 transition-all cursor-pointer"
          >
            <Orbit className="w-3.5 h-3.5" />
            <span>Step Back</span>
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            data-cursor-label="RETURN TO ORBIT"
            data-cursor-meta="BACK TO EARTH & HERO"
            data-cursor-status="JUMP"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#252830] bg-[#191B20]/85 backdrop-blur-md px-4 text-xs font-mono font-semibold text-[#cbd0dc] hover:text-[#F2F4F8] transition-all"
          >
            <Compass className="w-3.5 h-3.5 text-[#35C982]" />
            <span>Orbit</span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
