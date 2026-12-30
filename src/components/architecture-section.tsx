"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Database, Flame, Globe, HardDrive, Layers, Network, Server, Shield } from "lucide-react";

type LayerId = "network" | "virtualization" | "identity" | "storage";

const BLUEPRINT_LAYERS: Array<{
  id: LayerId;
  tab: string;
  title: string;
  tech: string;
  role: string;
  detail: string;
  icon: typeof Network;
}> = [
  {
    id: "network",
    tab: "Network",
    title: "Network Edge & Routing",
    tech: "pfSense · VLANs · DNS · RADIUS",
    role: "Perimeter boundary, segmentation & traffic policy",
    detail:
      "Separates lab workstations, services, and guest devices cleanly with firewall rules, DNS logging, and captive-portal auth.",
    icon: Network,
  },
  {
    id: "virtualization",
    tab: "Virtualization",
    title: "Virtualization Platform",
    tech: "Proxmox VE · Linux VMs · Containers",
    role: "Isolated service hosting & snapshot recovery",
    detail:
      "Consolidates directory, imaging, telemetry, and web tooling into reproducible virtual guests with fast rollback snapshots.",
    icon: Server,
  },
  {
    id: "identity",
    tab: "Identity",
    title: "Centralized Directory",
    tech: "Samba Active Directory · Kerberos · LDAP",
    role: "Single sign-on & workstation policy",
    detail:
      "Manages accounts, domain join workflows, and baseline workstation access across the computing lab fleet.",
    icon: Shield,
  },
  {
    id: "storage",
    tab: "Storage",
    title: "Shared Storage & Imaging",
    tech: "TrueNAS · NFS · LVM · FOG Server",
    role: "Centralized image pools & backups",
    detail:
      "Backs PXE/FOG golden images and shared datasets so lab machines can be reprovisioned reliably over the local network.",
    icon: HardDrive,
  },
];

const PORTFOLIO_MODULES = [
  {
    title: "Next.js App Router",
    description:
      "Server-rendered routes and lean client boundaries for fast initial paint and clean metadata discovery.",
    icon: Globe,
    accent: "text-[#B7E34B]",
  },
  {
    title: "Firebase & Firestore",
    description:
      "Real-time content context and message persistence without requiring a full rebuild for every update.",
    icon: Database,
    accent: "text-[#35C982]",
  },
  {
    title: "Framer Motion + R3F",
    description:
      "Single unified WebGL canvas paired with adaptive FX / Lite controls and compositor-friendly transforms.",
    icon: Layers,
    accent: "text-[#B7E34B]",
  },
  {
    title: "Resend & AI Routes",
    description:
      "Lazy-initialized email API routes and a grounded chat endpoint wired to Mujeeb AI and MUJEEB OS.",
    icon: Flame,
    accent: "text-[#35C982]",
  },
];

export function ArchitectureSection() {
  const [activeLayer, setActiveLayer] = useState<LayerId>("network");
  const current = BLUEPRINT_LAYERS.find((l) => l.id === activeLayer) ?? BLUEPRINT_LAYERS[0];
  const CurrentIcon = current.icon;

  return (
    <section
      className="py-24 md:py-32 relative overflow-hidden bg-transparent"
      id="architecture"
      aria-label="Architecture Lab & System Blueprint"
    >
      <div className="container mx-auto px-6 max-w-5xl relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.65 }}
          className="text-center mb-12"
        >
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#B7E34B] mb-2">
            03 / Architecture Lab
          </p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-3 text-[#F2F4F8]">
            System <span className="text-[#B7E34B]">Blueprint.</span>
          </h2>
          <p className="text-base md:text-lg text-[#949AA8] max-w-2xl mx-auto">
            Conceptual overview of how my lab infrastructure connects — zero private credentials or sensitive IPs exposed.
          </p>
        </motion.div>

        {/* Interactive Conceptual Blueprint (Pure Inline SVG · Zero Animation Loop) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
          className="rounded-2xl glass-card p-5 sm:p-7 mb-10 border border-white/[0.08]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#949AA8]">
              DIGIHUB.NET · Conceptual Layers
            </span>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Architecture layers">
              {BLUEPRINT_LAYERS.map((layer) => {
                const selected = activeLayer === layer.id;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveLayer(layer.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#B7E34B] text-[#101114] border-[#B7E34B] font-bold"
                        : "bg-[#101114]/80 text-[#949AA8] border-[#252830] hover:text-[#F2F4F8] hover:border-[#3a404d]"
                    }`}
                  >
                    {layer.tab}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Crisp Inline SVG Diagram */}
          <div className="w-full overflow-x-auto pb-2">
            <svg
              viewBox="0 0 800 132"
              className="w-full min-w-[620px] h-auto"
              role="img"
              aria-label="Conceptual four-layer lab architecture: Network Edge, Virtualization, Identity, and Storage"
            >
              {/* Connecting lines */}
              <line x1="175" y1="66" x2="225" y2="66" stroke="#252830" strokeWidth="2" />
              <line x1="375" y1="66" x2="425" y2="66" stroke="#252830" strokeWidth="2" />
              <line x1="575" y1="66" x2="625" y2="66" stroke="#252830" strokeWidth="2" />

              {BLUEPRINT_LAYERS.map((layer, idx) => {
                const x = 15 + idx * 200;
                const active = activeLayer === layer.id;
                const stroke = active ? "#B7E34B" : "#252830";
                const dotColor = active ? "#B7E34B" : "#35C982";
                const labelShort =
                  idx === 0 ? "pfSense" : idx === 1 ? "Proxmox VE" : idx === 2 ? "Samba AD" : "TrueNAS";
                const sub =
                  idx === 0 ? "Network Edge" : idx === 1 ? "Virtualization" : idx === 2 ? "Identity" : "Shared Storage";

                return (
                  <g
                    key={layer.id}
                    onClick={() => setActiveLayer(layer.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={24}
                      width={160}
                      height={84}
                      rx={14}
                      fill={active ? "#191B20" : "#101114"}
                      stroke={stroke}
                      strokeWidth={active ? 2 : 1.2}
                    />
                    <circle cx={x + 22} cy={46} r={4} fill={dotColor} />
                    <text
                      x={x + 34}
                      y={49}
                      fill={active ? "#B7E34B" : "#949AA8"}
                      fontSize="10"
                      fontFamily="ui-monospace, monospace"
                    >
                      {`0${idx + 1} / ${layer.tab.toUpperCase()}`}
                    </text>
                    <text
                      x={x + 20}
                      y={76}
                      fill="#F2F4F8"
                      fontSize="16"
                      fontWeight="700"
                      fontFamily="system-ui, sans-serif"
                    >
                      {labelShort}
                    </text>
                    <text
                      x={x + 20}
                      y={96}
                      fill="#7c8392"
                      fontSize="11"
                      fontFamily="ui-monospace, monospace"
                    >
                      {sub}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Active Layer Detail Panel */}
          <div className="mt-4 p-4 sm:p-5 rounded-xl glass-inset border border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <span className="w-10 h-10 rounded-xl bg-[#B7E34B]/10 border border-[#B7E34B]/30 flex items-center justify-center shrink-0">
              <CurrentIcon className="w-5 h-5 text-[#B7E34B]" />
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h3 className="text-sm font-bold text-[#F2F4F8]">{current.title}</h3>
                <span className="text-[10px] font-mono text-[#35C982]">{current.tech}</span>
              </div>
              <p className="text-xs sm:text-sm text-[#949AA8] leading-relaxed">{current.detail}</p>
            </div>
            <span className="text-[10px] font-mono text-[#7c8392] uppercase tracking-wider shrink-0">
              {current.role}
            </span>
          </div>
        </motion.div>

        {/* Portfolio Under-The-Hood Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PORTFOLIO_MODULES.map((mod, index) => {
            const Icon = mod.icon;
            return (
              <motion.div
                key={mod.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.5, delay: index * 0.06 }}
                data-cursor-target=""
                data-cursor-label={mod.title}
                data-cursor-meta="PORTFOLIO ARCHITECTURE MODULE"
                data-cursor-status="ACTIVE"
                className="p-6 rounded-2xl glass-card border border-white/[0.08] hover:border-[#B7E34B]/35 transition-colors flex gap-4 items-start"
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-[#252830] bg-[#101114] shrink-0">
                  <Icon className={`w-5 h-5 ${mod.accent}`} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#F2F4F8] mb-1.5">{mod.title}</h3>
                  <p className="text-sm text-[#949AA8] leading-relaxed">{mod.description}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
