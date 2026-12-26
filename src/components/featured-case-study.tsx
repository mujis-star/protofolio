"use client";

import { motion } from "framer-motion";
import { Sparkles, ArrowUpRight, CheckCircle2, ShieldAlert, BookOpen, Layers } from "lucide-react";

export function FeaturedCaseStudy() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.8 }}
      className="mb-16 rounded-2xl bg-[#191B20] border border-[#252830] p-6 sm:p-9 relative overflow-hidden"
    >
      {/* Top Banner Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-5 border-b border-[#252830] relative z-10">
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-full bg-[#101114] text-[#B7E34B] border border-[#B7E34B]/30 text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Flagship Case Study
          </span>
          <span className="text-xs font-mono text-[#949AA8]">Next.js • Firebase • Full Stack</span>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="https://github.com/mujis-star/itqan-friends"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2.5 rounded-full border border-[#252830] bg-[#101114] hover:border-[#3a404d] hover:text-[#F2F4F8] transition-colors text-[#949AA8]"
            title="GitHub Repository"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
          </a>
          <a
            href="https://itqan-friends.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-full bg-[#B7E34B] hover:bg-[#c5ec63] text-[#101114] font-bold text-xs flex items-center gap-2 transition-colors"
          >
            Live Demo <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Title & Tagline */}
      <div className="mb-8 relative z-10">
        <h3 className="text-3xl sm:text-4xl font-bold text-[#F2F4F8] tracking-tight mb-3">
          ITQAN Friends Portal
        </h3>
        <p className="text-base text-[#949AA8] max-w-2xl">
          A scalable community management platform with secure authentication, admin controls, and cloud-synced PDF archiving.
        </p>
      </div>

      {/* Architecture Diagram */}
      <div className="mb-8 p-5 rounded-xl bg-[#101114] border border-[#252830] relative z-10">
        <h4 className="text-xs font-bold text-[#F2F4F8] uppercase tracking-wider font-mono mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#B7E34B]" /> Architecture
        </h4>
        <div className="font-mono text-xs sm:text-sm text-[#cbd0dc] flex flex-col gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="bg-[#191B20] px-3 py-1 rounded-md border border-[#252830]">Next.js Client</span>
            <span className="text-[#949AA8]">→</span>
            <span className="bg-[#191B20] px-3 py-1 rounded-md border border-[#252830]">Firebase Auth</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap ml-6 border-l border-[#252830] pl-4 py-1.5">
            <span className="text-[#949AA8]">↳</span>
            <span className="bg-[#191B20] px-3 py-1 rounded-md border border-[#252830]">Firestore DB</span>
            <span className="text-[#949AA8]">↔</span>
            <span className="bg-[#191B20] px-3 py-1 rounded-md border border-[#252830] text-[#35C982]">Google Drive API</span>
          </div>
          <div className="flex items-center gap-3 ml-12 border-l border-[#252830] pl-4 py-1.5">
            <span className="text-[#949AA8]">↳</span>
            <span className="bg-[#191B20] px-3 py-1 rounded-md border border-[#252830] text-[#B7E34B]">Admin Dashboard</span>
          </div>
        </div>
        <p className="text-xs sm:text-sm text-[#949AA8] mt-5 leading-relaxed">
          Authentication is managed through Firebase Authentication. User metadata and role permissions are stored in Firestore, while PDFs and large media assets are uploaded to Google Drive to reduce storage costs and avoid Firebase Storage limitations. This architecture keeps authentication, metadata, and file storage separated for easier maintenance and scalability.
        </p>
      </div>

      {/* Case Study Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
        <div className="p-5 rounded-xl bg-[#101114] border border-[#252830]">
          <div className="w-9 h-9 rounded-lg bg-[#191B20] border border-[#252830] text-[#949AA8] flex items-center justify-center mb-3">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <h4 className="text-xs font-bold text-[#F2F4F8] uppercase tracking-wider font-mono mb-2">01. Problem</h4>
          <p className="text-xs text-[#949AA8] leading-relaxed">
            The community lacked a centralized, secure platform to share resources, manage members, and host a digital PDF library.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#101114] border border-[#252830]">
          <div className="w-9 h-9 rounded-lg bg-[#191B20] border border-[#252830] text-[#949AA8] flex items-center justify-center mb-3">
            <BookOpen className="w-4 h-4" />
          </div>
          <h4 className="text-xs font-bold text-[#F2F4F8] uppercase tracking-wider font-mono mb-2">02. Research</h4>
          <p className="text-xs text-[#949AA8] leading-relaxed">
            Evaluated scalable storage solutions and authentication providers, prioritizing security, minimal latency, and developer velocity.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#101114] border border-[#252830]">
          <div className="w-9 h-9 rounded-lg bg-[#191B20] border border-[#252830] text-[#949AA8] flex items-center justify-center mb-3">
            <Layers className="w-4 h-4" />
          </div>
          <h4 className="text-xs font-bold text-[#F2F4F8] uppercase tracking-wider font-mono mb-2">03. Challenges</h4>
          <p className="text-xs text-[#949AA8] leading-relaxed">
            Designing role-based access control (RBAC) securely on the client-side while managing seamless Google Drive API limits.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#101114] border border-[#35C982]/30">
          <div className="w-9 h-9 rounded-lg bg-[#35C982]/10 border border-[#35C982]/25 text-[#35C982] flex items-center justify-center mb-3">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <h4 className="text-xs font-bold text-[#F2F4F8] uppercase tracking-wider font-mono mb-2">04. Results</h4>
          <ul className="text-xs text-[#cbd0dc] space-y-1 font-mono">
            <li>Sub-1s page loads</li>
            <li>Secure admin controls</li>
            <li>Automated PDF syncing</li>
          </ul>
        </div>
      </div>
    </motion.div>
  );
}
