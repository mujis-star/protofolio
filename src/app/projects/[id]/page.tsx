"use client";

import { useContent, useContentLoading, Project } from "@/context/content-context";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ExternalLink, Code2, CheckCircle2, Activity, LayoutTemplate, Shield, Zap } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function ProjectCaseStudy() {
  const params = useParams();
  const data = useContent();
  const isLoading = useContentLoading();
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    if (!isLoading && data.projects) {
      const found = data.projects.find((p) => p.id === params.id);
      setProject((found as unknown as Project) || null);
    }
  }, [isLoading, data, params.id]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center pt-20">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-cyan-400 font-mono text-sm tracking-widest">sys.load_project_data</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center pt-20 px-6">
        <h1 className="text-4xl font-black text-white mb-4">404</h1>
        <p className="text-neutral-400 mb-8 max-w-md">The case study you are looking for does not exist or has been moved.</p>
        <Link href="/#projects" className="px-6 py-3 bg-blue-600 text-white rounded-full font-medium hover:bg-blue-500 transition-colors">
          Return to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-32">
      {/* Dynamic Background */}
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div className="absolute top-0 left-1/4 w-[800px] h-[800px] bg-blue-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="container mx-auto px-6 max-w-4xl relative z-10">
        
        {/* Navigation */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="mb-10 flex items-center justify-between gap-4">
          <Link href="/#projects" className="inline-flex items-center gap-2 text-sm font-mono text-[#949AA8] hover:text-[#B7E34B] transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Projects
          </Link>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#35C982]">
            Case Study
          </span>
        </motion.div>

        {/* Header section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-12">
          <div className="flex items-center gap-3 mb-5">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#B7E34B] font-mono">{project.category}</span>
            <span className="text-[#3a404d]">•</span>
            <span className="text-xs font-mono text-[#949AA8]">{project.role || "Systems & Full-Stack Builder"}</span>
          </div>
          <h1 className="text-[clamp(2.2rem,5vw,3.75rem)] font-black text-[#F2F4F8] mb-5 tracking-tight leading-[1.08]">
            {project.title}
          </h1>
          <p className="text-lg md:text-xl text-[#b3b9c6] font-normal leading-relaxed max-w-3xl">
            {project.overview || project.description}
          </p>
        </motion.div>

        {/* Evidence-First Flow Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-10 text-[10px] font-mono uppercase tracking-[0.14em]">
          {[
            "01 / Problem",
            "02 / Build",
            "03 / Architecture",
            "04 / Outcome",
          ].map((step) => (
            <div key={step} className="px-3 py-2 rounded-lg glass-inset border border-white/[0.08] text-[#cbd0dc] text-center">
              {step}
            </div>
          ))}
        </div>

        {/* Hero Image */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} 
          animate={{ opacity: 1, scale: 1 }} 
          transition={{ delay: 0.2, type: "spring" }}
          className="relative aspect-[16/9] md:aspect-[21/9] w-full rounded-3xl overflow-hidden bg-neutral-900 border border-white/10 mb-16 shadow-[0_0_50px_rgba(0,0,0,0.5)]"
        >
          <img src={project.image} alt={project.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-transparent to-transparent opacity-60" />
        </motion.div>

        {/* Metrics HUD */}
        {project.performance && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
              <Zap className="w-6 h-6 text-yellow-400 mb-3" />
              <span className="text-3xl font-black text-white mb-1">{project.performance.lighthouse}</span>
              <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">Performance</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
              <CheckCircle2 className="w-6 h-6 text-green-400 mb-3" />
              <span className="text-3xl font-black text-white mb-1">{project.performance.accessibility}</span>
              <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">Accessibility</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
              <LayoutTemplate className="w-6 h-6 text-blue-400 mb-3" />
              <span className="text-3xl font-black text-white mb-1">{project.performance.bestPractices}</span>
              <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">Best Practices</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
              <Shield className="w-6 h-6 text-purple-400 mb-3" />
              <span className="text-3xl font-black text-white mb-1">{project.performance.seo}</span>
              <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">SEO</span>
            </div>
          </motion.div>
        )}

        {/* Links & Tech Stack */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 py-7 border-y border-[#252830] mb-14">
          <div className="flex flex-wrap gap-2">
            {project.techStack.map(tech => (
              <span key={tech} className="px-3 py-1 text-xs font-mono bg-[#B7E34B]/10 text-[#B7E34B] border border-[#B7E34B]/25 rounded-full">
                {tech}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            {project.github && (
              <a href={project.github} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#191B20] hover:bg-[#22252c] border border-[#252830] text-[#F2F4F8] text-sm font-medium transition-colors">
                <Code2 className="w-4 h-4" /> Source
              </a>
            )}
            {project.link && (
              <a href={project.link} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B7E34B] hover:bg-[#c5ec63] text-[#101114] text-sm font-bold transition-colors">
                Live Demo <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </motion.div>

        {/* Deep Dive Content */}
        <div className="space-y-12 text-neutral-300 text-lg leading-relaxed">
          {project.problem && (
            <motion.section 
              initial={{ opacity: 0, y: 20 }} 
              whileInView={{ opacity: 1, y: 0 }} 
              viewport={{ once: true }}
              className="p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md"
            >
              <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400" /> 01. Context & Challenge
              </h2>
              <p className="text-base text-neutral-300 leading-relaxed">{project.problem}</p>
            </motion.section>
          )}

          {project.solution && (
            <motion.section 
              initial={{ opacity: 0, y: 20 }} 
              whileInView={{ opacity: 1, y: 0 }} 
              viewport={{ once: true }}
              className="p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md"
            >
              <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> 02. Engineering Implementation
              </h2>
              <p className="text-base text-neutral-300 leading-relaxed">{project.solution}</p>
            </motion.section>
          )}

          {project.architecture && (
            <motion.section 
              initial={{ opacity: 0, y: 20 }} 
              whileInView={{ opacity: 1, y: 0 }} 
              viewport={{ once: true }}
              className="p-8 rounded-3xl bg-white/5 border border-blue-500/20 backdrop-blur-md relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 px-4 py-1 rounded-bl-xl bg-blue-500/10 border-l border-b border-blue-500/20 text-[10px] font-mono uppercase text-blue-400 font-bold">
                System Topology
              </div>
              <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400" /> 03. Architecture & Decisions
              </h2>
              <p className="text-base text-neutral-300 leading-relaxed mb-4">{project.architecture}</p>
            </motion.section>
          )}

          {project.challenges && (
            <motion.section 
              initial={{ opacity: 0, y: 20 }} 
              whileInView={{ opacity: 1, y: 0 }} 
              viewport={{ once: true }}
              className="p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md"
            >
              <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> 04. Technical Obstacles & Resolutions
              </h2>
              <p className="text-base text-neutral-300 leading-relaxed">{project.challenges}</p>
            </motion.section>
          )}

          {project.outcome && (
            <motion.section 
              initial={{ opacity: 0, y: 20 }} 
              whileInView={{ opacity: 1, y: 0 }} 
              viewport={{ once: true }}
              className="p-8 rounded-3xl bg-emerald-500/5 border border-emerald-500/20 backdrop-blur-md"
            >
              <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> 05. Verified Results & Production Impact
              </h2>
              <p className="text-base text-emerald-200/90 leading-relaxed font-mono">{project.outcome}</p>
            </motion.section>
          )}

          {project.lessonsLearned && (
            <motion.section 
              initial={{ opacity: 0, y: 20 }} 
              whileInView={{ opacity: 1, y: 0 }} 
              viewport={{ once: true }}
              className="p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md"
            >
              <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> 06. Key Takeaways & Competencies Gained
              </h2>
              <p className="text-base text-neutral-300 leading-relaxed">{project.lessonsLearned}</p>
            </motion.section>
          )}
        </div>

        {/* Recruiter-First Case Study Footer CTA */}
        <div className="mt-16 p-6 sm:p-8 rounded-2xl glass-card border border-[#B7E34B]/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#35C982] mb-1">Next Step</p>
            <h3 className="text-lg font-bold text-[#F2F4F8]">Want to build or deploy something like this?</h3>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/#projects" className="px-5 py-2.5 rounded-full border border-[#252830] bg-[#191B20] text-xs font-mono font-semibold text-[#cbd0dc] hover:text-[#F2F4F8] transition-colors">
              All Projects
            </Link>
            <Link href="/#contact" className="px-5 py-2.5 rounded-full bg-[#B7E34B] text-xs font-mono font-bold text-[#101114] hover:bg-[#c5ec63] transition-colors">
              Contact Me
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
