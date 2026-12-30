"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Terminal as TerminalIcon, Network, User } from "lucide-react";
import { useContent } from "@/context/content-context";
import { soundManager } from "@/lib/sound";
import { smoothScrollTo } from "@/components/smooth-scroll";
import { InteractiveTopology } from "@/components/interactive-topology";

const codeTokens = [
  { text: "#!/bin/bash\n", color: "text-neutral-500" },
  { text: "# Computer Lab Systems Initializer\n\n", color: "text-neutral-500" },
  
  { text: "echo ", color: "text-pink-500" },
  { text: '"[INIT] Checking pfSense Gateway: 192.168.1.1 OK"', color: "text-green-400" },
  { text: ";\n", color: "text-white" },
  
  { text: "systemctl ", color: "text-yellow-300" },
  { text: "status ", color: "text-blue-300" },
  { text: "samba-ad-dc.service", color: "text-orange-400" },
  { text: " --no-pager;\n", color: "text-white" },
  
  { text: "mount ", color: "text-yellow-300" },
  { text: "-t nfs 192.168.1.10:/images /mnt/fog_images;\n", color: "text-blue-300" },
  
  { text: "echo ", color: "text-pink-500" },
  { text: '"[PROVISION] Running unattended workstation batch sequence..."', color: "text-cyan-400" },
  { text: ";\n", color: "text-white" },
  
  { text: "veyon-cli ", color: "text-yellow-300" },
  { text: "networkdiscovery scan;\n", color: "text-green-400" },
  
  { text: "echo ", color: "text-pink-500" },
  { text: '"[STATUS] 30+ Terminals Synchronized & Ready."', color: "text-emerald-400" },
  { text: ";\n", color: "text-white" }
];

function InteractiveTerminal() {
  const [history, setHistory] = useState<string[]>([
    "pfSense Gateway: 192.168.1.1 [ONLINE]",
    "Samba AD DC: Kerberos & LDAP Auth Active",
    "FOG Imaging Server: PXE Boot & NFS Mounted",
    "Type 'help' to inspect systems, or press TAB for commands."
  ]);
  const [input, setInput] = useState("");
  const [historyCommands, setHistoryCommands] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const terminalScrollRef = useRef<HTMLDivElement>(null);
  const didMountRef = useRef(false);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    soundManager.playKeypress();

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (historyCommands.length === 0) return;
      const nextIdx = historyIndex + 1 < historyCommands.length ? historyIndex + 1 : historyIndex;
      setHistoryIndex(nextIdx);
      setInput(historyCommands[historyCommands.length - 1 - nextIdx] || "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex > 0) {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setInput(historyCommands[historyCommands.length - 1 - nextIdx] || "");
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInput("");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const allCmds = ["help", "lab", "network", "topology", "projects", "skills", "ping", "uptime", "contact", "resume", "clear"];
      const match = allCmds.find((c) => c.startsWith(input.toLowerCase()));
      if (match) {
        setInput(match);
      }
    }
  };

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input.trim().toLowerCase();
    if (!cmd) return;

    soundManager.playSuccess();
    setHistoryCommands((prev) => [...prev, cmd]);
    setHistoryIndex(-1);

    let response = "";
    switch (cmd) {
      case "help":
        response = "Available Commands:\n- lab       : inspect hardware specs & batch automation\n- network   : pfSense firewall, RADIUS & Samba AD details\n- projects  : list production systems & web deployments\n- ping      : check live latency to gateway & edge\n- uptime    : print lab uptime & system status\n- skills    : view infrastructure & frontend stack\n- contact   : email, phone & social coordinates\n- resume    : download verified CV document\n- clear     : reset console buffer";
        break;
      case "lab":
        response = "Lab Administration Fleet:\n- Terminals  : 30+ custom Intel H410 stations (NVMe SSDs)\n- Management : Veyon Master classroom sync & monitoring\n- Automation : Unattended silent batch scripts for VS Code, Python, Adobe CC";
        break;
      case "network":
        response = "Enterprise Network Stack:\n- Firewall    : pfSense perimeter router with VLAN policies\n- Auth/Billing: Captive Portal integrated with FreeRADIUS\n- Directory   : Samba Active Directory Domain Controller\n- Storage     : FOG Project PXE server + NFS image repository";
        break;
      case "ping":
        response = "PING 192.168.1.1 (gateway): 64 bytes, icmp_seq=1 time=0.42 ms\nPING edge.vercel.app (cdn): 64 bytes, icmp_seq=2 time=18.4 ms\n--- ping statistics --- 0% packet loss, status: OPTIMAL";
        break;
      case "uptime":
        response = "System Uptime: 42 days, 14 hours, 18 min\nActive Sessions: 32 authenticated users\nMemory Usage: 4.8 GB / 16.0 GB (30%)\nStatus: ALL SERVICES HEALTHY";
        break;
      case "projects":
        response = "Live Deployments:\n01 Synapse (v4.11.9.6): Black-themed, Veyon-like classroom & BYOD app (40 nodes)\n02 DiGiHub Print Portal: print.digihub.net (Campus print & Canon iR2224 portal)\n03 DIGIHUB Computing Lab: lab.digihub.net (3D digital twin & 23-node telemetry)\n04 DIGIHUB Telemetry 2.0: watcher.digihub.net (pfSense DNS syslog & compliance)\n05 ITQAN Friends: itqan-friends.vercel.app (Next.js + Firebase)\n06 Lab Provisioning: Unattended batch installation suite\n07 FOG & NFS: Centralized network imaging & LVM storage";
        break;
      case "resume":
        response = "Opening verified resume: /resume.pdf";
        if (typeof window !== "undefined") {
          window.open("/resume.pdf", "_blank");
        }
        break;
      case "contact":
        response = "Coordinates:\n- Location: Kannur, Kerala, India\n- Email   : mujisworld09@gmail.com\n- Phone   : +91 9746613860\n- GitHub  : github.com/mujis-star\n- LinkedIn: linkedin.com/in/mujeeb-rahman";
        break;
      case "skills":
        response = "Systems  : Proxmox VE, TrueNAS, Ubuntu, Kali Linux, Batch Scripting\nNetwork  : pfSense, RADIUS, Samba AD, NFS, LVM, FOG, Veyon\nWeb Dev  : JavaScript, Next.js, React, Firebase Auth/Firestore, Vercel\nCreative : Adobe Creative Cloud, Filmora, A3 Tabloid Editorial Layout";
        break;
      case "clear":
        setHistory([]);
        setInput("");
        return;
      default:
        response = `Command not recognized: '${cmd}'. Type 'help' for options.`;
    }

    setHistory((prev) => [...prev, `> ${input}`, response]);
    setInput("");
  };

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (terminalScrollRef.current) {
      terminalScrollRef.current.scrollTo({
        top: terminalScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [history]);

  return (
    <div className="h-full flex flex-col font-mono text-[11px] sm:text-xs text-[#35C982] text-left">
      <div
        ref={terminalScrollRef}
        className="flex-1 overflow-y-auto space-y-1.5 pr-2 scrollbar-none h-[140px] sm:h-[180px] lg:h-[200px]"
      >
        {history.map((line, i) => (
          <div key={i} className="whitespace-pre-wrap leading-relaxed">
            {line}
          </div>
        ))}
      </div>
      <form onSubmit={handleCommand} className="flex items-center mt-2 border-t border-[#252830] pt-2 shrink-0">
        <span className="text-[#B7E34B] mr-2 font-bold">$</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="type command (or press Tab)..."
          className="flex-1 bg-transparent text-[#F2F4F8] placeholder:text-[#6f7685] outline-none border-none p-0 focus:ring-0 text-[11px] sm:text-xs font-mono"
        />
      </form>
    </div>
  );
}

export function HeroSection() {
  const data = useContent();
  const [activeTab, setActiveTab] = useState<"terminal" | "topology">("terminal");

  const switchTab = (tab: "terminal" | "topology") => {
    soundManager.playClick();
    setActiveTab(tab);
  };

  return (
    <section className="relative min-h-[calc(100vh-5rem)] flex items-center pt-20 md:pt-0 overflow-hidden">
      {/* Subtle Grid & Restrained Accent Glow */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#B7E34B]/[0.03] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,white,transparent_75%)] pointer-events-none" />

      <div className="container relative z-10 px-6 mx-auto max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Left Content */}
          <div className="flex flex-col items-start text-left">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-xs font-mono mb-8"
            >
              <span className="w-2 h-2 rounded-full bg-[#35C982]" />
              <span className="text-[#cbd0dc]">{data.personal.availabilityStatus}</span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#B7E34B] mb-2">
                Systems / Network / Full-Stack
              </p>
              <h2 className="text-lg sm:text-xl font-medium text-[#949AA8] mb-2">
                {data.personal.name}
              </h2>
              <h1 className="text-[clamp(2.35rem,4.8vw,3.75rem)] font-black tracking-tighter mb-6 leading-[1.06] text-[#F2F4F8]">
                {data.personal.role.split(" ").slice(0, -1).join(" ")}{" "}
                <span className="text-[#B7E34B]">
                  {data.personal.role.split(" ").slice(-1).join(" ")}
                </span>
              </h1>
            </motion.div>

            {/* Value Proposition & Brand Statement */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="mb-8 flex flex-col gap-4 text-left"
            >
              <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-xs font-mono uppercase tracking-widest text-[#949AA8]">
                <span>pfSense</span>
                <span className="text-[#3a404d]">•</span>
                <span>Proxmox VE</span>
                <span className="text-[#3a404d]">•</span>
                <span>Samba AD</span>
                <span className="text-[#3a404d]">•</span>
                <span>Next.js</span>
                <span className="text-[#3a404d]">•</span>
                <span>Firebase</span>
                <span className="text-[#3a404d]">•</span>
                <span>FOG Server</span>
                <span className="text-[#3a404d]">•</span>
                <span className="text-[#B7E34B]">AI Tools</span>
              </div>
              <p className="text-sm md:text-base font-normal text-[#b3b9c6] max-w-md leading-relaxed">
                {data.personal.bio}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto"
            >
              <a
                href="#projects"
                onClick={(e) => {
                  e.preventDefault();
                  smoothScrollTo("projects");
                }}
                data-cursor-label="VIEW PROJECTS"
                data-cursor-meta="SYNAPSE · PRINT PORTAL · 3D LAB · TELEMETRY"
                data-cursor-status="JUMP"
                className="group flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#B7E34B] px-7 text-sm font-bold text-[#101114] transition-all duration-200 hover:bg-[#c5ec63] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101114]"
              >
                <Sparkles className="w-4 h-4" />
                View Projects
              </a>
              <a
                href="/resume.pdf"
                download
                data-cursor-label="RESUME.PDF"
                data-cursor-meta="DOWNLOAD VERIFIED CV DOCUMENT"
                data-cursor-status="FILE"
                className="group flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#252830] bg-[#191B20] px-7 text-sm font-semibold text-[#F2F4F8] transition-all duration-200 hover:border-[#3a404d] hover:bg-[#20232a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101114]"
              >
                Download Resume
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
            </motion.div>

            {/* Professional Stats HUD */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.0 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-9 mt-9 border-t border-[#252830] w-full"
            >
              <div>
                <div className="text-xl md:text-2xl font-bold text-[#F2F4F8] font-heading whitespace-nowrap">30+</div>
                <div className="text-[10px] text-[#949AA8] mt-1 font-mono uppercase tracking-wider">Workstations Managed</div>
              </div>
              <div>
                <div className="text-xl md:text-2xl font-bold text-[#B7E34B] font-heading whitespace-nowrap">Gigabit</div>
                <div className="text-[10px] text-[#949AA8] mt-1 font-mono uppercase tracking-wider">PXE / FOG Network</div>
              </div>
              <div>
                <div className="text-lg md:text-xl font-bold text-[#F2F4F8] font-heading whitespace-nowrap">Zero-Touch</div>
                <div className="text-[10px] text-[#949AA8] mt-1 font-mono uppercase tracking-wider">Silent Automation</div>
              </div>
              <div>
                <div className="text-lg md:text-xl font-bold text-[#35C982] font-heading whitespace-nowrap">Production</div>
                <div className="text-[10px] text-[#949AA8] mt-1 font-mono uppercase tracking-wider">Next.js & Vercel Live</div>
              </div>
            </motion.div>
          </div>

          {/* Right Container (Multi-Mode Engineering Dashboard — 3D robot orbits the Earth globe behind!) */}
          <div className="relative">

          <motion.div
            initial={{ opacity: 0, scale: 0.95, x: 50 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.4, type: "spring", stiffness: 100 }}
            data-cursor-target=""
            data-cursor-label={activeTab === "terminal" ? "LIVE TERMINAL" : "NETWORK TOPOLOGY"}
            data-cursor-meta={
              activeTab === "terminal"
                ? "192.168.1.1 · 30+ STATIONS · LATENCY 0.42MS"
                : "5 INFRASTRUCTURE NODES · CLICK TO INSPECT"
            }
            data-cursor-status={activeTab === "terminal" ? "ONLINE" : "ROUTING"}
            className="relative w-full aspect-square md:aspect-[4/3] lg:aspect-[4/3] rounded-2xl overflow-hidden glass-card flex flex-col justify-between"
          >
            {/* Top Bar (Interactive Mode Tabs) */}
            <div className="relative z-30 p-3 sm:p-4 flex justify-between items-center bg-[#191B20]/55 border-b border-white/[0.08] backdrop-blur-xl">
              <div className="flex gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => switchTab("terminal")}
                  data-cursor-label="TERMINAL MODE"
                  data-cursor-meta="RUN HELP · LAB · NETWORK · PING · PROJECTS"
                  data-cursor-status={activeTab === "terminal" ? "ACTIVE" : "SWITCH"}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                    activeTab === "terminal"
                      ? "bg-[#B7E34B] text-[#101114]"
                      : "bg-[#101114] text-[#949AA8] border border-[#252830] hover:text-[#F2F4F8]"
                  }`}
                >
                  <TerminalIcon className="w-3.5 h-3.5" />
                  <span>Terminal</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("topology")}
                  data-cursor-label="TOPOLOGY MODE"
                  data-cursor-meta="INSPECT PFSENSE · SAMBA AD · FOG · 30+ PCS"
                  data-cursor-status={activeTab === "topology" ? "ACTIVE" : "SWITCH"}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                    activeTab === "topology"
                      ? "bg-[#B7E34B] text-[#101114]"
                      : "bg-[#101114] text-[#949AA8] border border-[#252830] hover:text-[#F2F4F8]"
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>Network Topology</span>
                </button>
              </div>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#101114] border border-[#252830] text-[10px] font-mono text-[#35C982] uppercase tracking-widest hidden sm:flex">
                <span className="w-1.5 h-1.5 rounded-full bg-[#35C982]" />
                SYS.ACTIVE
              </div>
            </div>

            {/* Tab 1: Terminal Mode */}
            {activeTab === "terminal" && (
              <div className="relative flex-1 p-4 sm:p-6 overflow-hidden flex flex-col justify-between bg-[#101114]/45">
                {/* Profile background subtle layer temporarily turned off */}
                <div className="absolute inset-0 z-0 pointer-events-none bg-[#101114]/70" />
                
                {/* Subtle scanline */}
                <motion.div 
                  animate={{ top: ["0%", "100%", "0%"] }}
                  transition={{ duration: 7, ease: "linear", repeat: Infinity }}
                  className="absolute left-0 right-0 h-[1px] bg-[#35C982]/30 z-10 pointer-events-none"
                />

                <div className="relative z-20 flex-1">
                  <InteractiveTerminal />
                </div>

                <div className="relative z-20 mt-3 pt-3 border-t border-[#252830] flex items-center justify-between text-[10px] font-mono text-[#949AA8]">
                  <span className="text-[#35C982]">● 30 Stations Online</span>
                  <span className="text-[#B7E34B]">Latency: 0.42ms</span>
                  <span>Port: 192.168.1.1</span>
                </div>
              </div>
            )}

            {/* Tab 2: Interactive Network Topology Mode */}
            {activeTab === "topology" && (
              <div className="relative flex-1 p-3 sm:p-4 overflow-hidden flex flex-col justify-center">
                <InteractiveTopology />
              </div>
            )}
          </motion.div>
          </div>
          
        </div>
      </div>
    </section>
  );
}
