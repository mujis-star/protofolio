"use client";

import { useEffect, useRef, useState } from "react";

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

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], summary, .interactive, .cursor-pointer, [data-cursor-target]';

const TEXT_INPUT_SELECTOR =
  'input, textarea, select, [contenteditable="true"]';

/**
 * Hardware-accelerated zero-lag DOM + SVG Winged Halo cursor.
 * - ZERO full-screen 2D <canvas> redraws
 * - ZERO continuous rAF loop when idle (0% CPU at rest)
 * - Direct GPU translate3d() inside pointermove for instant 1:1 response over WebGL
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [target, setTarget] = useState<HoveredRect | null>(null);
  const [pressed, setPressed] = useState(false);

  const pointerRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const wingRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateEnabled = () => {
      const lite = document.documentElement.dataset.fx === "lite";
      setEnabled(pointerQuery.matches && !motionQuery.matches && !lite);
    };

    const onFxMode = (e: Event) => {
      const mode = (e as CustomEvent<{ mode?: "full" | "lite" }>).detail?.mode;
      setEnabled(pointerQuery.matches && !motionQuery.matches && mode !== "lite");
    };

    updateEnabled();
    pointerQuery.addEventListener("change", updateEnabled);
    motionQuery.addEventListener("change", updateEnabled);
    window.addEventListener("portfolio:fx-mode", onFxMode);

    return () => {
      pointerQuery.removeEventListener("change", updateEnabled);
      motionQuery.removeEventListener("change", updateEnabled);
      window.removeEventListener("portfolio:fx-mode", onFxMode);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let lastX = window.innerWidth * 0.5;
    let lastY = window.innerHeight * 0.5;
    let currentEl: HTMLElement | null = null;
    let target3D: HoveredRect | null = null;
    let angleDeg = -25;
    let isPressed = false;
    let isText = false;
    let inside = false;
    let hitRaf = 0;

    const applyPointerTransform = () => {
      const scale = isPressed ? 0.86 : currentEl || target3D ? 0.92 : 1.02;
      if (pointerRef.current) {
        pointerRef.current.style.opacity = inside && !isText ? "1" : "0";
        pointerRef.current.style.transform = `translate3d(${lastX}px, ${lastY}px, 0) translate(-50%, -50%) scale(${scale})`;
      }
      if (wingRef.current) {
        wingRef.current.setAttribute("transform", `rotate(${angleDeg.toFixed(1)} 24 24)`);
      }
      if (glowRef.current) {
        glowRef.current.style.opacity = inside ? "1" : "0";
        glowRef.current.style.transform = `translate3d(${lastX}px, ${lastY}px, 0) translate(-50%, -50%)`;
      }
    };

    let lastTargetKey = "";

    const setTargetIfChanged = (next: HoveredRect | null) => {
      const key = next
        ? `${Math.round(next.x)}:${Math.round(next.y)}:${Math.round(next.w)}:${Math.round(next.h)}:${next.label || ""}:${next.status || ""}`
        : "";
      if (key === lastTargetKey) return;
      lastTargetKey = key;
      setTarget(next);
    };

    const runHitTest = () => {
      hitRaf = 0;
      if (!inside) {
        currentEl = null;
        isText = false;
        setTargetIfChanged(target3D);
        applyPointerTransform();
        return;
      }

      const el = document.elementFromPoint(lastX, lastY);
      if (!(el instanceof HTMLElement)) {
        currentEl = null;
        isText = false;
        setTargetIfChanged(target3D);
        applyPointerTransform();
        return;
      }

      if (el.closest(TEXT_INPUT_SELECTOR)) {
        currentEl = null;
        isText = true;
        setTargetIfChanged(null);
        applyPointerTransform();
        return;
      }

      isText = false;
      const interactiveEl = el.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
      if (interactiveEl) {
        const rect = interactiveEl.getBoundingClientRect();
        if (
          rect.width >= 14 &&
          rect.height >= 14 &&
          rect.width < window.innerWidth * 0.88 &&
          rect.height < window.innerHeight * 0.82
        ) {
          currentEl = interactiveEl;
          const details = deriveTargetDetails(interactiveEl);
          setTargetIfChanged({
            x: rect.left,
            y: rect.top,
            w: rect.width,
            h: rect.height,
            ...details,
          });
          applyPointerTransform();
          return;
        }
      }

      currentEl = null;
      setTargetIfChanged(target3D);
      applyPointerTransform();
    };

    const scheduleHitTest = () => {
      if (!hitRaf) hitRaf = window.requestAnimationFrame(runHitTest);
    };

    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      inside = true;

      if (dx * dx + dy * dy > 4) {
        angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      }

      // Move SVG emblem IMMEDIATELY on pointer event — zero waiting for rAF!
      applyPointerTransform();
      scheduleHitTest();
    };

    const onPointerDown = () => {
      isPressed = true;
      setPressed(true);
      applyPointerTransform();
    };

    const onPointerUp = () => {
      isPressed = false;
      setPressed(false);
      applyPointerTransform();
    };

    const onMouseLeave = () => {
      inside = false;
      currentEl = null;
      setTargetIfChanged(null);
      applyPointerTransform();
    };

    const onScroll = () => {
      if (inside) scheduleHitTest();
    };

    const on3DTarget = (e: Event) => {
      target3D = (e as CustomEvent<HoveredRect | null>).detail;
      if (!currentEl && !isText) {
        setTargetIfChanged(target3D);
        applyPointerTransform();
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("cursor:3d-target", on3DTarget);

    return () => {
      if (hitRaf) window.cancelAnimationFrame(hitRaf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("cursor:3d-target", on3DTarget);
    };
  }, [enabled]);

  if (!enabled) return null;

  // Compute target bracket box & viewport/navbar-safe HUD plate position
  const pad = pressed ? 4 : target && target.w < 240 && target.h < 90 ? 8 : 12;
  const boxX = target ? target.x - pad * 0.5 : 0;
  const boxY = target ? target.y - pad * 0.5 : 0;
  const boxW = target ? target.w + pad : 0;
  const boxH = target ? target.h + pad : 0;
  const showBelow = boxY - 46 < 96;
  const plateTop = showBelow ? boxH + 8 : -44;
  const flipPlateRight =
    typeof window !== "undefined" && target ? boxX + 240 > window.innerWidth - 12 : false;
  const isLive = target?.status === "ONLINE" || target?.status === "LIVE" || target?.status === "AI LIVE";

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] hidden md:block">
      {/* Lightweight GPU radial emerald wash (no canvas, zero rAF) */}
      <div
        ref={glowRef}
        className="fixed top-0 left-0 w-[320px] h-[320px] rounded-full opacity-0 transition-opacity duration-150 will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(52,211,153,0.11) 0%, rgba(16,185,129,0.04) 45%, transparent 72%)",
        }}
      />

      {/* Crisp GPU-accelerated Target Lock Brackets + Details HUD */}
      {target && (
        <div
          className="fixed top-0 left-0 will-change-transform"
          style={{
            transform: `translate3d(${boxX}px, ${boxY}px, 0)`,
            width: `${boxW}px`,
            height: `${boxH}px`,
            transition:
              "transform 105ms cubic-bezier(0.22,1,0.36,1), width 105ms cubic-bezier(0.22,1,0.36,1), height 105ms cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          {/* Subtle dashed lock perimeter */}
          <div className="absolute inset-0 border border-dashed border-emerald-400/25" />

          {/* 4 Crisp Corner Brackets */}
          <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-400" />
          <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-400" />
          <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-emerald-400" />
          <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-emerald-400" />

          {/* Target Details HUD Plate */}
          {target.label && (
            <div
              className={`absolute whitespace-nowrap rounded-md border border-emerald-400/55 bg-[#040c09]/92 px-2.5 py-1 font-mono shadow-[0_6px_20px_rgba(0,0,0,0.45)] ${
                flipPlateRight ? "right-0" : "left-0"
              }`}
              style={{ top: `${plateTop}px` }}
            >
              <span
                className="absolute left-0 top-1 bottom-1 w-[2.5px] rounded-r"
                style={{ backgroundColor: isLive ? "#b7e34b" : "#34d399" }}
              />
              <div className="flex items-center gap-2 pl-1">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: isLive ? "#b7e34b" : "#34d399" }}
                />
                <span className="text-[9.5px] font-bold tracking-wide text-emerald-50">
                  {target.label}
                </span>
                <span
                  className="rounded border border-emerald-400/40 bg-emerald-400/15 px-1.5 py-[1px] text-[7.5px] font-semibold"
                  style={{ color: isLive ? "#b7e34b" : "#6ee7b7" }}
                >
                  {target.status || "LOCKED"}
                </span>
              </div>
              {target.meta && (
                <div className="mt-0.5 border-t border-emerald-400/20 pt-0.5 pl-1 text-[8px] text-emerald-200/80">
                  {target.meta}
                </div>
              )}
            </div>
          )}

          {/* Bottom-right compact dimensions chip */}
          {boxW > 110 && boxH > 64 && (
            <div
              className="absolute right-0 rounded border border-emerald-400/35 bg-[#040c09]/85 px-1.5 py-[1px] font-mono text-[7.5px] text-emerald-300/90"
              style={{ bottom: showBelow ? "auto" : "-18px", top: showBelow ? "-18px" : "auto" }}
            >
              {Math.round(boxW)}×{Math.round(boxH)} · LOCK
            </div>
          )}
        </div>
      )}

      {/* Razor-Sharp Vector Winged Halo Pointer — updated directly in pointermove (0ms rAF lag!) */}
      <div
        ref={pointerRef}
        className="fixed top-0 left-0 w-12 h-12 opacity-0 will-change-transform"
        style={{ transform: "translate3d(-100px, -100px, 0)" }}
      >
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          <g ref={wingRef} transform="rotate(-25 24 24)">
            {/* Subtle emerald halo glow ring */}
            <circle
              cx="24"
              cy="28"
              r="11.5"
              fill="rgba(52,211,153,0.12)"
              stroke="rgba(16,185,129,0.28)"
              strokeWidth="4.5"
            />
            <circle
              cx="24"
              cy="28"
              r="11.5"
              fill="none"
              stroke="rgba(52,211,153,0.95)"
              strokeWidth="1.9"
            />
            {/* Swept obsidian blade wings */}
            <path
              d="M24 6 L40 36 Q33 32 28 27 L24 17 L20 27 Q15 32 8 36 Z"
              fill="#030606"
              stroke="#6ee7b7"
              strokeWidth="0.9"
            />
            <path
              d="M24 9 L35 34 L28.5 26 L24 14.5 L19.5 26 L13 34 Z"
              fill="#07110e"
              stroke="rgba(167,243,208,0.72)"
              strokeWidth="0.65"
            />
            {/* Inner metallic dial ring */}
            <circle
              cx="24"
              cy="30"
              r="7"
              fill="#020404"
              stroke="rgba(52,211,153,0.65)"
              strokeWidth="0.8"
            />
            <circle cx="24" cy="30" r="3.9" fill="rgba(4,18,14,0.92)" />
            {/* 4 crisp glyph ticks */}
            <rect x="23" y="23.5" width="2" height="1.7" fill="#a7f3d0" />
            <rect x="23" y="34.8" width="2" height="1.7" fill="#a7f3d0" />
            <rect x="17.5" y="29" width="1.7" height="2" fill="#a7f3d0" />
            <rect x="28.8" y="29" width="1.7" height="2" fill="#a7f3d0" />
          </g>
        </svg>
      </div>
    </div>
  );
}
