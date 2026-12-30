"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Cpu, Globe, Layers, Server, Sparkles } from "lucide-react";
import { useContent } from "@/context/content-context";
import { SpotlightCard } from "@/components/spotlight-card";

const EXPLORING_ITEMS = [
  { label: "AI Agents", hint: "Tool-calling assistants & hybrid local/API workflows." },
  { label: "Three.js & R3F", hint: "Single-canvas WebGL scenes with low-lag rendering." },
  { label: "Cloud Architecture", hint: "Zero-config edge deploys & resilient API routes." },
  { label: "System Design", hint: "Telemetry pipelines, AD automation & fault isolation." },
];

const STATUS_TILES = [
  {
    icon: Globe,
    label: "Identity",
    value: "Systems & Network Builder",
    meta: "Kannur, Kerala · India",
    accent: "#35C982",
  },
  {
    icon: Sparkles,
    label: "Current Focus",
    value: "Synapse & Hybrid AI",
    meta: "Desktop tooling · Smart ops",
    accent: "#B7E34B",
  },
  {
    icon: Server,
    label: "Core Infra",
    value: "pfSense · Proxmox · AD",
    meta: "VLANs · PXE / FOG · NFS",
    accent: "#35C982",
  },
  {
    icon: Cpu,
    label: "Portfolio Edition",
    value: "2026 · Next.js 16",
    meta: "Adaptive FX · WebGL Twin",
    accent: "#B7E34B",
  },
];

export function TechStack() {
  const data = useContent();
  const [activeHint, setActiveHint] = useState<string>(EXPLORING_ITEMS[0].hint);

  return (
    <section id="skills" className="py-24 md:py-32 relative overflow-hidden bg-transparent">
      <div className="container mx-auto px-6 max-w-5xl relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.65 }}
          className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#B7E34B] mb-2">
              02 / Operations Dashboard
            </p>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-3 text-[#F2F4F8]">
              Engineering <span className="text-[#B7E34B]">Stack.</span>
            </h2>
            <p className="text-base md:text-lg text-[#949AA8] max-w-xl">
              An operational overview of the infrastructure, networks, software, and AI tooling behind my builds.
            </p>
          </div>

          <div className="inline-flex self-start md:self-auto items-center gap-2.5 px-4 py-2 rounded-full glass-card text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-[#35C982]" />
            <span className="uppercase tracking-[0.14em] text-[#cbd0dc]">Systems Operational</span>
          </div>
        </motion.div>

        {/* Operational Bento Status Strip (Pure CSS Grid · Zero JS Loop) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          {STATUS_TILES.map((tile) => {
            const Icon = tile.icon;
            return (
              <div
                key={tile.label}
                data-cursor-target=""
                data-cursor-label={tile.label}
                data-cursor-meta={tile.meta}
                data-cursor-status="LIVE"
                className="rounded-2xl glass-card p-5 flex flex-col justify-between gap-3 border border-white/[0.08] hover:border-[#B7E34B]/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#949AA8]">
                    {tile.label}
                  </span>
                  <Icon className="w-4 h-4" style={{ color: tile.accent }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#F2F4F8] tracking-tight">{tile.value}</p>
                  <p className="text-[11px] font-mono text-[#7c8392] mt-1">{tile.meta}</p>
                </div>
              </div>
            );
          })}
        </motion.div>

        {/* Skill Domain Bento Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.skills.map((skillGroup, groupIndex) => (
            <motion.div
              key={skillGroup.category}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, delay: groupIndex * 0.08 }}
              data-cursor-target=""
              data-cursor-label={skillGroup.category}
              data-cursor-meta={`${skillGroup.items.length} TOOLS · ${skillGroup.items.slice(0, 3).join(" / ")}`}
              data-cursor-status="READY"
            >
              <SpotlightCard className="p-7 h-full group border border-white/[0.08] hover:border-[#B7E34B]/35 transition-colors">
                <div className="relative z-10 flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg glass-inset flex items-center justify-center text-[#B7E34B]">
                      <Layers className="w-4 h-4" />
                    </span>
                    <h3 className="text-base font-bold text-[#F2F4F8] group-hover:text-[#B7E34B] transition-colors">
                      {skillGroup.category}
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono text-[#7c8392]">
                    {String(skillGroup.items.length).padStart(2, "0")}
                  </span>
                </div>
                <ul className="relative z-10 flex flex-wrap gap-2">
                  {skillGroup.items.map((item) => (
                    <li
                      key={item}
                      className="px-3 py-1.5 rounded-lg glass-inset text-[#cbd0dc] text-xs font-mono border border-white/[0.06] hover:border-[#B7E34B]/40 hover:text-[#F2F4F8] transition-colors"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>

        {/* Currently Exploring Bento Strip with One-Line Micro-Interaction */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-8 p-6 md:p-7 rounded-2xl glass-card flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
        >
          <div className="relative z-10 max-w-md">
            <h4 className="text-[11px] font-mono text-[#B7E34B] uppercase tracking-[0.18em] mb-1.5 font-semibold">
              Currently Exploring
            </h4>
            <p className="text-sm text-[#cbd0dc] transition-opacity">{activeHint}</p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-2">
            {EXPLORING_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                onMouseEnter={() => setActiveHint(item.hint)}
                onFocus={() => setActiveHint(item.hint)}
                onClick={() => setActiveHint(item.hint)}
                className="px-3 py-1.5 text-xs font-mono rounded-lg glass-inset text-[#cbd0dc] font-medium border border-white/[0.08] hover:border-[#B7E34B]/55 hover:text-[#B7E34B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
