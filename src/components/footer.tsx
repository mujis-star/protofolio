"use client";

import { ArrowUp } from "lucide-react";
import { useContent } from "@/context/content-context";
import { smoothScrollTo } from "@/components/smooth-scroll";

export function Footer() {
  const data = useContent();
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-[#252830] bg-[#14161a]/90 backdrop-blur-md">
      <div className="container mx-auto px-6 pt-10 pb-24 sm:pb-28 flex flex-col md:flex-row justify-between items-center gap-6 text-xs font-mono text-[#949AA8]">
        <div className="flex flex-col items-center md:items-start gap-1.5">
          <div className="flex flex-wrap items-center gap-2 justify-center md:justify-start">
            <span className="font-bold text-[#F2F4F8]">{data.personal.name}</span>
            <span className="text-[#3a404d]">/</span>
            <span>{data.personal.role}</span>
          </div>
          <p className="text-[11px] font-sans text-[#7c8392]">
            Systems, networks, software &amp; AI workflows built with intention.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
          <a
            href={`mailto:${data.personal.email}`}
            className="hover:text-[#B7E34B] transition-colors"
          >
            Email
          </a>
          <span className="text-[#3a404d]">•</span>
          <a
            href={data.personal.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#B7E34B] transition-colors"
          >
            GitHub
          </a>
          <span className="text-[#3a404d]">•</span>
          <a
            href={data.personal.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#B7E34B] transition-colors"
          >
            LinkedIn
          </a>
          <span className="text-[#3a404d]">•</span>
          <a href="/resume.pdf" download className="hover:text-[#B7E34B] transition-colors">
            Resume
          </a>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-[#7c8392]">© {year} MUJEEB</span>
          <button
            type="button"
            onClick={() => smoothScrollTo("top")}
            aria-label="Back to top"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#252830] bg-[#191B20] text-[10px] uppercase tracking-wider text-[#cbd0dc] hover:border-[#B7E34B]/50 hover:text-[#B7E34B] transition-colors cursor-pointer"
          >
            <ArrowUp className="w-3 h-3" />
            <span>Top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
