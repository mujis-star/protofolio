"use client";

import { useEffect, useState } from "react";

export type PresenterSectionId =
  | "hero"
  | "about"
  | "services"
  | "skills"
  | "architecture"
  | "achievements"
  | "projects"
  | "experience"
  | "contact"
  | "station";

export const PRESENTER_CAPTIONS: Partial<Record<PresenterSectionId, string>> = {
  about: "Understand first,\nbuild second.",
  services: "Networks to Next.js —\nend-to-end systems.",
  skills: "Hover any exploring chip\nto see what's next.",
  architecture: "Click any blueprint layer —\nno private IPs shown.",
  achievements: "Real milestones,\nverified in the lab.",
  experience: "Every node & script\nbattle-tested daily.",
  contact: "Hit Copy or say hi —\nI'll tell Mujeeb!",
};

/**
 * Eye-level right-side presenter perch: frames the full 8-arm neon octo-drone
 * hoverboard unclipped inside the viewport, well above the bottom-right Ask button.
 */
export function PresenterCompanionCallout({
  activeSection,
  visible,
}: {
  activeSection: PresenterSectionId;
  visible: boolean;
}) {
  const [isWide, setIsWide] = useState(false);

  useEffect(() => {
    const check = () => setIsWide(window.innerWidth >= 1280);
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, []);

  const caption = PRESENTER_CAPTIONS[activeSection];
  if (!visible || !isWide || !caption) return null;

  return (
    <div className="fixed z-30 right-2 2xl:right-14 top-[46%] [@media(min-height:820px)]:top-[54%] -translate-y-1/2 pointer-events-none select-none flex flex-col items-center gap-1.5">
      {/* Crisp caption + clean downward curved lime arrow right above the hovering bot */}
      <div className="flex flex-col items-center gap-0.5">
        <p
          key={activeSection}
          className="max-w-[116px] 2xl:max-w-none text-[9.5px] 2xl:text-[10.5px] font-mono text-[#e2e8f0] text-center leading-snug whitespace-pre-line bg-[#090b10]/75 backdrop-blur-sm px-2 2xl:px-2.5 py-1 2xl:py-1.5 rounded-lg border border-white/[0.1] shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-opacity duration-300"
        >
          {caption}
        </p>
        <svg
          width="24"
          height="18"
          viewBox="0 0 24 18"
          fill="none"
          aria-hidden="true"
          className="text-[#B7E34B]/90"
        >
          <path
            d="M6 2 C 9 9, 12 12, 16 15"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M11.5 15.5 L 16.5 15.5 L 15.8 10.8"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Exact screen-space anchor + full-body clickable hotspot for the hovering 3D bot */}
      <button
        id="presenter-bot-slot"
        type="button"
        aria-label="Chat with AI assistant"
        onClick={() => {
          window.dispatchEvent(new CustomEvent("deskbot:action", { detail: { action: "wave" } }));
          window.dispatchEvent(new CustomEvent("deskbot:chat", { detail: { open: true } }));
        }}
        data-cursor-label="AI ASSISTANT"
        data-cursor-meta="CLICK TO CHAT · DANCE · BACKFLIP"
        data-cursor-status="AI LIVE"
        className="pointer-events-auto w-24 h-36 2xl:w-32 2xl:h-44 rounded-2xl bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B]"
      />
    </div>
  );
}
