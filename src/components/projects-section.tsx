"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useContent } from "@/context/content-context";
import { ArrowUpRight, ArrowRight, AlertCircle } from "lucide-react";
import Link from "next/link";
import { FeaturedCaseStudy } from "./featured-case-study";

export function ProjectsSection() {
  const data = useContent();
  const [activeFilter, setActiveFilter] = useState("All");

  const filterCategories = ["All", "Web Deployment", "Systems & Storage", "Networking & Identity", "Automation"];

  const filteredProjects = data.projects.filter((project: any) => {
    if (activeFilter === "All") return true;
    if (activeFilter === "Web Deployment") {
      return ["Next.js", "Firebase", "Vercel", "Web"].some(k => 
        project.category?.includes("Web") || project.tags?.includes(k)
      );
    }
    if (activeFilter === "Systems & Storage") {
      return ["FOG Server", "LVM", "NFS", "Proxmox", "Linux"].some(k => 
        project.category?.includes("Storage") || project.category?.includes("Systems") || project.tags?.includes(k)
      );
    }
    if (activeFilter === "Networking & Identity") {
      return ["pfSense", "RADIUS", "Samba AD", "Networking"].some(k => 
        project.category?.includes("Network") || project.tags?.includes(k)
      );
    }
    if (activeFilter === "Automation") {
      return ["Windows Batch", "Veyon", "Automation", "Scripting"].some(k => 
        project.category?.includes("Automation") || project.tags?.includes(k)
      );
    }
    if (project.tags && Array.isArray(project.tags)) {
      return project.tags.includes(activeFilter);
    }
    return project.category.toLowerCase().includes(activeFilter.toLowerCase());
  });

  return (
    <section id="projects" className="py-24 md:py-32 relative overflow-hidden bg-transparent">
      <div className="container mx-auto px-6 relative z-10">
        
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-8"
        >
          <div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4 text-[#F2F4F8]">
              Featured <span className="text-[#B7E34B]">Projects.</span>
            </h2>
            <p className="text-lg text-[#949AA8] max-w-xl">
              Real-world lab infrastructure, network deployments, unattended automation scripts, and production web portals.
            </p>
          </div>

          {/* Filter Chips */}
          <div className="flex flex-wrap gap-2">
            {filterCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveFilter(cat)}
                className={`px-4 py-2 min-h-[40px] flex items-center justify-center rounded-full text-xs font-mono font-semibold transition-all duration-200 cursor-pointer border ${
                  activeFilter === cat
                    ? "bg-[#B7E34B] text-[#101114] border-[#B7E34B]"
                    : "bg-[#191B20] border-[#252830] text-[#949AA8] hover:text-[#F2F4F8] hover:border-[#343944]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Technical Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="flex flex-wrap items-center justify-between md:justify-start gap-8 mb-12 p-6 md:px-10 rounded-2xl glass-card"
        >
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-[#F2F4F8]">30+</span>
            <span className="text-xs font-mono text-[#949AA8] uppercase tracking-wider">Workstations Managed</span>
          </div>
          <div className="w-px h-10 bg-[#252830] hidden md:block" />
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-[#F2F4F8]">Gigabit</span>
            <span className="text-xs font-mono text-[#949AA8] uppercase tracking-wider">PXE / FOG Deployments</span>
          </div>
          <div className="w-px h-10 bg-[#252830] hidden md:block" />
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-[#35C982]">Zero-Touch</span>
            <span className="text-xs font-mono text-[#949AA8] uppercase tracking-wider">Silent Automation</span>
          </div>
          <div className="w-px h-10 bg-[#252830] hidden md:block" />
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-[#B7E34B]">Production</span>
            <span className="text-xs font-mono text-[#949AA8] uppercase tracking-wider">Vercel & Next.js Deployed</span>
          </div>
        </motion.div>

        {/* Featured Flagship Case Study */}
        <FeaturedCaseStudy />

        {/* Featured Projects Grid */}
        <AnimatePresence mode="wait">
          <motion.div 
            key={activeFilter}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12"
          >
            {filteredProjects.map((project: any, index: number) => (
              <motion.div
                key={project.id || index}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                data-cursor-target=""
                data-cursor-label={project.title}
                data-cursor-meta={`${project.category} · ${(project.techStack || []).slice(0, 3).join(" / ")}`}
                data-cursor-status={project.link ? "LIVE" : "BUILD"}
                className="group relative flex flex-col justify-between p-6 sm:p-7 rounded-2xl glass-card"
              >
                <div>
                  {/* Image Banner */}
                  <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-[#101114] border border-[#252830] mb-6">
                    <img 
                      src={project.image} 
                      alt={project.title} 
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />
                    
                    {/* Hover Overlay Button */}
                    <Link 
                      href={`/projects/${project.id}`}
                      className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#101114]/70 backdrop-blur-xs cursor-pointer z-10"
                    >
                      <span className="px-5 py-2.5 rounded-full bg-[#B7E34B] text-[#101114] font-bold text-xs flex items-center gap-2">
                        View Case Study <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  </div>
                  
                  {/* Header Meta */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#B7E34B]/10 text-[#B7E34B] border border-[#B7E34B]/25 font-bold">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B7E34B] font-mono">{project.category}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#35C982]/10 text-[#35C982] border border-[#35C982]/25">
                        Case Study
                      </span>
                      {project.link && (
                        <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#B7E34B]/10 text-[#B7E34B] border border-[#B7E34B]/25">
                          Live
                        </span>
                      )}
                      {project.github && (
                        <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#101114] text-[#949AA8] border border-[#252830]">
                          Source
                        </span>
                      )}
                    </div>
                  </div>

                  <Link href={`/projects/${project.id}`} className="inline-flex items-center gap-1.5 hover:text-[#B7E34B] transition-colors">
                    <h3 className="text-xl font-bold text-[#F2F4F8] mb-3 tracking-tight group-hover:text-[#B7E34B] transition-colors">
                      {project.title}
                    </h3>
                  </Link>

                  {/* Problem & Solution Breakdown */}
                  <p className="text-[#949AA8] leading-relaxed text-sm whitespace-pre-line mb-4 font-sans">
                    {project.description}
                  </p>

                  {/* Challenges Section */}
                  {project.challenges && (
                    <div className="p-3.5 rounded-xl glass-inset mb-6 text-xs text-[#949AA8] flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-[#35C982] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-[#F2F4F8] font-mono uppercase tracking-wider block text-[10px] mb-0.5">Engineering Challenge Solved</strong>
                        {project.challenges}
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Footer Actions & Tech Tags */}
                <div className="pt-4 border-t border-[#252830] flex items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-1.5">
                    {project.techStack.map((tech: string) => (
                      <span key={tech} className="px-2.5 py-1 rounded-md bg-[#101114] border border-[#252830] text-[10px] font-mono text-[#949AA8]">
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {project.github && (
                      <a
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-full border border-[#252830] bg-[#101114] hover:border-[#3a404d] hover:text-[#F2F4F8] transition-colors text-[#949AA8]"
                        title="View Source Code on GitHub"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                        </svg>
                      </a>
                    )}
                    {project.link && (
                      <a
                        href={project.link}
                        target={project.link.startsWith("http") ? "_blank" : undefined}
                        rel={project.link.startsWith("http") ? "noopener noreferrer" : undefined}
                        className="p-2 rounded-full border border-[#B7E34B]/40 bg-[#B7E34B]/10 text-[#B7E34B] hover:bg-[#B7E34B] hover:text-[#101114] transition-all group-hover:translate-x-[2px]"
                        title="Open Live Application"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>

      </div>
    </section>
  );
}
