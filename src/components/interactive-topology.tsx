"use client";

import React, { useState } from "react";
import { Server, Shield, Network, Monitor, HardDrive, Database, Wifi } from "lucide-react";
import { soundManager } from "@/lib/sound";

interface NodeDetail {
  id: string;
  name: string;
  role: string;
  ip: string;
  status: "ONLINE" | "STANDBY" | "ROUTING";
  description: string;
  tools: string[];
}

const NODES: Record<string, NodeDetail> = {
  pfsense: {
    id: "pfsense",
    name: "pfSense Security Gateway",
    role: "Perimeter Firewall & Routing",
    ip: "192.168.1.1/24",
    status: "ONLINE",
    description: "Multi-WAN gateway managing VLAN segmentation, stateful inspection, and bandwidth traffic shaping.",
    tools: ["FreeRADIUS Captive Portal", "SNORT IDS", "DHCP Server", "DNS Resolver"],
  },
  samba: {
    id: "samba",
    name: "Samba Active Directory DC",
    role: "Identity & Access Directory",
    ip: "192.168.1.5",
    status: "ONLINE",
    description: "Linux-hosted Samba 4 domain controller handling user logon policies, Kerberos tickets, and LDAP authentication.",
    tools: ["Kerberos V5", "LDAP Bindings", "Group Policy (GPO)", "Roaming Profiles"],
  },
  fog: {
    id: "fog",
    name: "FOG PXE Server & NFS Pool",
    role: "Automated Disk Imaging & Storage",
    ip: "192.168.1.10",
    status: "ONLINE",
    description: "Centralized TFTP/PXE network deployment server with dynamic LVM storage expansion and NFS shared mount exports.",
    tools: ["PXE Bootloader", "TFTP Service", "NFS Storage Mount", "LVM Logical Volumes"],
  },
  fleet: {
    id: "fleet",
    name: "Lab Terminal Fleet (30+ Stations)",
    role: "Workstation Endpoints",
    ip: "192.168.1.100 - 130",
    status: "ROUTING",
    description: "Custom-assembled Intel H410 motherboards with NVMe storage. Monitored via Veyon and provisioned via unattended batch scripts.",
    tools: ["Intel H410 Chipset", "NVMe SSD Optimization", "Veyon Master/Service", "Silent Batch Automation"],
  },
  cloud: {
    id: "cloud",
    name: "Vercel Edge & Firebase",
    role: "Public Web Deployments",
    ip: "Edge CDN Anycast",
    status: "ONLINE",
    description: "Production web applications (DiGiHub Print Portal, DIGIHUB Computing Lab, ITQAN Friends, Portfolio) deployed with sub-second latency.",
    tools: ["Next.js App Router", "Firebase Auth / Firestore", "Vercel CDN", "Google Search Console"],
  },
};

export function InteractiveTopology() {
  const [selectedNode, setSelectedNode] = useState<string>("pfsense");
  const node = NODES[selectedNode];

  const handleSelect = (id: string) => {
    soundManager.playClick();
    setSelectedNode(id);
  };

  return (
    <div className="w-full flex flex-col h-full bg-[#101114] rounded-xl p-4 sm:p-5 border border-[#252830] text-left">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#252830]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#35C982]" />
          <span className="text-xs font-mono font-semibold text-[#F2F4F8] uppercase tracking-wider">
            Live Lab Topology Map
          </span>
        </div>
        <span className="text-[10px] font-mono text-[#B7E34B] px-2 py-0.5 rounded bg-[#191B20] border border-[#252830]">
          Interactive Node Inspect
        </span>
      </div>

      {/* SVG Interactive Architecture Graph */}
      <div className="relative w-full h-[140px] sm:h-[160px] bg-[#14161a] rounded-xl border border-[#252830] p-2 flex items-center justify-between overflow-x-auto scrollbar-none">
        {/* Connection Wire Lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" xmlns="http://www.w3.org/2000/svg">
          <line x1="18%" y1="50%" x2="40%" y2="28%" stroke="rgba(183, 227, 75, 0.35)" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="18%" y1="50%" x2="40%" y2="72%" stroke="rgba(183, 227, 75, 0.35)" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="40%" y1="28%" x2="70%" y2="50%" stroke="rgba(53, 201, 130, 0.35)" strokeWidth="1.5" />
          <line x1="40%" y1="72%" x2="70%" y2="50%" stroke="rgba(148, 154, 168, 0.35)" strokeWidth="1.5" />
          <line x1="70%" y1="50%" x2="90%" y2="50%" stroke="rgba(53, 201, 130, 0.4)" strokeWidth="1.5" strokeDasharray="4 2" />
        </svg>

        {/* Nodes Grid */}
        <div className="relative z-10 w-full flex items-center justify-between px-2 gap-2 min-w-[340px]">
          <button
            type="button"
            onClick={() => handleSelect("pfsense")}
            data-cursor-label={NODES.pfsense.name}
            data-cursor-meta={`${NODES.pfsense.ip} · ${NODES.pfsense.role}`}
            data-cursor-status={NODES.pfsense.status}
            className={`flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all duration-200 ${
              selectedNode === "pfsense"
                ? "bg-[#B7E34B]/15 border border-[#B7E34B]/70 scale-105"
                : "bg-[#191B20] border border-[#252830] hover:border-[#3a404d]"
            }`}
          >
            <Shield className="w-5 h-5 text-[#B7E34B]" />
            <span className="text-[10px] font-mono font-semibold text-[#F2F4F8]">pfSense</span>
          </button>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleSelect("samba")}
              data-cursor-label={NODES.samba.name}
              data-cursor-meta={`${NODES.samba.ip} · ${NODES.samba.role}`}
              data-cursor-status={NODES.samba.status}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl transition-all duration-200 ${
                selectedNode === "samba"
                  ? "bg-[#35C982]/15 border border-[#35C982]/70 scale-105"
                  : "bg-[#191B20] border border-[#252830] hover:border-[#3a404d]"
              }`}
            >
              <Database className="w-4 h-4 text-[#35C982]" />
              <span className="text-[10px] font-mono font-semibold text-[#F2F4F8]">Samba AD</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelect("fog")}
              data-cursor-label={NODES.fog.name}
              data-cursor-meta={`${NODES.fog.ip} · ${NODES.fog.role}`}
              data-cursor-status={NODES.fog.status}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl transition-all duration-200 ${
                selectedNode === "fog"
                  ? "bg-[#B7E34B]/15 border border-[#B7E34B]/70 scale-105"
                  : "bg-[#191B20] border border-[#252830] hover:border-[#3a404d]"
              }`}
            >
              <Server className="w-4 h-4 text-[#cbd0dc]" />
              <span className="text-[10px] font-mono font-semibold text-[#F2F4F8]">FOG / NFS</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSelect("fleet")}
            data-cursor-label="LAB TERMINAL FLEET"
            data-cursor-meta={`${NODES.fleet.ip} · ${NODES.fleet.role}`}
            data-cursor-status={NODES.fleet.status}
            className={`flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all duration-200 ${
              selectedNode === "fleet"
                ? "bg-[#35C982]/15 border border-[#35C982]/70 scale-105"
                : "bg-[#191B20] border border-[#252830] hover:border-[#3a404d]"
            }`}
          >
            <Monitor className="w-5 h-5 text-[#35C982]" />
            <span className="text-[10px] font-mono font-semibold text-[#F2F4F8]">30+ PCs</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect("cloud")}
            data-cursor-label={NODES.cloud.name}
            data-cursor-meta={`${NODES.cloud.ip} · ${NODES.cloud.role}`}
            data-cursor-status={NODES.cloud.status}
            className={`flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all duration-200 ${
              selectedNode === "cloud"
                ? "bg-[#B7E34B]/15 border border-[#B7E34B]/70 scale-105"
                : "bg-[#191B20] border border-[#252830] hover:border-[#3a404d]"
            }`}
          >
            <Wifi className="w-5 h-5 text-[#B7E34B]" />
            <span className="text-[10px] font-mono font-semibold text-[#F2F4F8]">Cloud/Vercel</span>
          </button>
        </div>
      </div>

      {/* Selected Node Technical Telemetry */}
      <div className="mt-3 p-3 rounded-xl bg-[#191B20] border border-[#252830]">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#F2F4F8] font-mono">{node.name}</span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#35C982]/10 text-[#35C982] border border-[#35C982]/25">
              {node.status}
            </span>
          </div>
          <span className="text-[10px] font-mono text-[#B7E34B]">{node.ip}</span>
        </div>
        <p className="text-[11px] text-[#949AA8] font-sans leading-relaxed mb-2">
          {node.description}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {node.tools.map((t) => (
            <span
              key={t}
              className="text-[9px] font-mono px-2 py-0.5 rounded-md bg-[#101114] border border-[#252830] text-[#cbd0dc]"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
