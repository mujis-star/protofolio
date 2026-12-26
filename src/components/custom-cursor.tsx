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

    const initFogParticles = () => {
      fogParticles = [];
      const count = Math.min(110, Math.floor((W * H) / 11000));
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
          r: 65 + Math.random() * 130,
          alpha: 0.028 + Math.random() * 0.048,
          phase: Math.random() * Math.PI * 2,
          hueShift: Math.random() * 18 - 9,
        });
      }
    };

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      DPR = Math.min(window.devicePixelRatio || 1, 2);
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
        // Avoid snapping to huge full-screen wrappers
        if (rect.width > 0 && rect.height > 0 && rect.width < W * 0.85 && rect.height < H * 0.65) {
          const customLabel = interactiveEl.getAttribute("data-cursor-label") || undefined;
          hoveredRect = {
            x: rect.left,
            y: rect.top,
            w: rect.width,
            h: rect.height,
            label: customLabel,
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

    const handleScroll = () => {
      if (mouse.inside) {
        updateHoveredTarget(mouse.x, mouse.y);
      }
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

      // 1. Fluid Fog Dissipation & Ripples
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

          // Subtle tangential swirl
          p.vx += -ny * force * 0.14;
          p.vy += nx * force * 0.14;
        }

        p.vx += (p.homeX - p.x) * 0.0014;
        p.vy += (p.homeY - p.y) * 0.0018;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.x += p.vx;
        p.y += p.vy;

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        const speedBoost = Math.min(0.05, Math.hypot(p.vx, p.vy) * 0.014);
        const a = p.alpha + speedBoost;
        const g = Math.floor(175 + p.hueShift);
        grad.addColorStop(0, `rgba(16, ${g}, 122, ${a})`);
        grad.addColorStop(0.55, `rgba(8, 92, 68, ${a * 0.45})`);
        grad.addColorStop(1, "rgba(3, 12, 9, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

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

      // 2. Dynamic Emerald Point Light Wash following cursor
      if (mouse.inside) {
        const r = 260;
        const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, r);
        g.addColorStop(0, "rgba(52, 211, 153, 0.14)");
        g.addColorStop(0.45, "rgba(16, 185, 129, 0.06)");
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Geometric Wireframe & Ring Magnetic Cursor Reticle
      if (mouse.inside && !mouse.isTextField) {
        const activeTarget = hoveredRect || hovered3DRect;
        const targetX = activeTarget ? activeTarget.x + activeTarget.w * 0.5 : mouse.x;
        const targetY = activeTarget ? activeTarget.y + activeTarget.h * 0.5 : mouse.y;
        const pad = mouse.pressed ? 8 : 16;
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

        // IDLE STATE: Slow-rotating thin wireframe hexagon + counter-rotating diamond
        if (reticle.snapMix < 0.96) {
          const idleAlpha = 1 - reticle.snapMix;
          ctx.save();
          ctx.translate(reticle.x, reticle.y);
          ctx.rotate(reticle.angle);
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.65 * idleAlpha})`;
          ctx.lineWidth = 1.1;

          const r = (mouse.pressed ? 13 : 17) + reticle.snapMix * 12;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();

          ctx.rotate(-reticle.angle * 2);
          const dr = (mouse.pressed ? 8 : 11) + reticle.snapMix * 8;
          ctx.strokeStyle = `rgba(167, 243, 208, ${0.42 * idleAlpha})`;
          ctx.beginPath();
          ctx.moveTo(0, -dr);
          ctx.lineTo(dr, 0);
          ctx.lineTo(0, dr);
          ctx.lineTo(-dr, 0);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }

        // HOVER STATE: Crisp corner targeting brackets snapped around object
        if (reticle.snapMix > 0.04) {
          const a = reticle.snapMix;
          const hw = reticle.w * 0.5;
          const hh = reticle.h * 0.5;
          const br = Math.min(18, hw * 0.35, hh * 0.35);

          ctx.save();
          ctx.translate(reticle.x, reticle.y);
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

          if (activeTarget?.label) {
            ctx.shadowBlur = 0;
            ctx.font = '600 9px "JetBrains Mono", monospace';
            const tw = ctx.measureText(activeTarget.label).width;
            ctx.fillStyle = "rgba(4, 12, 9, 0.85)";
            drawRoundedRect(ctx, -tw * 0.5 - 7, -hh - 22, tw + 14, 16, 4);
            ctx.fill();
            ctx.strokeStyle = `rgba(52, 211, 153, ${0.65 * a})`;
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = "#a7f3d0";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(activeTarget.label, 0, -hh - 14);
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
