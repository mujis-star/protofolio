import * as THREE from "three";

export interface MonitorSlide {
  id: string;
  shortLabel: string;
  title: string;
  category: string;
  summary: string;
  status: "LIVE" | "BUILD" | "OPEN";
  tech: string[];
  url?: string;
  image?: string;
}

export const MONITOR_SLIDES: MonitorSlide[] = [
  {
    id: "synapse",
    shortLabel: "Synapse",
    title: "Synapse v4.11.9.6",
    category: "CLASSROOM & BYOD",
    summary: "Black-themed, Veyon-like monitoring & NetWatch suite (40 nodes).",
    status: "BUILD",
    tech: ["Qt", "C++", "NetWatch", "21 Plugins"],
    image: "/images/projects/synapse.jpg",
  },
  {
    id: "print",
    shortLabel: "Print Portal",
    title: "DiGiHub Print Portal",
    category: "WEB DEPLOYMENT",
    summary: "Campus print portal & Canon iR2224 job workflow.",
    status: "LIVE",
    tech: ["Next.js", "Vercel", "Print Queue"],
    url: "https://print.digihub.net",
    image: "/images/projects/digihub-print.jpg",
  },
  {
    id: "lab",
    shortLabel: "3D Lab",
    title: "DIGIHUB Computing Lab",
    category: "3D DIGITAL TWIN",
    summary: "Interactive 3D lab twin with 23-node live telemetry.",
    status: "LIVE",
    tech: ["Three.js", "R3F", "Telemetry"],
    url: "https://lab.digihub.net",
    image: "/images/projects/digihub-lab.jpg",
  },
  {
    id: "telemetry",
    shortLabel: "Telemetry",
    title: "DIGIHUB Telemetry 2.0",
    category: "NETWORKING & SYSLOG",
    summary: "pfSense DNS syslog monitoring & compliance dashboards.",
    status: "LIVE",
    tech: ["pfSense", "Syslog", "MariaDB"],
    url: "https://watcher.digihub.net",
    image: "/images/projects/digihub-telemetry.jpg",
  },
  {
    id: "contact",
    shortLabel: "Contact",
    title: "Mujeeb Rahman",
    category: "SYSTEMS · WEB · AI",
    summary: "Kannur, Kerala — Open for Systems, Network & Full-Stack work.",
    status: "OPEN",
    tech: ["mujisworld09@gmail.com", "github.com/mujis-star"],
    url: "https://github.com/mujis-star",
  },
];

// Shared image cache so textures never re-fetch images
const imageCache = new Map<string, HTMLImageElement>();
function getSlideImage(src?: string): HTMLImageElement | null {
  if (!src || typeof window === "undefined") return null;
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    imageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const ir = img.naturalWidth / img.naturalHeight;
  const dr = dw / dh;
  let sx = 0,
    sy = 0,
    sw = img.naturalWidth,
    sh = img.naturalHeight;
  if (ir > dr) {
    sw = img.naturalHeight * dr;
    sx = (img.naturalWidth - sw) * 0.5;
  } else {
    sh = img.naturalWidth / dr;
    sy = (img.naturalHeight - sh) * 0.5;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Draws real portfolio content (project screenshots, directory, skills & contact)
 * directly onto the 3D Battle Station monitors via THREE.CanvasTexture.
 */
export function createMonitorTexture(
  kind: "main" | "left" | "right",
  width = 512,
  height = 256
): {
  texture: THREE.CanvasTexture;
  update: (
    time: number,
    primaryHex: string,
    powerOn: boolean,
    slideIndex?: number,
    slideProgress?: number
  ) => void;
  dispose: () => void;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  // Gentle redraw throttle (~4 fps) — keeps progress/equalizer smooth with 3x fewer GPU uploads
  let lastDraw = -1;
  let lastSlide = -1;
  let lastPower = true;
  let lastHex = "";

  const update = (
    time: number,
    primaryHex: string,
    powerOn: boolean,
    slideIndex = 0,
    slideProgress = 0
  ) => {
    const force =
      slideIndex !== lastSlide || powerOn !== lastPower || primaryHex !== lastHex;
    if (!force && time - lastDraw < 0.28) return;
    lastDraw = time;
    lastSlide = slideIndex;
    lastPower = powerOn;
    lastHex = primaryHex;

    const slide = MONITOR_SLIDES[slideIndex % MONITOR_SLIDES.length];

    ctx.fillStyle = "#060908";
    ctx.fillRect(0, 0, width, height);

    if (!powerOn) {
      ctx.fillStyle = "#060c09";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = primaryHex;
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(time * 2);
      ctx.beginPath();
      ctx.arc(width - 24, height - 18, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      texture.needsUpdate = true;
      return;
    }

    if (kind === "main") {
      // === CENTER ULTRAWIDE: LIVE PORTFOLIO SHOWCASE ===
      const img = getSlideImage(slide.image);

      if (img) {
        ctx.save();
        drawImageCover(ctx, img, 0, 0, width, height);
        ctx.restore();

        // Dark editorial gradient scrim for sharp text readability
        const scrim = ctx.createLinearGradient(0, 0, width, 0);
        scrim.addColorStop(0, "rgba(4, 8, 7, 0.94)");
        scrim.addColorStop(0.56, "rgba(4, 8, 7, 0.72)");
        scrim.addColorStop(1, "rgba(4, 8, 7, 0.24)");
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, width, height);

        const bScrim = ctx.createLinearGradient(0, height * 0.55, 0, height);
        bScrim.addColorStop(0, "rgba(4, 8, 7, 0)");
        bScrim.addColorStop(1, "rgba(4, 8, 7, 0.88)");
        ctx.fillStyle = bScrim;
        ctx.fillRect(0, height * 0.55, width, height * 0.45);
      } else {
        // Stylized Contact / Brand screen
        const bg = ctx.createRadialGradient(
          width * 0.78,
          height * 0.35,
          20,
          width * 0.5,
          height * 0.5,
          width * 0.7
        );
        bg.addColorStop(0, "rgba(53, 201, 130, 0.22)");
        bg.addColorStop(1, "#060908");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Minimal grid pattern
        ctx.strokeStyle = primaryHex;
        ctx.globalAlpha = 0.08;
        ctx.lineWidth = 1;
        for (let x = 0; x < width; x += 36) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = 0; y < height; y += 36) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Subtle monogram card on right
        drawRoundedRect(ctx, width - 250, 74, 206, 206, 18);
        ctx.fillStyle = "rgba(10, 20, 15, 0.85)";
        ctx.fill();
        ctx.strokeStyle = primaryHex;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.font = "900 72px system-ui, sans-serif";
        ctx.fillStyle = primaryHex;
        ctx.textAlign = "center";
        ctx.fillText("M.", width - 147, 198);
        ctx.font = "600 16px monospace";
        ctx.fillStyle = "#e2e8f0";
        ctx.fillText("MUJIS-STAR", width - 147, 238);
        ctx.textAlign = "left";
      }

      // Outer subtle border frame
      ctx.strokeStyle = primaryHex;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, width - 20, height - 20);
      ctx.globalAlpha = 1;

      // Top bar: slide index & status badge
      ctx.font = "bold 18px monospace";
      ctx.fillStyle = primaryHex;
      ctx.fillText(
        `0${(slideIndex % MONITOR_SLIDES.length) + 1} / 0${MONITOR_SLIDES.length}  ·  ${slide.category}`,
        38,
        52
      );

      // Status pill top-right
      const statusText = slide.status === "LIVE" ? "● LIVE" : slide.status === "OPEN" ? "● OPEN" : "● BUILD";
      ctx.font = "bold 16px monospace";
      const sw = ctx.measureText(statusText).width + 28;
      drawRoundedRect(ctx, width - sw - 34, 28, sw, 32, 16);
      ctx.fillStyle = "rgba(4, 12, 9, 0.85)";
      ctx.fill();
      ctx.strokeStyle = slide.status === "LIVE" || slide.status === "OPEN" ? "#b7e34b" : primaryHex;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = slide.status === "LIVE" || slide.status === "OPEN" ? "#b7e34b" : primaryHex;
      ctx.fillText(statusText, width - sw - 20, 50);

      // Main Title
      ctx.font = "800 54px system-ui, sans-serif";
      ctx.fillStyle = "#f2f4f8";
      ctx.fillText(slide.title, 38, height * 0.44);

      // Summary line (wrapped cleanly)
      ctx.font = "500 24px system-ui, sans-serif";
      ctx.fillStyle = "rgba(226, 232, 240, 0.9)";
      ctx.fillText(slide.summary, 38, height * 0.56);

      // Tech stack pills
      let px = 38;
      const py = height * 0.67;
      ctx.font = "600 17px monospace";
      slide.tech.forEach((tag) => {
        const tw = ctx.measureText(tag).width + 26;
        drawRoundedRect(ctx, px, py, tw, 36, 8);
        ctx.fillStyle = "rgba(10, 18, 14, 0.88)";
        ctx.fill();
        ctx.strokeStyle = "rgba(183, 227, 75, 0.42)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#d9f99d";
        ctx.fillText(tag, px + 13, py + 24);
        px += tw + 12;
      });

      // Bottom bar: URL/Hint + auto-advance progress bar
      ctx.font = "600 16px monospace";
      ctx.fillStyle = "rgba(167, 243, 208, 0.82)";
      ctx.fillText(
        slide.url ? slide.url.replace(/^https?:\/\//, "") : "CLICK MONITOR TO CYCLE →",
        38,
        height - 34
      );
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(148, 154, 168, 0.9)";
      ctx.fillText("PORTFOLIO // IN-ROOM OS", width - 38, height - 34);
      ctx.textAlign = "left";

      // Slim progress bar along very bottom
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(10, height - 16, width - 20, 5);
      ctx.fillStyle = primaryHex;
      ctx.fillRect(10, height - 16, (width - 20) * Math.min(1, Math.max(0, slideProgress)), 5);
    } else if (kind === "left") {
      // === LEFT MONITOR: PORTFOLIO DIRECTORY & LAB STATUS ===
      ctx.strokeStyle = primaryHex;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(8, 8, width - 16, height - 16);
      ctx.globalAlpha = 1;

      ctx.fillStyle = primaryHex;
      ctx.font = "bold 18px monospace";
      ctx.fillText(">_ PORTFOLIO INDEX", 24, 38);

      ctx.strokeStyle = "rgba(53,201,130,0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(24, 50);
      ctx.lineTo(width - 24, 50);
      ctx.stroke();

      MONITOR_SLIDES.forEach((s, idx) => {
        const y = 66 + idx * 36;
        const active = idx === slideIndex % MONITOR_SLIDES.length;
        if (active) {
          drawRoundedRect(ctx, 20, y - 4, width - 40, 30, 6);
          ctx.fillStyle = "rgba(183, 227, 75, 0.18)";
          ctx.fill();
          ctx.strokeStyle = "#b7e34b";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.font = active ? "bold 17px monospace" : "500 16px monospace";
        ctx.fillStyle = active ? "#d9ff66" : "rgba(203, 213, 225, 0.78)";
        ctx.fillText(`0${idx + 1}  ${s.shortLabel.toUpperCase()}`, 32, y + 17);

        ctx.font = "600 13px monospace";
        ctx.textAlign = "right";
        ctx.fillStyle = active ? "#b7e34b" : "rgba(53,201,130,0.65)";
        ctx.fillText(active ? "ACTIVE" : s.status, width - 32, y + 17);
        ctx.textAlign = "left";
      });

      // Bottom mini lab status strip
      ctx.strokeStyle = "rgba(53,201,130,0.25)";
      ctx.beginPath();
      ctx.moveTo(24, height - 76);
      ctx.lineTo(width - 24, height - 76);
      ctx.stroke();

      ctx.font = "600 13px monospace";
      ctx.fillStyle = "#35c982";
      ctx.fillText("[OK] pfSense 192.168.1.1  •  0.42ms", 24, height - 50);
      ctx.fillStyle = "rgba(203,213,225,0.75)";
      ctx.fillText("[OK] Samba AD  •  FOG  •  30+ Nodes", 24, height - 28);
    } else {
      // === RIGHT MONITOR: SKILLS MATRIX, CLOCK & CONTACT ===
      ctx.strokeStyle = primaryHex;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(8, 8, width - 16, height - 16);
      ctx.globalAlpha = 1;

      const d = new Date();
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");

      ctx.fillStyle = primaryHex;
      ctx.font = "bold 18px monospace";
      ctx.fillText("SYSTEMS // PROFILE", 24, 38);
      ctx.textAlign = "right";
      ctx.fillStyle = "#b7e34b";
      ctx.fillText(`${hh}:${mm}`, width - 24, 38);
      ctx.textAlign = "left";

      const skillBars = [
        { label: "SYSTEMS & NET", sub: "pfSense · Proxmox · AD", pct: 0.94 },
        { label: "FULL-STACK WEB", sub: "Next.js · Firebase · TS", pct: 0.88 },
        { label: "AI WORKFLOWS", sub: "LLMs · Agents · Tools", pct: 0.84 },
      ];
      skillBars.forEach((b, i) => {
        const y = 72 + i * 54;
        ctx.font = "bold 14px monospace";
        ctx.fillStyle = "#f2f4f8";
        ctx.fillText(b.label, 24, y);
        ctx.textAlign = "right";
        ctx.font = "500 12px monospace";
        ctx.fillStyle = "rgba(167,243,208,0.78)";
        ctx.fillText(b.sub, width - 24, y);
        ctx.textAlign = "left";

        ctx.fillStyle = "#101b15";
        drawRoundedRect(ctx, 24, y + 10, width - 48, 12, 4);
        ctx.fill();
        ctx.fillStyle = i === 0 ? primaryHex : i === 1 ? "#35c982" : "#b7e34b";
        drawRoundedRect(ctx, 24, y + 10, (width - 48) * b.pct, 12, 4);
        ctx.fill();
      });

      // Contact footer
      ctx.strokeStyle = "rgba(53,201,130,0.25)";
      ctx.beginPath();
      ctx.moveTo(24, height - 92);
      ctx.lineTo(width - 24, height - 92);
      ctx.stroke();

      ctx.font = "600 14px monospace";
      ctx.fillStyle = "#d9ff66";
      ctx.fillText("mujisworld09@gmail.com", 24, height - 66);
      ctx.fillStyle = "rgba(203,213,225,0.8)";
      ctx.font = "500 13px monospace";
      ctx.fillText("github.com/mujis-star  ·  Kannur, IN", 24, height - 44);

      // Subtle animated pulse equalizer at very bottom
      const bars = 26;
      const bw = (width - 48) / bars;
      for (let i = 0; i < bars; i++) {
        const h = 4 + Math.abs(Math.sin(time * 3.8 + i * 0.5)) * 12;
        ctx.fillStyle = primaryHex;
        ctx.globalAlpha = 0.6;
        ctx.fillRect(24 + i * bw, height - 16 - h, bw - 4, h);
      }
      ctx.globalAlpha = 1;
    }

    texture.needsUpdate = true;
  };

  update(0, "#00ff66", true, 0, 0);

  return {
    texture,
    update,
    dispose: () => texture.dispose(),
  };
}
