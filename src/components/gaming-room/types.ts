export type LightingMode = "emerald" | "stealth" | "matrix" | "acid";

export type CameraPresetId =
  | "overview"
  | "screen-focus"
  | "battlestation"
  | "pc-rig"
  | "hero-low"
  | "hex-wall";

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: "overview",
    label: "Room Overview",
    position: [4.6, 3.1, 4.8],
    target: [0, 1.1, -0.3],
  },
  {
    id: "screen-focus",
    label: "Monitor Focus",
    position: [-0.18, 1.18, -0.61],
    target: [-0.18, 1.18, -1.453],
  },
  {
    id: "battlestation",
    label: "Battle Station",
    position: [-0.18, 1.44, 0.18],
    target: [-0.18, 1.18, -1.45],
  },
  {
    id: "pc-rig",
    label: "PC Tower",
    position: [2.15, 1.55, 0.45],
    target: [1.35, 1.3, -1.05],
  },
  {
    id: "hero-low",
    label: "Low Hero",
    position: [-2.6, 1.05, 2.7],
    target: [0.1, 1.15, -0.8],
  },
  {
    id: "hex-wall",
    label: "Hex & Gear Wall",
    position: [-1.4, 2.0, 2.4],
    target: [-0.8, 1.9, -2.1],
  },
];

export interface ThemePalette {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  ambientIntensity: number;
  neonIntensity: number;
  fogColor: string;
}

export const LIGHTING_PALETTES: Record<LightingMode, ThemePalette> = {
  emerald: {
    name: "Emerald Overdrive",
    primary: "#00ff66",
    secondary: "#10b981",
    accent: "#39ff14",
    ambientIntensity: 0.25,
    neonIntensity: 2.4,
    fogColor: "#040806",
  },
  stealth: {
    name: "Stealth Ops",
    primary: "#10b981",
    secondary: "#059669",
    accent: "#34d399",
    ambientIntensity: 0.14,
    neonIntensity: 1.4,
    fogColor: "#020504",
  },
  matrix: {
    name: "Matrix Pulse",
    primary: "#00ff41",
    secondary: "#008f11",
    accent: "#80ff80",
    ambientIntensity: 0.18,
    neonIntensity: 2.6,
    fogColor: "#020703",
  },
  acid: {
    name: "Acid Lime",
    primary: "#b7e34b",
    secondary: "#35c982",
    accent: "#d9ff66",
    ambientIntensity: 0.24,
    neonIntensity: 2.3,
    fogColor: "#060804",
  },
};

export type FanSpeedMode = "idle" | "gaming" | "overclock";
