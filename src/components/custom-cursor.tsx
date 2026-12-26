"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { FluidCursorCanvas, type CursorPalette } from "./fluid-cursor-canvas";

type RGB = [number, number, number];

function hslToRgb(h: number, s: number, l: number): RGB {
  const hue = ((h % 1) + 1) % 1;
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [hue2rgb(hue + 1 / 3), hue2rgb(hue), hue2rgb(hue - 1 / 3)];
}

function rgbSaturation([r, g, b]: RGB): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const l = (max + min) / 2;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

function parseRgbString(value: string): { rgb: RGB; alpha: number } | null {
  const match = value.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/
  );
  if (!match) return null;
  const r = Math.min(255, Math.max(0, Number(match[1]))) / 255;
  const g = Math.min(255, Math.max(0, Number(match[2]))) / 255;
  const b = Math.min(255, Math.max(0, Number(match[3]))) / 255;
  const alpha = match[4] !== undefined ? Number(match[4]) : 1;
  return { rgb: [r, g, b], alpha };
}

/**
 * Computes the same scroll-driven cobalt -> cyan -> violet hues as AnimatedBackground
 * so the cursor and fluid mist always match the live background palette.
 */
function getScrollPalette(): { primary: RGB; secondary: RGB } {
  const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
  const hue1 = (0.6 + scrollY * 0.0001) % 1;
  const hue2 = (0.5 + scrollY * 0.00015) % 1;
  return {
    primary: hslToRgb(hue1, 0.85, 0.62),
    secondary: hslToRgb(hue2, 0.88, 0.56),
  };
}

/**
 * Samples a strong accent color from the hovered element (button fill, accent text,
 * or glowing border). Returns null when over neutral surfaces so it falls back
 * seamlessly to the scroll-synced background palette.
 */
function sampleAccentColor(target: EventTarget | null): RGB | null {
  if (!(target instanceof HTMLElement)) return null;

  let el: HTMLElement | null = target;
  for (let depth = 0; depth < 3 && el; depth++) {
    const style = window.getComputedStyle(el);
    const candidates = [style.backgroundColor, style.color, style.borderTopColor];
    for (const raw of candidates) {
      const parsed = parseRgbString(raw);
      if (!parsed || parsed.alpha < 0.35) continue;
      if (rgbSaturation(parsed.rgb) >= 0.38) {
        return parsed.rgb;
      }
    }
    el = el.parentElement;
  }

  return null;
}

function rgbCss([r, g, b]: RGB, alpha: number): string {
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [isTextField, setIsTextField] = useState(false);

  const orbRef = useRef<HTMLDivElement | null>(null);
  const hoveringRef = useRef(false);
  const accentOverrideRef = useRef<RGB | null>(null);

  // Shared live color palette (updated smoothly at 60fps with zero React re-renders)
  const paletteRef = useRef<CursorPalette>({
    primary: hslToRgb(0.6, 0.85, 0.62), // cobalt blue matching hero
    secondary: hslToRgb(0.5, 0.88, 0.56), // electric cyan matching hero
    isDark: true,
  });

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  // Smooth spring physics so the translucent lens orb glides through the mist
  const orbX = useSpring(rawX, { stiffness: 650, damping: 38, mass: 0.35 });
  const orbY = useSpring(rawY, { stiffness: 650, damping: 38, mass: 0.35 });

  // Detect pointer capability, reduced motion, and active light/dark theme
  useEffect(() => {
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

    const updateEnabled = () => {
      setEnabled(!reducedQuery.matches && finePointerQuery.matches);
    };

    const updateTheme = () => {
      const dark = document.documentElement.classList.contains("dark");
      setIsDark(dark);
      paletteRef.current.isDark = dark;
    };

    updateEnabled();
    updateTheme();

    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    reducedQuery.addEventListener("change", updateEnabled);
    finePointerQuery.addEventListener("change", updateEnabled);

    return () => {
      observer.disconnect();
      reducedQuery.removeEventListener("change", updateEnabled);
      finePointerQuery.removeEventListener("change", updateEnabled);
    };
  }, []);

  // Track pointer movement, hover states, and element accent color
  useEffect(() => {
    if (!enabled) return;

    const handleMove = (e: PointerEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setIsVisible(true);
    };

    const handleOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) {
        setIsHovering(false);
        hoveringRef.current = false;
        setIsTextField(false);
        accentOverrideRef.current = null;
        return;
      }

      const isInput = Boolean(
        target.closest("input, textarea, select, [contenteditable='true']")
      );
      setIsTextField(isInput);

      const isInteractive = Boolean(
        target.closest("a, button, [role='button'], label, summary, .interactive")
      );
      const nextHover = isInteractive && !isInput;
      setIsHovering(nextHover);
      hoveringRef.current = nextHover;

      accentOverrideRef.current = sampleAccentColor(target);
    };

    const handleDown = () => setIsPressed(true);
    const handleUp = () => setIsPressed(false);
    const handleLeave = () => setIsVisible(false);
    const handleEnter = () => setIsVisible(true);

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("mouseover", handleOver, { passive: true });
    window.addEventListener("pointerdown", handleDown, { passive: true });
    window.addEventListener("pointerup", handleUp, { passive: true });
    document.addEventListener("mouseleave", handleLeave);
    document.addEventListener("mouseenter", handleEnter);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("mouseover", handleOver);
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      document.removeEventListener("mouseleave", handleLeave);
      document.removeEventListener("mouseenter", handleEnter);
    };
  }, [enabled, rawX, rawY]);

  // Smoothly interpolate orb visuals & shared fluid palette to match scroll hue & hovered accent
  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;

    const tick = () => {
      const scrollPalette = getScrollPalette();
      const accent = accentOverrideRef.current;

      const targetPrimary: RGB = accent ?? scrollPalette.primary;
      const targetSecondary: RGB = accent
        ? mixRgb(accent, scrollPalette.secondary, 0.45)
        : scrollPalette.secondary;

      const cur = paletteRef.current;
      const lerp = 0.06;
      cur.primary = mixRgb(cur.primary, targetPrimary, lerp);
      cur.secondary = mixRgb(cur.secondary, targetSecondary, lerp);

      const orb = orbRef.current;
      if (orb) {
        const hover = hoveringRef.current;
        const dark = cur.isDark;
        const highlight = mixRgb(cur.primary, [1, 1, 1], dark ? 0.35 : 0.15);
        const edge = mixRgb(cur.secondary, [0.05, 0.08, 0.18], dark ? 0.25 : 0.08);
        const rim = mixRgb(cur.primary, [1, 1, 1], dark ? 0.55 : 0.25);

        orb.style.background = hover
          ? `radial-gradient(circle at 36% 32%, ${rgbCss(highlight, dark ? 0.34 : 0.26)}, ${rgbCss(cur.primary, dark ? 0.2 : 0.16)} 62%, ${rgbCss(edge, dark ? 0.14 : 0.12)})`
          : `radial-gradient(circle at 36% 32%, ${rgbCss(highlight, dark ? 0.56 : 0.42)}, ${rgbCss(cur.primary, dark ? 0.48 : 0.34)} 62%, ${rgbCss(edge, dark ? 0.42 : 0.28)})`;

        orb.style.border = `1px solid ${rgbCss(rim, hover ? 0.65 : 0.35)}`;
        orb.style.boxShadow = hover
          ? `0 0 26px ${rgbCss(cur.primary, dark ? 0.42 : 0.24)}, inset 0 1px 5px ${rgbCss([1, 1, 1], dark ? 0.3 : 0.4)}`
          : `0 0 18px ${rgbCss(cur.primary, dark ? 0.28 : 0.18)}, inset 0 1px 3px ${rgbCss([1, 1, 1], dark ? 0.25 : 0.32)}`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [enabled]);

  if (!enabled) return null;

  const targetScale = isPressed ? 0.82 : isHovering ? 1.55 : 1;
  const targetOpacity = !isVisible || isTextField ? 0 : 1;

  return (
    <>
      {/* Adaptive WebGL fluid swirl reacting to scroll palette, theme & hovered accents */}
      <FluidCursorCanvas paletteRef={paletteRef} isDark={isDark} />

      {/* Translucent glass-lens orb cursor colored in sync with the fluid mist */}
      <motion.div
        ref={orbRef}
        aria-hidden="true"
        className="fixed top-0 left-0 pointer-events-none z-[99999] rounded-full"
        style={{
          x: orbX,
          y: orbY,
          translateX: "-50%",
          translateY: "-50%",
          width: 30,
          height: 30,
          backdropFilter: "blur(1.8px) saturate(1.2)",
          WebkitBackdropFilter: "blur(1.8px) saturate(1.2)",
        }}
        animate={{
          scale: targetScale,
          opacity: targetOpacity,
        }}
        transition={{
          scale: { type: "spring", stiffness: 520, damping: 28 },
          opacity: { duration: 0.18 },
        }}
      />
    </>
  );
}
