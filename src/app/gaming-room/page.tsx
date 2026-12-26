"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import {
  Camera,
  Eye,
  EyeOff,
  Fan,
  Lightbulb,
  Monitor,
  Orbit,
  Sparkles,
} from "lucide-react";
import {
  CAMERA_PRESETS,
  CameraPresetId,
  FanSpeedMode,
  LIGHTING_PALETTES,
  LightingMode,
} from "@/components/gaming-room/types";

const GamingRoomScene = dynamic(
  () =>
    import("@/components/gaming-room/gaming-room-scene").then(
      (mod) => mod.GamingRoomScene
    ),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#040806] text-[#00ff66] font-mono">
        <div className="w-10 h-10 border-2 border-[#00ff66]/30 border-t-[#00ff66] rounded-full animate-spin mb-4" />
        <p className="text-xs tracking-[0.25em] uppercase">
          Initializing WebGL Battle Station...
        </p>
      </div>
    ),
  }
);

const FAN_MODES: FanSpeedMode[] = ["idle", "gaming", "overclock"];

export default function GamingRoomPage() {
  const [lightingMode, setLightingMode] = useState<LightingMode>("emerald");
  const [presetId, setPresetId] = useState<CameraPresetId>("overview");
  const [monitorsOn, setMonitorsOn] = useState(true);
  const [fanSpeed, setFanSpeed] = useState<FanSpeedMode>("gaming");
  const [roomLightsOn, setRoomLightsOn] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const triggerToast = useCallback((msg: string) => {
    setStatusToast(msg);
    setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const cycleFanSpeed = useCallback(() => {
    setFanSpeed((prev) => {
      const next = FAN_MODES[(FAN_MODES.indexOf(prev) + 1) % FAN_MODES.length];
      triggerToast(`PC Cooling: ${next.toUpperCase()}`);
      return next;
    });
  }, [triggerToast]);

  const toggleMonitors = useCallback(() => {
    setMonitorsOn((prev) => {
      const next = !prev;
      triggerToast(next ? "Triple Monitors: ONLINE" : "Triple Monitors: STANDBY");
      return next;
    });
  }, [triggerToast]);

  const palette = LIGHTING_PALETTES[lightingMode];

  return (
    <div className="relative w-full h-[calc(100vh-5rem)] min-h-[600px] bg-[#040806] overflow-hidden select-none">
      {/* 3D WebGL Viewport */}
      <GamingRoomScene
        lightingMode={lightingMode}
        presetId={presetId}
        monitorsOn={monitorsOn}
        fanSpeed={fanSpeed}
        roomLightsOn={roomLightsOn}
        autoOrbit={autoOrbit}
        onToggleMonitors={toggleMonitors}
        onCycleFanSpeed={cycleFanSpeed}
        onInteract={triggerToast}
      />

      {/* Top-Left Title & Live Telemetry Badge */}
      {hudVisible && (
        <div className="pointer-events-none absolute top-4 left-4 sm:top-6 sm:left-6 z-10 flex flex-col gap-2">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-[#00ff66]/30 shadow-[0_0_25px_rgba(0,255,102,0.12)]">
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: palette.primary }}
            />
            <div>
              <h1 className="text-xs sm:text-sm font-mono font-bold tracking-wider uppercase text-white">
                CYBER BATTLE STATION // WEBGL
              </h1>
              <p className="text-[11px] font-mono text-[#00ff66]/80">
                Drag to orbit • Scroll to zoom • Click Mini-Bot, PC, Chair, Monitors, or Hex Wall
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top-Right HUD Toggle */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setHudVisible((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-[#00ff66]/30 text-xs font-mono text-[#00ff66] hover:bg-[#00ff66]/15 transition-colors cursor-pointer"
        >
          {hudVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{hudVisible ? "Hide HUD" : "Show HUD"}</span>
        </button>
      </div>

      {/* Center Interaction Toast */}
      {statusToast && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-black/85 border border-[#00ff66]/50 text-[#00ff66] text-xs font-mono tracking-wider uppercase shadow-[0_0_20px_rgba(0,255,102,0.25)]">
          {statusToast}
        </div>
      )}

      {/* Bottom Interactive Control Dock */}
      {hudVisible && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[95%] max-w-4xl flex flex-col gap-2.5">
          {/* Camera Presets */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-2xl bg-black/75 backdrop-blur-md border border-[#00ff66]/25">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 mr-1">
              <Camera className="w-3.5 h-3.5 text-[#00ff66]" />
              CAM:
            </span>
            {CAMERA_PRESETS.map((preset) => {
              const active = presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPresetId(preset.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                    active
                      ? "bg-[#00ff66] text-black font-bold shadow-[0_0_12px_rgba(0,255,102,0.45)]"
                      : "bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-800"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Lighting Modes & Hardware Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-black/75 backdrop-blur-md border border-[#00ff66]/25">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-[#00ff66]" />
                THEME:
              </span>
              {(Object.keys(LIGHTING_PALETTES) as LightingMode[]).map((mode) => {
                const active = lightingMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setLightingMode(mode);
                      triggerToast(`Theme: ${LIGHTING_PALETTES[mode].name}`);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                      active
                        ? "bg-[#00ff66]/20 text-[#00ff66] border border-[#00ff66]/60 font-semibold"
                        : "bg-zinc-900/90 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
                    }`}
                  >
                    {LIGHTING_PALETTES[mode].name}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMonitors}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
                  monitorsOn
                    ? "bg-[#00ff66]/15 border-[#00ff66]/50 text-[#00ff66]"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400"
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Screens</span>
              </button>

              <button
                type="button"
                onClick={cycleFanSpeed}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono bg-[#00ff66]/15 border border-[#00ff66]/50 text-[#00ff66] hover:bg-[#00ff66]/25 transition-all cursor-pointer"
              >
                <Fan className="w-3.5 h-3.5" />
                <span className="uppercase">{fanSpeed}</span>
              </button>

              <button
                type="button"
                onClick={() => setRoomLightsOn((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
                  roomLightsOn
                    ? "bg-[#00ff66]/15 border-[#00ff66]/50 text-[#00ff66]"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400"
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{roomLightsOn ? "Ambient" : "Neon Only"}</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoOrbit((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
                  autoOrbit
                    ? "bg-[#00ff66]/15 border-[#00ff66]/50 text-[#00ff66]"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400"
                }`}
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>Orbit</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
