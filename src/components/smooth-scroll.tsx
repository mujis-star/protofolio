"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ReactLenis, useLenis } from "lenis/react";
import "lenis/dist/lenis.css";

export function smoothScrollTo(target: string | number, offset = 0) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("lenis:scroll-to", { detail: { target, offset } })
  );
}

function LenisBridge() {
  const lenis = useLenis();
  const pathname = usePathname();

  // Keep Lenis in sync when routes change so scroll never gets stuck
  useEffect(() => {
    if (!lenis) return;
    lenis.start();
    lenis.resize();
  }, [lenis, pathname]);

  // Allow modals/interactive 3D rooms to lock/unlock Lenis wheel interception
  useEffect(() => {
    if (!lenis) return;

    const onLock = (e: Event) => {
      const locked = Boolean((e as CustomEvent<{ locked?: boolean }>).detail?.locked);
      if (locked) {
        lenis.stop();
      } else {
        lenis.start();
        lenis.resize();
      }
    };

    const onScrollTo = (e: Event) => {
      const detail = (
        e as CustomEvent<{ target?: string | number; offset?: number; immediate?: boolean }>
      ).detail;
      if (detail?.target === undefined) return;
      if (typeof detail.target === "number") {
        lenis.scrollTo(detail.target, {
          duration: detail.immediate ? 0 : 0.9,
          immediate: Boolean(detail.immediate),
        });
        return;
      }
      const id = detail.target.replace(/^#/, "");
      if (id === "top") {
        lenis.scrollTo(0, { duration: 0.9 });
        return;
      }
      const el = document.getElementById(id);
      if (el) {
        lenis.scrollTo(el, { offset: detail.offset ?? 0, duration: 0.9 });
      }
    };

    window.addEventListener("lenis:lock", onLock);
    window.addEventListener("lenis:scroll-to", onScrollTo);
    return () => {
      window.removeEventListener("lenis:lock", onLock);
      window.removeEventListener("lenis:scroll-to", onScrollTo);
    };
  }, [lenis]);

  return null;
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.16,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.2,
      }}
    >
      <LenisBridge />
      {children}
    </ReactLenis>
  );
}
