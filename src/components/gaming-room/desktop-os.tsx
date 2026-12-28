"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Calculator,
  ExternalLink,
  FileText,
  FolderOpen,
  Globe,
  Mail,
  Minus,
  Power,
  Send,
  Settings,
  Terminal,
  X,
} from "lucide-react";
import content from "@/data/content.json";
import { LIGHTING_PALETTES, LightingMode } from "./types";
import type { DeskBotAction } from "./mini-pet-robot";

type AppId =
  | "projects"
  | "terminal"
  | "notes"
  | "browser"
  | "ai"
  | "calc"
  | "contact"
  | "settings";

interface DesktopOSProps {
  open: boolean;
  lightingMode: LightingMode;
  onChangeLighting: (mode: LightingMode) => void;
  onBotAction: (action: DeskBotAction, toast?: string) => void;
  onClose: () => void;
}

const BOOKMARKS = [
  {
    name: "Print Portal",
    url: "https://print.digihub.net",
    desc: "Campus print portal & Canon iR2224 job workflow.",
    image: "/images/projects/digihub-print.jpg",
  },
  {
    name: "3D Lab Twin",
    url: "https://lab.digihub.net",
    desc: "Interactive 3D computing lab with 23-node live telemetry.",
    image: "/images/projects/digihub-lab.jpg",
  },
  {
    name: "Telemetry 2.0",
    url: "https://watcher.digihub.net",
    desc: "pfSense DNS syslog & compliance telemetry platform.",
    image: "/images/projects/digihub-telemetry.jpg",
  },
  {
    name: "GitHub",
    url: "https://github.com/mujis-star",
    desc: "Source repositories, scripts, and open deployments.",
    image: "/images/projects/synapse.jpg",
  },
];

export function DesktopOS({
  open,
  lightingMode,
  onChangeLighting,
  onBotAction,
  onClose,
}: DesktopOSProps) {
  const [activeApp, setActiveApp] = useState<AppId | null>("projects");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    content.projects[0]?.id || ""
  );
  const [startOpen, setStartOpen] = useState(false);
  const [clock, setClock] = useState("");

  // Terminal state
  const [termLines, setTermLines] = useState<string[]>([
    "MUJEEB OS v2.6 — tty1 (Kannur, IN)",
    "Type 'help' for commands, 'neofetch', 'projects', or 'dance'.",
  ]);
  const [termInput, setTermInput] = useState("");
  const termEndRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Browser state
  const [bookmarkIdx, setBookmarkIdx] = useState(0);

  // Calculator state
  const [calcExpr, setCalcExpr] = useState("0");

  // AI app state
  const [aiMessages, setAiMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: "Connected inside MUJEEB OS! Ask anything about Mujeeb or run 'backflip' / 'dance' / 'handstand'.",
    },
  ]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState("AI LIVE");
  const aiScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const tick = () => {
      const d = new Date();
      setClock(
        d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Prevent wheel scroll chaining from leaking out of the Desktop OS modal into the page behind
  useEffect(() => {
    if (!open) return;
    const overlay = overlayRef.current;
    if (!overlay) return;

    const onWheel = (e: WheelEvent) => {
      let node = e.target as HTMLElement | null;
      while (node && node !== overlay) {
        const style = window.getComputedStyle(node);
        const canScrollY =
          (style.overflowY === "auto" || style.overflowY === "scroll") &&
          node.scrollHeight > node.clientHeight + 1;
        if (canScrollY) {
          const atTop = node.scrollTop <= 0;
          const atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
          if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
            return; // allow inner pane scrolling cleanly
          }
          break;
        }
        node = node.parentElement;
      }
      e.preventDefault();
    };

    overlay.addEventListener("wheel", onWheel, { passive: false });
    return () => overlay.removeEventListener("wheel", onWheel);
  }, [open]);

  useEffect(() => {
    termEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [termLines]);

  useEffect(() => {
    if (aiScrollRef.current) {
      aiScrollRef.current.scrollTo({
        top: aiScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [aiMessages]);

  if (!open) return null;

  const palette = LIGHTING_PALETTES[lightingMode];
  const selectedProject =
    content.projects.find((p) => p.id === selectedProjectId) || content.projects[0];

  const runTerminal = (raw: string) => {
    const input = raw.trim();
    if (!input) return;
    const lower = input.toLowerCase();
    const [cmd, ...rest] = lower.split(/\s+/);
    const arg = rest.join(" ");

    let out = "";
    switch (cmd) {
      case "help":
        out =
          "Commands: help, whoami, neofetch, ls, projects, skills, contact, date, ping, uptime, resume, echo <text>, clear, dance, backflip, handstand, spin, wave";
        break;
      case "whoami":
        out = `${content.personal.name} — ${content.personal.role} (${content.personal.location})`;
        break;
      case "date":
        out = new Date().toString();
        break;
      case "ls":
        out = "projects/   about.txt   skills.md   resume.pdf   contact.vcf   lab-bot.exe";
        break;
      case "projects":
        out = content.projects
          .map((p, i) => `0${i + 1}  ${p.title} [${p.category}]${p.link ? ` -> ${p.link}` : ""}`)
          .join("\n");
        break;
      case "skills":
        out = content.skills
          .map((s) => `${s.category}: ${s.items.join(", ")}`)
          .join("\n");
        break;
      case "contact":
        out = `Email: ${content.personal.email}\nPhone: ${content.personal.phone}\nGitHub: ${content.personal.github}\nLinkedIn: ${content.personal.linkedin}`;
        break;
      case "ping":
        out = "PING 192.168.1.1 (pfSense): time=0.42ms loss=0%\nPING print.digihub.net: time=14.1ms loss=0%";
        break;
      case "uptime":
        out = "up 42 days, 14:18, 30+ stations online, load avg: 0.14 0.18 0.12";
        break;
      case "neofetch":
        out =
          "   __  ___    OS: MUJEEB OS v2.6 (WebGL)\n  /  |/  /    Host: Battle Station Dual-Chamber\n / /|_/ /     CPU: 8x Infinity-Fan Liquid Rig\n/_/  /_/      Net: pfSense · Samba AD · FOG\n              AI: Live GPT/OpenAI API Connected";
        break;
      case "resume":
        out = "Opening /resume.pdf...";
        window.open("/resume.pdf", "_blank");
        break;
      case "echo":
        out = arg || "";
        break;
      case "dance":
        onBotAction("dance", "Mini-Bot — Subject Three Dance!");
        out = "▶ Triggered Subject Three dance on the desk robot!";
        break;
      case "backflip":
      case "flip":
        onBotAction("backflip", "Mini-Bot — Backflip!");
        out = "▶ Triggered aerial 360° backflip on the desk robot!";
        break;
      case "handstand":
        onBotAction("handstand", "Mini-Bot — Handstand!");
        out = "▶ Triggered inverted handstand on the desk robot!";
        break;
      case "spin":
        onBotAction("spin", "Mini-Bot — 360° Spin!");
        out = "▶ Spinning the desk robot!";
        break;
      case "wave":
        onBotAction("wave", "Mini-Bot — Wave!");
        out = "▶ Waving from the desk!";
        break;
      case "clear":
        setTermLines([]);
        setTermInput("");
        return;
      default:
        out = `Command not found: '${cmd}'. Type 'help' to see available commands.`;
    }

    setTermLines((prev) => [...prev, `mujeeb@station:~$ ${input}`, out]);
    setTermInput("");
  };

  const sendAI = async (raw: string) => {
    const text = raw.trim();
    if (!text || aiLoading) return;
    setAiInput("");
    setAiMessages((prev) => [...prev, { role: "user", content: text }]);
    setAiLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: aiMessages.slice(-6),
        }),
      });
      const data = await res.json();
      setAiMode(data.mode === "openai" || data.mode === "gemini" ? "AI LIVE" : "SMART");
      if (data.action) {
        onBotAction(data.action as DeskBotAction);
      }
      setAiMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply || "Try asking about Synapse or saying 'dance'!" },
      ]);
    } catch {
      setAiMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Offline hiccup — try again in a second." },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleCalcPress = (key: string) => {
    if (key === "C") {
      setCalcExpr("0");
      return;
    }
    if (key === "⌫") {
      setCalcExpr((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
      return;
    }
    if (key === "=") {
      try {
        // Safe strict arithmetic evaluator (digits, decimals, +, -, *, /, parens only)
        if (!/^[0-9+\-*/().\s]+$/.test(calcExpr)) return;
        const val = Function(`"use strict"; return (${calcExpr});`)();
        setCalcExpr(Number.isFinite(val) ? String(Number(val.toFixed(6))) : "Err");
      } catch {
        setCalcExpr("Err");
      }
      return;
    }
    setCalcExpr((prev) => (prev === "0" || prev === "Err" ? key : prev + key));
  };

  const desktopIcons: { id: AppId; label: string; icon: React.ReactNode }[] = [
    { id: "projects", label: "Projects", icon: <FolderOpen className="w-6 h-6" /> },
    { id: "terminal", label: "Terminal", icon: <Terminal className="w-6 h-6" /> },
    { id: "browser", label: "Browser", icon: <Globe className="w-6 h-6" /> },
    { id: "ai", label: "AI Bot", icon: <Bot className="w-6 h-6" /> },
    { id: "notes", label: "About.txt", icon: <FileText className="w-6 h-6" /> },
    { id: "calc", label: "Calculator", icon: <Calculator className="w-6 h-6" /> },
    { id: "contact", label: "Contact", icon: <Mail className="w-6 h-6" /> },
    { id: "settings", label: "Settings", icon: <Settings className="w-6 h-6" /> },
  ];

  const appMeta: Record<AppId, { title: string; icon: React.ReactNode }> = {
    projects: { title: "Projects Explorer", icon: <FolderOpen className="w-4 h-4" /> },
    terminal: { title: "mujeeb@station: ~", icon: <Terminal className="w-4 h-4" /> },
    browser: { title: "DIGIHUB Browser", icon: <Globe className="w-4 h-4" /> },
    ai: { title: "Lab-Bot AI Console", icon: <Bot className="w-4 h-4" /> },
    notes: { title: "About.txt — Notes", icon: <FileText className="w-4 h-4" /> },
    calc: { title: "Calculator", icon: <Calculator className="w-4 h-4" /> },
    contact: { title: "Contact & Links", icon: <Mail className="w-4 h-4" /> },
    settings: { title: "System & RGB Settings", icon: <Settings className="w-4 h-4" /> },
  };

  return (
    <div
      ref={overlayRef}
      data-lenis-prevent
      data-lenis-prevent-wheel
      data-lenis-prevent-touch
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-6 select-text overscroll-contain"
    >
      {/* Realistic Monitor Bezel Shell */}
      <div
        className="relative w-full max-w-6xl h-[86vh] max-h-[760px] rounded-2xl border-2 bg-[#070a0d] shadow-[0_0_80px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col"
        style={{
          borderColor: `${palette.primary}66`,
          boxShadow: `0 0 55px ${palette.primary}22, 0 28px 80px rgba(0,0,0,0.85)`,
        }}
      >
        {/* Top slim OS status bar */}
        <div className="h-7 shrink-0 px-3 flex items-center justify-between bg-[#0a0e12] border-b border-white/[0.08] text-[10px] font-mono text-[#949AA8]">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: palette.primary }}
            />
            <span className="text-[#F2F4F8] font-bold tracking-wider">MUJEEB OS v2.6</span>
            <span className="hidden sm:inline text-[#6f7685]">•</span>
            <span className="hidden sm:inline" style={{ color: palette.primary }}>
              34&quot; ULTRAWIDE ACTIVE
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline">{clock}</span>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.06] hover:bg-red-500/20 hover:text-red-300 text-[#cbd0dc] transition-colors cursor-pointer"
              title="Exit Computer (ESC)"
            >
              <Power className="w-3 h-3" />
              <span>Exit PC</span>
            </button>
          </div>
        </div>

        {/* Desktop Wallpaper Canvas Area */}
        <div
          className="relative flex-1 overflow-hidden p-4 flex gap-4"
          style={{
            background: `radial-gradient(ellipse 75% 65% at 75% 25%, ${palette.primary}18, transparent 65%), linear-gradient(160deg, #0a1012 0%, #05080b 65%, #07120e 100%)`,
          }}
          onClick={() => startOpen && setStartOpen(false)}
        >
          {/* Left Desktop Icons Column */}
          <div className="hidden sm:flex flex-col gap-2 w-[82px] shrink-0 overflow-y-auto scrollbar-none">
            {desktopIcons.map((item) => {
              const active = activeApp === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveApp(item.id)}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-mono transition-all cursor-pointer ${
                    active
                      ? "bg-white/[0.1] text-white border border-white/[0.16]"
                      : "text-[#cbd0dc] hover:bg-white/[0.06] border border-transparent"
                  }`}
                >
                  <span style={{ color: active ? palette.primary : "#cbd0dc" }}>
                    {item.icon}
                  </span>
                  <span className="text-center leading-tight">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active OS Window */}
          {activeApp ? (
            <div className="flex-1 min-w-0 h-full rounded-xl border border-white/[0.12] bg-[#0c1015]/92 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden">
              {/* Window Title Bar */}
              <div className="h-10 shrink-0 px-3.5 flex items-center justify-between border-b border-white/[0.08] bg-[#131820]/90">
                <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#F2F4F8]">
                  <span style={{ color: palette.primary }}>{appMeta[activeApp].icon}</span>
                  <span>{appMeta[activeApp].title}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveApp(null)}
                    aria-label="Minimize window"
                    className="w-6 h-6 rounded-md flex items-center justify-center text-[#949AA8] hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveApp(null)}
                    aria-label="Close window"
                    className="w-6 h-6 rounded-md flex items-center justify-center text-[#949AA8] hover:bg-red-500/25 hover:text-red-300 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Window Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 overscroll-contain">
                {activeApp === "projects" && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full">
                    <div className="flex flex-col gap-1.5">
                      <p className="text-[10px] font-mono uppercase tracking-widest text-[#7c8392] mb-1">
                        /home/mujeeb/projects
                      </p>
                      {content.projects.map((p) => {
                        const sel = p.id === selectedProject?.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedProjectId(p.id)}
                            className={`text-left px-3 py-2.5 rounded-lg text-xs font-mono transition-all cursor-pointer border ${
                              sel
                                ? "bg-white/[0.08] text-white border-[#B7E34B]/60"
                                : "bg-transparent text-[#949AA8] border-transparent hover:bg-white/[0.04] hover:text-white"
                            }`}
                          >
                            <div className="font-bold truncate">{p.title}</div>
                            <div className="text-[10px] opacity-70 truncate">{p.category}</div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedProject && (
                      <div className="md:col-span-2 flex flex-col gap-4">
                        <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-white/[0.1] bg-black">
                          <img
                            src={selectedProject.image}
                            alt={selectedProject.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <h3 className="text-xl font-bold text-white">
                              {selectedProject.title}
                            </h3>
                            {selectedProject.link && (
                              <a
                                href={selectedProject.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold text-[#101114]"
                                style={{ backgroundColor: palette.primary }}
                              >
                                <span>Open Live</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <p className="text-xs font-mono mb-3" style={{ color: palette.primary }}>
                            {selectedProject.category}
                          </p>
                          <p className="text-sm text-[#cbd0dc] leading-relaxed whitespace-pre-line mb-4">
                            {selectedProject.description}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedProject.techStack.map((t) => (
                              <span
                                key={t}
                                className="px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/[0.1] text-[10px] font-mono text-[#e2e8f0]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeApp === "terminal" && (
                  <div className="h-full flex flex-col font-mono text-xs text-[#35C982]">
                    <div className="flex-1 space-y-2 overflow-y-auto pr-2">
                      {termLines.map((line, i) => (
                        <div key={i} className="whitespace-pre-wrap leading-relaxed">
                          {line}
                        </div>
                      ))}
                      <div ref={termEndRef} />
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        runTerminal(termInput);
                      }}
                      className="flex items-center gap-2 pt-3 mt-3 border-t border-white/[0.1]"
                    >
                      <span style={{ color: palette.primary }}>mujeeb@station:~$</span>
                      <input
                        autoFocus
                        type="text"
                        value={termInput}
                        onChange={(e) => setTermInput(e.target.value)}
                        placeholder="type 'help', 'neofetch', 'dance', 'backflip'..."
                        className="flex-1 bg-transparent text-[#F2F4F8] outline-none placeholder:text-[#6f7685]"
                      />
                    </form>
                  </div>
                )}

                {activeApp === "browser" && (
                  <div className="flex flex-col gap-3 h-full">
                    <div className="flex flex-wrap items-center gap-2">
                      {BOOKMARKS.map((bm, i) => (
                        <button
                          key={bm.url}
                          type="button"
                          onClick={() => setBookmarkIdx(i)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
                            bookmarkIdx === i
                              ? "bg-white/[0.1] text-white border-[#B7E34B]/60"
                              : "bg-white/[0.03] text-[#949AA8] border-white/[0.08] hover:text-white"
                          }`}
                        >
                          {bm.name}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-black/50 border border-white/[0.1] text-xs font-mono">
                      <Globe className="w-3.5 h-3.5 text-[#35C982]" />
                      <span className="flex-1 truncate text-[#cbd0dc]">
                        {BOOKMARKS[bookmarkIdx].url}
                      </span>
                      <a
                        href={BOOKMARKS[bookmarkIdx].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[#101114] font-bold text-[11px]"
                        style={{ backgroundColor: palette.primary }}
                      >
                        Launch <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="flex-1 relative rounded-xl overflow-hidden border border-white/[0.1] bg-black min-h-[220px]">
                      <img
                        src={BOOKMARKS[bookmarkIdx].image}
                        alt={BOOKMARKS[bookmarkIdx].name}
                        className="w-full h-full object-cover opacity-85"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black via-black/80 to-transparent">
                        <h4 className="text-base font-bold text-white">
                          {BOOKMARKS[bookmarkIdx].name}
                        </h4>
                        <p className="text-xs text-[#cbd0dc]">
                          {BOOKMARKS[bookmarkIdx].desc}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activeApp === "ai" && (
                  <div className="flex flex-col h-full gap-3">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#949AA8]">Live API Assistant — Controls Desk Bot Too</span>
                      <span className="px-2 py-0.5 rounded bg-[#35C982]/15 text-[#35C982] border border-[#35C982]/35">
                        {aiMode}
                      </span>
                    </div>
                    <div
                      ref={aiScrollRef}
                      className="flex-1 overflow-y-auto space-y-2 pr-1"
                    >
                      {aiMessages.map((m, i) => (
                        <div
                          key={i}
                          className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[82%] px-3.5 py-2 rounded-xl text-xs leading-relaxed ${
                              m.role === "user"
                                ? "bg-[#B7E34B]/20 border border-[#B7E34B]/40 text-white"
                                : "bg-white/[0.06] border border-white/[0.08] text-[#e2e8f0]"
                            }`}
                          >
                            {m.content}
                          </div>
                        </div>
                      ))}
                      {aiLoading && (
                        <p className="text-xs font-mono text-[#35C982] animate-pulse">thinking…</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {["Backflip", "Handstand", "Dance", "Spin", "Tell me about Synapse"].map(
                        (p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => sendAI(p)}
                            className="px-2.5 py-1 rounded-full text-[10px] font-mono border border-white/[0.12] bg-white/[0.04] text-[#cbd0dc] hover:border-[#B7E34B] hover:text-[#B7E34B] cursor-pointer"
                          >
                            {p}
                          </button>
                        )
                      )}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendAI(aiInput);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/50 border border-white/[0.12]"
                    >
                      <input
                        type="text"
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        placeholder="Ask AI anything..."
                        className="flex-1 bg-transparent text-xs text-white outline-none placeholder:text-[#6f7685]"
                      />
                      <button
                        type="submit"
                        disabled={aiLoading}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#101114] cursor-pointer disabled:opacity-50"
                        style={{ backgroundColor: palette.primary }}
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                )}

                {activeApp === "notes" && (
                  <div className="max-w-2xl space-y-4 font-sans text-sm text-[#cbd0dc] leading-relaxed">
                    <div>
                      <h3 className="text-xl font-bold text-white mb-1">
                        {content.personal.name}
                      </h3>
                      <p className="text-xs font-mono" style={{ color: palette.primary }}>
                        {content.personal.role} • {content.personal.location}
                      </p>
                    </div>
                    {content.about.paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    <div className="pt-4 border-t border-white/[0.1] grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {content.skills.map((s) => (
                        <div
                          key={s.category}
                          className="p-3 rounded-lg bg-white/[0.04] border border-white/[0.08]"
                        >
                          <h4 className="text-xs font-mono font-bold text-white mb-1">
                            {s.category}
                          </h4>
                          <p className="text-[11px] text-[#949AA8]">{s.items.join(" · ")}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeApp === "calc" && (
                  <div className="max-w-[260px] mx-auto flex flex-col gap-2.5 pt-2">
                    <div className="p-4 rounded-xl bg-black/60 border border-white/[0.1] text-right font-mono text-2xl text-white truncate">
                      {calcExpr}
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        "C", "(", ")", "⌫",
                        "7", "8", "9", "/",
                        "4", "5", "6", "*",
                        "1", "2", "3", "-",
                        "0", ".", "=", "+",
                      ].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleCalcPress(k)}
                          className={`h-11 rounded-lg font-mono text-sm font-bold transition-colors cursor-pointer ${
                            k === "="
                              ? "text-[#101114]"
                              : ["C", "⌫", "/", "*", "-", "+"].includes(k)
                                ? "bg-white/[0.1] text-[#B7E34B] hover:bg-white/[0.18]"
                                : "bg-white/[0.05] text-white hover:bg-white/[0.12]"
                          }`}
                          style={k === "=" ? { backgroundColor: palette.primary } : undefined}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeApp === "contact" && (
                  <div className="max-w-lg space-y-4 font-mono text-xs">
                    <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-2">
                      <p className="text-[#949AA8]">EMAIL</p>
                      <a
                        href={`mailto:${content.personal.email}`}
                        className="text-base font-bold hover:underline block"
                        style={{ color: palette.primary }}
                      >
                        {content.personal.email}
                      </a>
                    </div>
                    <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-2">
                      <p className="text-[#949AA8]">PHONE</p>
                      <p className="text-base text-white">{content.personal.phone}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={content.personal.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-lg bg-white/[0.06] border border-white/[0.1] text-white hover:bg-white/[0.12]"
                      >
                        GitHub ↗
                      </a>
                      <a
                        href={content.personal.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-lg bg-white/[0.06] border border-white/[0.1] text-white hover:bg-white/[0.12]"
                      >
                        LinkedIn ↗
                      </a>
                      <a
                        href="/resume.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-lg font-bold text-[#101114]"
                        style={{ backgroundColor: palette.primary }}
                      >
                        Resume PDF ↗
                      </a>
                    </div>
                  </div>
                )}

                {activeApp === "settings" && (
                  <div className="max-w-lg space-y-5">
                    <div>
                      <h4 className="text-sm font-bold text-white mb-1">
                        System & Room RGB Theme
                      </h4>
                      <p className="text-xs text-[#949AA8] mb-3">
                        Updates both MUJEEB OS and the live 3D Battle Station RGB lighting simultaneously.
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(Object.keys(LIGHTING_PALETTES) as LightingMode[]).map((mode) => {
                          const p = LIGHTING_PALETTES[mode];
                          const active = mode === lightingMode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => onChangeLighting(mode)}
                              className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                active
                                  ? "bg-white/[0.1] border-white/40 text-white"
                                  : "bg-white/[0.03] border-white/[0.08] text-[#949AA8] hover:text-white"
                              }`}
                            >
                              <span
                                className="w-4 h-4 rounded-full shrink-0"
                                style={{ backgroundColor: p.primary }}
                              />
                              <span className="text-xs font-mono font-semibold">{p.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="pt-4 border-t border-white/[0.08]">
                      <h4 className="text-xs font-mono uppercase tracking-wider text-[#949AA8] mb-2">
                        Quick Desk Robot Commands
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {(["dance", "backflip", "handstand", "spin", "wave"] as DeskBotAction[]).map(
                          (act) => (
                            <button
                              key={act}
                              type="button"
                              onClick={() => onBotAction(act, `Mini-Bot — ${act.toUpperCase()}!`)}
                              className="px-3 py-1.5 rounded-lg text-xs font-mono uppercase border border-white/[0.12] bg-white/[0.05] text-[#cbd0dc] hover:border-[#B7E34B] hover:text-[#B7E34B] cursor-pointer"
                            >
                              {act}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center pointer-events-none select-none">
              <div
                className="w-20 h-20 rounded-2xl border flex items-center justify-center mb-4 text-3xl font-black"
                style={{
                  borderColor: `${palette.primary}55`,
                  color: palette.primary,
                  backgroundColor: "rgba(0,0,0,0.45)",
                }}
              >
                M.
              </div>
              <p className="text-xs font-mono uppercase tracking-[0.22em] text-[#cbd0dc]">
                Click an icon or Start Menu to open an app
              </p>
            </div>
          )}

          {/* Start Menu Popup */}
          {startOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-2 left-3 w-64 rounded-2xl bg-[#0e1319]/95 backdrop-blur-2xl border border-white/[0.14] shadow-2xl p-3 z-20"
            >
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#7c8392] px-2 mb-2">
                MUJEEB OS Apps
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {desktopIcons.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveApp(item.id);
                      setStartOpen(false);
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-mono text-[#cbd0dc] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                  >
                    <span className="scale-75" style={{ color: palette.primary }}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Taskbar */}
        <div className="h-11 shrink-0 px-3 flex items-center justify-between gap-2 bg-[#0a0e12]/95 border-t border-white/[0.1]">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setStartOpen((v) => !v)}
              className="px-3 py-1.5 rounded-lg text-xs font-mono font-bold text-[#101114] cursor-pointer shrink-0"
              style={{ backgroundColor: palette.primary }}
            >
              ⊞ Start
            </button>
            {desktopIcons.slice(0, 6).map((item) => {
              const active = activeApp === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveApp(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono transition-colors cursor-pointer shrink-0 ${
                    active
                      ? "bg-white/[0.12] text-white"
                      : "text-[#949AA8] hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className="scale-75" style={active ? { color: palette.primary } : undefined}>
                    {item.icon}
                  </span>
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-[#949AA8] shrink-0">
            <span className="hidden sm:inline">{clock}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
