import * as THREE from "three";

/**
 * Draws an animated, high-contrast black & green cyber-gaming display
 * onto an offscreen HTMLCanvasElement and updates a THREE.CanvasTexture.
 */
export function createMonitorTexture(
  kind: "main" | "left" | "right",
  width = 512,
  height = 256
): {
  texture: THREE.CanvasTexture;
  update: (time: number, primaryHex: string, powerOn: boolean) => void;
  dispose: () => void;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const update = (time: number, primaryHex: string, powerOn: boolean) => {
    ctx.fillStyle = "#040705";
    ctx.fillRect(0, 0, width, height);

    if (!powerOn) {
      // Subtle standby dot
      ctx.fillStyle = "#0a1f12";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = primaryHex;
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(time * 2);
      ctx.beginPath();
      ctx.arc(width - 20, height - 16, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      texture.needsUpdate = true;
      return;
    }

    // Subtle scanline grid
    ctx.strokeStyle = primaryHex;
    ctx.globalAlpha = 0.08;
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    if (kind === "main") {
      // Center Ultrawide: Cyber Tactical HUD + Waveform + FPS/Telemetry
      const cx = width * 0.5;
      const cy = height * 0.5;

      // Outer frame
      ctx.strokeStyle = primaryHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, width - 20, height - 20);

      // Radar circle
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(cx, cy, 72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating radar sweep
      const angle = time * 1.6;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * 72, cy + Math.sin(angle) * 72);
      ctx.stroke();

      // Target blips
      for (let i = 0; i < 4; i++) {
        const ba = i * 1.7 + 0.5;
        const br = 28 + (i * 13) % 40;
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 3 + i));
        ctx.globalAlpha = pulse;
        ctx.fillStyle = primaryHex;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Left telemetry bars
      ctx.font = "bold 12px monospace";
      ctx.fillStyle = primaryHex;
      ctx.fillText("SYS // OVERDRIVE", 22, 32);
      ctx.fillText("FPS: 240  PING: 4ms", 22, 50);

      for (let i = 0; i < 6; i++) {
        const barW = 40 + Math.sin(time * 2.5 + i * 0.9) * 30 + 30;
        ctx.fillStyle = "#0b1a10";
        ctx.fillRect(22, 72 + i * 24, 110, 12);
        ctx.fillStyle = primaryHex;
        ctx.fillRect(22, 72 + i * 24, barW, 12);
      }

      // Right waveform
      ctx.beginPath();
      ctx.strokeStyle = primaryHex;
      ctx.lineWidth = 2;
      for (let x = width - 145; x < width - 22; x += 4) {
        const y =
          cy +
          Math.sin(x * 0.08 + time * 5) * 24 * Math.cos(time * 1.5 + x * 0.02);
        if (x === width - 145) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = primaryHex;
      ctx.font = "bold 11px monospace";
      ctx.fillText("GPU 98% // 54°C", width - 140, 32);
      ctx.fillText("RTX CORE ACTIVE", width - 140, height - 24);
    } else if (kind === "left") {
      // Left Monitor: Terminal / Matrix Logs & Network Graph
      ctx.strokeStyle = primaryHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, width - 16, height - 16);

      ctx.fillStyle = primaryHex;
      ctx.font = "bold 13px monospace";
      ctx.fillText(">_ KERNEL TELEMETRY", 20, 32);

      const lines = [
        "[OK] GPU_CLOCK: 2850 MHz",
        "[OK] VRAM_TEMP: 51.2 C",
        "[OK] PUMP_RPM : 3100 RPM",
        "[OK] NET_LINK : 10Gbps UP",
        "[OK] SHADER_04: COMPILED",
        "[OK] AUDIO_DSP: 48kHz LOCK",
        "[OK] NVME_RAID: 7400 MB/s",
      ];
      ctx.font = "12px monospace";
      const offset = Math.floor(time * 2) % lines.length;
      for (let i = 0; i < lines.length; i++) {
        const idx = (i + offset) % lines.length;
        ctx.globalAlpha = i === lines.length - 1 ? 1 : 0.72;
        ctx.fillText(lines[idx], 20, 62 + i * 24);
      }
      ctx.globalAlpha = 1;
    } else {
      // Right Monitor: Audio Spectrum Analyzer
      ctx.strokeStyle = primaryHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, width - 16, height - 16);

      ctx.fillStyle = primaryHex;
      ctx.font = "bold 13px monospace";
      ctx.fillText("AUDIO SPECTRUM // 48kHz", 20, 32);

      const bars = 20;
      const barWidth = (width - 56) / bars;
      for (let i = 0; i < bars; i++) {
        const h =
          20 +
          Math.abs(Math.sin(time * 4.2 + i * 0.55) * Math.cos(time * 1.7 + i)) *
            145;
        ctx.fillStyle = primaryHex;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(28 + i * barWidth, height - 24 - h, barWidth - 4, h);
      }
      ctx.globalAlpha = 1;
    }

    texture.needsUpdate = true;
  };

  // Initial draw
  update(0, "#00ff66", true);

  return {
    texture,
    update,
    dispose: () => texture.dispose(),
  };
}
