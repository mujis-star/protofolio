"use client";

import Link from "next/link";
import { useContent } from "@/context/content-context";
import { ArrowUpRight } from "lucide-react";

export function Footer() {
  const data = useContent();
  return (
    <footer className="w-full border-t border-[#252830] bg-[#14161a]/90 backdrop-blur-md">
      <div className="container mx-auto px-6 py-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-mono text-[#949AA8]">
        <div className="flex flex-wrap items-center gap-2 justify-center md:justify-start">
          <span className="font-bold text-[#F2F4F8]">{data.personal.name}</span>
          <span className="text-[#3a404d]">/</span>
          <span>{data.personal.role}</span>
        </div>

        {/* Lighthouse Audit Performance Metrics */}
        <div className="hidden lg:flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[#191B20] border border-[#252830] text-[11px]">
          <span className="text-[#35C982] font-semibold uppercase tracking-wider font-mono">Lighthouse Verified</span>
          <span className="text-[#3a404d]">•</span>
          <span className="text-[#949AA8]">Perf 96+</span>
          <span className="text-[#3a404d]">•</span>
          <span className="text-[#949AA8]">A11y 100</span>
          <span className="text-[#3a404d]">•</span>
          <span className="text-[#949AA8]">SEO 100</span>
          <span className="text-[#3a404d]">•</span>
          <span className="text-[#949AA8]">Best Practices 100</span>
        </div>

        <div className="flex flex-col items-center md:items-end gap-1.5">
          <div className="flex flex-wrap items-center gap-3 justify-center text-[#949AA8]">
            <span>Designed & Engineered by Mujeeb Rahman</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 justify-center text-[10px] text-[#7c8392] font-sans">
            <span>Next.js</span>
            <span>•</span>
            <span>TypeScript</span>
            <span>•</span>
            <span>Tailwind CSS</span>
            <span>•</span>
            <span>Framer Motion</span>
            <span>•</span>
            <span>Firebase</span>
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span>© 2026</span>
            <span className="text-[#3a404d]">•</span>
            <a href={data.personal.github} target="_blank" rel="noopener noreferrer" className="hover:text-[#B7E34B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B] focus-visible:rounded">GitHub</a>
            <span className="text-[#3a404d]">•</span>
            <a href={data.personal.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-[#B7E34B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B] focus-visible:rounded">LinkedIn</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
