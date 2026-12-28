"use client";

import { useEffect, useRef, useState } from "react";

interface FogParticle {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  hueShift: number;
}

interface FluidRipple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface HoveredRect {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  meta?: string;
  status?: string;
}

function deriveTargetDetails(el: HTMLElement): {
  label?: string;
  meta?: string;
  status?: string;
} {
  const customLabel = el.getAttribute("data-cursor-label")?.trim();
  const customMeta = el.getAttribute("data-cursor-meta")?.trim();
  const customStatus = el.getAttribute("data-cursor-status")?.trim();

  const clampText = (s: string, max: number) =>
    s.length > max ? `${s.slice(0, max - 1).trim()}…` : s;

  if (customLabel) {
    return {
      label: clampText(customLabel.toUpperCase(), 32),
      meta: customMeta ? clampText(customMeta.toUpperCase(), 48) : undefined,
      status: customStatus ? clampText(customStatus.toUpperCase(), 10) : "LOCKED",
    };
  }

  const rawText = (
    el.getAttribute("aria-label") ||
    el.getAttribute("title") ||
    el.textContent ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim();

  const shortText =
    rawText.length > 28 ? `${rawText.slice(0, 26).trim()}…` : rawText;

  if (el instanceof HTMLAnchorElement) {
    const href = el.getAttribute("href") || "";
    let meta = "NAVIGATE";
    let status = "LINK";

    if (href.startsWith("http")) {
      try {
        meta = `EXT · ${new URL(href).hostname.replace(/^www\./, "")}`;
      } catch {
        meta = "EXTERNAL";
      }
      status = "OPEN";
    } else if (href.startsWith("#")) {
      meta = `SECTION · ${href}`;
      status = "JUMP";
    } else if (href.startsWith("mailto:")) {
      meta = "EMAIL DISPATCH";
      status = "SEND";
    } else if (href.startsWith("tel:")) {
      meta = "DIRECT CALL";
      status = "DIAL";
    } else if (href.endsWith(".pdf")) {
      meta = `DOC · ${href.split("/").pop() || "PDF"}`;
      status = "FILE";
    } else if (href.startsWith("/")) {
      meta = `ROUTE · ${href}`;
      status = "OPEN";
    }

    return {
      label: (shortText || "LINK").toUpperCase(),
      meta: customMeta ? customMeta.toUpperCase() : meta.toUpperCase(),
      status: customStatus ? customStatus.toUpperCase() : status,
    };
  }

  if (el.tagName === "BUTTON" || el.getAttribute("role") === "button") {
    return {
      label: (shortText || "CONTROL").toUpperCase(),
      meta: customMeta ? customMeta.toUpperCase() : "INTERACTIVE",
      status: customStatus ? customStatus.toUpperCase() : "ACTION",
    };
  }

  return {
    label: (shortText || "TARGET").toUpperCase(),
    meta: customMeta ? customMeta.toUpperCase() : "INSPECT",
    status: customStatus ? customStatus.toUpperCase() : "LOCKED",
  };
}

function lerpAngle(current: number, target: number, factor: number) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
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

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], summary, .interactive, .cursor-pointer, [data-cursor-target]';

const TEXT_INPUT_SELECTOR =
  'input, textarea, select, [contenteditable="true"]';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateEnabled = () => {
      setEnabled(pointerQuery.matches && !motionQuery.matches);
    };

    updateEnabled();
    pointerQuery.addEventListener("change", updateEnabled);
    motionQuery.addEventListener("change", updateEnabled);

    return () => {
      pointerQuery.removeEventListener("change", updateEnabled);
      motionQuery.removeEventListener("change", updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = window.innerWidth;
    let H = window.innerHeight;
    let DPR = Math.min(window.devicePixelRatio || 1, 2);

    const mouse = {
      x: W * 0.5,
      y: H * 0.5,
      px: W * 0.5,
      py: H * 0.5,
      vx: 0,
      vy: 0,
      speed: 0,
      inside: false,
      pressed: false,
      isTextField: false,
    };

    const reticle = {
      x: W * 0.5,
      y: H * 0.5,
      w: 36,
      h: 36,
      angle: 0,
      snapMix: 0,
      aimAngle: -Math.PI * 0.65,
      targetAimAngle: -Math.PI * 0.65,
    };

    let fogParticles: FogParticle[] = [];
    const ripples: FluidRipple[] = [];
    let hoveredRect: HoveredRect | null = null;
    let hovered3DRect: HoveredRect | null = null;
    let rafId = 0;
    let frameCount = 0;

    // Pre-rendered offscreen fog sprite (50x faster than 100+ createRadialGradient calls/frame)
    const fogSprite = document.createElement("canvas");
    fogSprite.width = 128;
    fogSprite.height = 128;
    const fctx = fogSprite.getContext("2d");
    if (fctx) {
      const fg = fctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      fg.addColorStop(0, "rgba(16, 180, 125, 1)");
      fg.addColorStop(0.55, "rgba(8, 92, 68, 0.45)");
      fg.addColorStop(1, "rgba(3, 12, 9, 0)");
      fctx.fillStyle = fg;
      fctx.fillRect(0, 0, 128, 128);
    }

    // Pre-rendered emerald cursor wash sprite (avoids allocating a radial gradient every frame)
    const washSprite = document.createElement("canvas");
    washSprite.width = 256;
    washSprite.height = 256;
    const wctx = washSprite.getContext("2d");
    if (wctx) {
      const wg = wctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      wg.addColorStop(0, "rgba(52, 211, 153, 0.14)");
      wg.addColorStop(0.45, "rgba(16, 185, 129, 0.06)");
      wg.addColorStop(1, "rgba(0, 0, 0, 0)");
      wctx.fillStyle = wg;
      wctx.fillRect(0, 0, 256, 256);
    }

    const initFogParticles = () => {
      fogParticles = [];
      const count = Math.min(26, Math.floor((W * H) / 42000));
      for (let i = 0; i < count; i++) {
        const homeX = Math.random() * W;
        const homeY = H * (0.15 + Math.pow(Math.random(), 0.78) * 0.85);
        fogParticles.push({
          x: homeX,
          y: homeY,
          homeX,
          homeY,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.12,
          r: 70 + Math.random() * 110,
          alpha: 0.024 + Math.random() * 0.036,
          phase: Math.random() * Math.PI * 2,
          hueShift: Math.random() * 18 - 9,
        });
      }
    };

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      DPR = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      initFogParticles();
    };

    const spawnRipple = (x: number, y: number, strength: number) => {
      if (ripples.length > 18) ripples.shift();
      ripples.push({
        x,
        y,
        r: 12,
        maxR: 90 + strength * 45,
        alpha: Math.min(0.32, 0.08 + strength * 0.015),
      });
    };

    const updateHoveredTarget = (x: number, y: number) => {
      const el = document.elementFromPoint(x, y);
      if (!(el instanceof HTMLElement)) {
        hoveredRect = null;
        mouse.isTextField = false;
        return;
      }

      if (el.closest(TEXT_INPUT_SELECTOR)) {
        hoveredRect = null;
        mouse.isTextField = true;
        return;
      }

      mouse.isTextField = false;
      const interactiveEl = el.closest(INTERACTIVE_SELECTOR);
      if (interactiveEl instanceof HTMLElement) {
        const rect = interactiveEl.getBoundingClientRect();
        // Avoid snapping to huge full-screen wrappers or tiny accidental elements
        if (
          rect.width >= 14 &&
          rect.height >= 14 &&
          rect.width < W * 0.88 &&
          rect.height < H * 0.82
        ) {
          const details = deriveTargetDetails(interactiveEl);
          hoveredRect = {
            x: rect.left,
            y: rect.top,
            w: rect.width,
            h: rect.height,
            ...details,
          };
          return;
        }
      }
      hoveredRect = null;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.inside = true;
      updateHoveredTarget(e.clientX, e.clientY);
    };

    const handleMouseLeave = () => {
      mouse.inside = false;
      hoveredRect = null;
    };

    const handleMouseDown = () => {
      mouse.pressed = true;
      if (mouse.inside) {
        spawnRipple(mouse.x, mouse.y, 18);
      }
    };

    const handleMouseUp = () => {
      mouse.pressed = false;
    };

    let scrollHitPending = false;
    const handleScroll = () => {
      if (!mouse.inside || scrollHitPending) return;
      scrollHitPending = true;
      requestAnimationFrame(() => {
        scrollHitPending = false;
        if (mouse.inside) updateHoveredTarget(mouse.x, mouse.y);
      });
    };

    const handle3DTarget = (e: Event) => {
      const detail = (e as CustomEvent<HoveredRect | null>).detail;
      hovered3DRect = detail;
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("cursor:3d-target", handle3DTarget);

    const animate = () => {
      const time = performance.now() * 0.001;
      frameCount++;

      mouse.vx = mouse.x - mouse.px;
      mouse.vy = mouse.y - mouse.py;
      mouse.speed = Math.hypot(mouse.vx, mouse.vy);
      mouse.px = mouse.x;
      mouse.py = mouse.y;

      ctx.clearRect(0, 0, W, H);

      // Spawn subtle fluid ripple when cursor moves briskly through mist
      if (mouse.inside && mouse.speed > 7 && frameCount % 3 === 0) {
        spawnRipple(mouse.x, mouse.y, mouse.speed);
      }

      // 1. Cached-Sprite Fluid Fog Dissipation & Ripples
      for (let i = 0; i < fogParticles.length; i++) {
        const p = fogParticles[i];
        p.vx += Math.sin(time * 0.35 + p.phase) * 0.006;
        p.vy += Math.cos(time * 0.28 + p.phase) * 0.003;

        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const distSq = dx * dx + dy * dy;
        const radius = 190;

        if (mouse.inside && distSq < radius * radius) {
          const dist = Math.sqrt(distSq) || 1;
          const force = 1 - dist / radius;
          const nx = dx / dist;
          const ny = dy / dist;

          const push = force * (1.2 + mouse.speed * 0.12);
          p.vx += nx * push * 0.35 + mouse.vx * force * 0.12;
          p.vy += ny * push * 0.35 + mouse.vy * force * 0.12;

          p.vx += -ny * force * 0.14;
          p.vy += nx * force * 0.14;
        }

        p.vx += (p.homeX - p.x) * 0.0014;
        p.vy += (p.homeY - p.y) * 0.0018;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.x += p.vx;
        p.y += p.vy;

        const speedBoost = Math.min(0.04, Math.hypot(p.vx, p.vy) * 0.012);
        ctx.globalAlpha = p.alpha + speedBoost;
        ctx.drawImage(fogSprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      ctx.globalAlpha = 1;

      // Draw fluid ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 2.6;
        rp.alpha *= 0.945;
        if (rp.alpha < 0.006 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(52, 211, 153, ${rp.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Dynamic Emerald Point Light Wash following cursor (cached sprite)
      if (mouse.inside) {
        const r = 260;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.drawImage(washSprite, mouse.x - r, mouse.y - r, r * 2, r * 2);
        ctx.restore();
      }

      // 3. Geometric Wireframe & Ring Magnetic Cursor Reticle
      if (mouse.inside && !mouse.isTextField) {
        const activeTarget = hoveredRect || hovered3DRect;
        const targetX = activeTarget ? activeTarget.x + activeTarget.w * 0.5 : mouse.x;
        const targetY = activeTarget ? activeTarget.y + activeTarget.h * 0.5 : mouse.y;
        const pad = mouse.pressed
          ? 4
          : activeTarget && activeTarget.w < 240 && activeTarget.h < 90
            ? 8
            : 12;
        const targetW = activeTarget ? activeTarget.w + pad : mouse.pressed ? 26 : 34;
        const targetH = activeTarget ? activeTarget.h + pad : mouse.pressed ? 26 : 34;
        const targetSnap = activeTarget ? 1 : 0;

        reticle.x += (targetX - reticle.x) * 0.2;
        reticle.y += (targetY - reticle.y) * 0.2;
        reticle.w += (targetW - reticle.w) * 0.18;
        reticle.h += (targetH - reticle.h) * 0.18;
        reticle.snapMix += (targetSnap - reticle.snapMix) * 0.18;
        reticle.angle += activeTarget ? 0.008 : 0.016;

        // Smooth directional heading for Winged Halo core
        if (mouse.speed > 2.2) {
          reticle.targetAimAngle = Math.atan2(mouse.vy, mouse.vx);
        }
        reticle.aimAngle = lerpAngle(reticle.aimAngle, reticle.targetAimAngle, 0.12);

        // Center Winged Halo emblem core (obsidian layered blade wings + glowing halo + rotating glyph dial)
        ctx.save();
        ctx.translate(mouse.x, mouse.y);
        ctx.rotate(reticle.aimAngle + Math.PI * 0.5);

        const s = (activeTarget ? 0.92 : 1.05) * (mouse.pressed ? 0.88 : 1);
        ctx.scale(s, s);

        // Glowing outer halo ring
        ctx.shadowColor = "#10b981";
        ctx.shadowBlur = activeTarget ? 18 : 12;
        ctx.strokeStyle = "rgba(52, 211, 153, 0.92)";
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(0, 4, 12.5, 0, Math.PI * 2);
        ctx.stroke();

        // Subtle inner halo fill
        ctx.shadowBlur = 0;
        const haloFill = ctx.createRadialGradient(0, -1, 1, 0, 4, 12);
        haloFill.addColorStop(0, "rgba(52, 211, 153, 0.28)");
        haloFill.addColorStop(1, "rgba(4, 12, 10, 0.0)");
        ctx.fillStyle = haloFill;
        ctx.beginPath();
        ctx.arc(0, 4, 12, 0, Math.PI * 2);
        ctx.fill();

        // Layered obsidian swept blade wings
        ctx.fillStyle = "#030606";
        ctx.strokeStyle = "#6ee7b7";
        ctx.lineWidth = 0.85;
        ctx.lineJoin = "miter";

        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(17, 13);
        ctx.quadraticCurveTo(10, 9, 4, 4);
        ctx.lineTo(0, -6);
        ctx.lineTo(-4, 4);
        ctx.quadraticCurveTo(-10, 9, -17, 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner raised wing bevel blades
        ctx.fillStyle = "#07110e";
        ctx.strokeStyle = "rgba(167, 243, 208, 0.72)";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(12, 11);
        ctx.lineTo(5, 3);
        ctx.lineTo(0, -9);
        ctx.lineTo(-5, 3);
        ctx.lineTo(-12, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rotating dark metallic dial ring at base
        ctx.save();
        ctx.translate(0, 7);
        ctx.fillStyle = "#020404";
        ctx.strokeStyle = "rgba(52, 211, 153, 0.6)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Hollow inner aperture
        ctx.fillStyle = "rgba(4, 18, 14, 0.9)";
        ctx.beginPath();
        ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
        ctx.fill();

        // Slowly rotating glyph ticks around dial
        ctx.rotate(time * (activeTarget ? 1.8 : 0.65));
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 5;
        ctx.fillStyle = "#a7f3d0";
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((Math.PI * 0.5) * i);
          ctx.fillRect(-1.1, -6.7, 2.2, 1.8);
          ctx.restore();
        }
        ctx.shadowBlur = 0;

        // Tiny micro ticks between the 4 main glyphs
        ctx.fillStyle = "rgba(52, 211, 153, 0.75)";
        for (let i = 0; i < 8; i++) {
          if (i % 2 === 0) continue;
          ctx.save();
          ctx.rotate((Math.PI * 0.25) * i);
          ctx.fillRect(-0.5, -6.3, 1, 1);
          ctx.restore();
        }
        ctx.restore();
        ctx.restore();

        // HOVER STATE: Crisp corner targeting brackets + Target Details HUD
        if (reticle.snapMix > 0.04) {
          const a = reticle.snapMix;
          const hw = reticle.w * 0.5;
          const hh = reticle.h * 0.5;
          const br = Math.min(20, hw * 0.35, hh * 0.35);

          ctx.save();
          ctx.translate(reticle.x, reticle.y);

          // Subtle dashed lock perimeter
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.22 * a})`;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 6]);
          ctx.strokeRect(-hw, -hh, reticle.w, reticle.h);
          ctx.setLineDash([]);

          // Crisp corner targeting brackets
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.95 * a})`;
          ctx.lineWidth = 2;
          ctx.shadowColor = "#10b981";
          ctx.shadowBlur = 12 * a;

          const corners: [number, number, number, number][] = [
            [-hw, -hh, 1, 1],
            [hw, -hh, -1, 1],
            [hw, hh, -1, -1],
            [-hw, hh, 1, -1],
          ];
          corners.forEach(([x, y, sx, sy]) => {
            ctx.beginPath();
            ctx.moveTo(x + sx * br, y);
            ctx.lineTo(x, y);
            ctx.lineTo(x, y + sy * br);
            ctx.stroke();
          });

          // Tiny mid-edge ticks for larger targets
          if (hw > 55 && hh > 34) {
            ctx.shadowBlur = 0;
            ctx.strokeStyle = `rgba(110, 231, 183, ${0.55 * a})`;
            ctx.lineWidth = 1;
            const tick = 5;
            ctx.beginPath();
            ctx.moveTo(0, -hh - tick * 0.6);
            ctx.lineTo(0, -hh + tick * 0.6);
            ctx.moveTo(0, hh - tick * 0.6);
            ctx.lineTo(0, hh + tick * 0.6);
            ctx.moveTo(-hw - tick * 0.6, 0);
            ctx.lineTo(-hw + tick * 0.6, 0);
            ctx.moveTo(hw - tick * 0.6, 0);
            ctx.lineTo(hw + tick * 0.6, 0);
            ctx.stroke();
          }

          // Floating Target Details HUD plate (viewport-clamped in screen coords)
          if (activeTarget?.label) {
            ctx.shadowBlur = 0;
            const label = activeTarget.label;
            const meta = activeTarget.meta;
            const status = activeTarget.status || "LOCKED";

            ctx.font = '700 9.5px "JetBrains Mono", ui-monospace, monospace';
            const labelW = ctx.measureText(label).width;
            ctx.font = '600 8px "JetBrains Mono", ui-monospace, monospace';
            const statusW = ctx.measureText(status).width;
            ctx.font = '500 8px "JetBrains Mono", ui-monospace, monospace';
            const metaW = meta ? ctx.measureText(meta).width : 0;

            const topRowW = 10 + labelW + 10 + statusW + 10;
            const plateW = Math.max(topRowW + 14, metaW + 24, 128);
            const plateH = meta ? 34 : 21;

            // Convert preferred top-left anchor to screen coordinates to clamp safely
            let screenX = reticle.x - hw;
            let screenY = reticle.y - hh - plateH - 8;
            if (screenY < 10) {
              screenY = reticle.y + hh + 8;
            }
            screenX = Math.max(12, Math.min(W - plateW - 12, screenX));
            screenY = Math.max(10, Math.min(H - plateH - 10, screenY));

            const lx = screenX - reticle.x;
            const ly = screenY - reticle.y;

            ctx.save();
            ctx.globalAlpha = a;

            // Plate backdrop
            ctx.fillStyle = "rgba(4, 12, 9, 0.9)";
            drawRoundedRect(ctx, lx, ly, plateW, plateH, 5);
            ctx.fill();

            // Border
            ctx.strokeStyle = "rgba(52, 211, 153, 0.62)";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Left accent bar
            ctx.fillStyle = status === "ONLINE" || status === "LIVE" ? "#b7e34b" : "#34d399";
            ctx.fillRect(lx, ly + 4, 2.5, plateH - 8);

            // Pulsing status dot
            const pulse = 0.55 + 0.45 * Math.sin(time * 5);
            ctx.fillStyle =
              status === "ONLINE" || status === "LIVE"
                ? `rgba(183, 227, 75, ${0.65 + pulse * 0.35})`
                : `rgba(52, 211, 153, ${0.65 + pulse * 0.35})`;
            ctx.beginPath();
            ctx.arc(lx + 11, ly + 10.5, 2.6, 0, Math.PI * 2);
            ctx.fill();

            // Target label
            ctx.font = '700 9.5px "JetBrains Mono", ui-monospace, monospace';
            ctx.fillStyle = "#ecfdf5";
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillText(label, lx + 18, ly + 10.5);

            // Right status chip
            const chipW = statusW + 8;
            const chipX = lx + plateW - chipW - 5;
            ctx.fillStyle = "rgba(52, 211, 153, 0.14)";
            drawRoundedRect(ctx, chipX, ly + 4.5, chipW, 12, 3);
            ctx.fill();
            ctx.strokeStyle = "rgba(52, 211, 153, 0.4)";
            ctx.lineWidth = 0.75;
            ctx.stroke();

            ctx.font = '600 7.5px "JetBrains Mono", ui-monospace, monospace';
            ctx.fillStyle = status === "ONLINE" || status === "LIVE" ? "#b7e34b" : "#6ee7b7";
            ctx.textAlign = "center";
            ctx.fillText(status, chipX + chipW * 0.5, ly + 10.5);

            // Second metadata line
            if (meta) {
              ctx.strokeStyle = "rgba(52, 211, 153, 0.18)";
              ctx.lineWidth = 0.75;
              ctx.beginPath();
              ctx.moveTo(lx + 8, ly + 20);
              ctx.lineTo(lx + plateW - 8, ly + 20);
              ctx.stroke();

              ctx.font = '500 8px "JetBrains Mono", ui-monospace, monospace';
              ctx.fillStyle = "rgba(167, 243, 208, 0.82)";
              ctx.textAlign = "left";
              ctx.fillText(meta, lx + 10, ly + 27);
            }

            ctx.restore();
          }

          // Bottom-right compact dimensions readout for roomy targets
          if (hw > 52 && hh > 32) {
            const dimText = `${Math.round(reticle.w)}×${Math.round(reticle.h)} · LOCK`;
            ctx.font = '500 7.5px "JetBrains Mono", ui-monospace, monospace';
            const dw = ctx.measureText(dimText).width + 10;
            const dx = hw - dw;
            const dy = hh + 6;
            if (reticle.y + dy + 14 < H - 4) {
              ctx.save();
              ctx.globalAlpha = a * 0.9;
              ctx.fillStyle = "rgba(4, 12, 9, 0.82)";
              drawRoundedRect(ctx, dx, dy, dw, 13, 3);
              ctx.fill();
              ctx.strokeStyle = "rgba(52, 211, 153, 0.38)";
              ctx.lineWidth = 0.75;
              ctx.stroke();
              ctx.fillStyle = "rgba(110, 231, 183, 0.88)";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(dimText, dx + dw * 0.5, dy + 6.5);
              ctx.restore();
            }
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("cursor:3d-target", handle3DTarget);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] hidden md:block"
    />
  );
}
