"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useContent } from "@/context/content-context";
import { CheckCircle2 } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export function AboutSection() {
  const data = useContent();
  const imageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!imageRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(imageRef.current, {
        yPercent: 20,
        ease: "none",
        scrollTrigger: {
          trigger: imageRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <section id="about" className="py-24 md:py-32 relative overflow-hidden bg-transparent">
      <div className="container mx-auto px-6 max-w-5xl relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-24 items-center"
        >
          <div className="flex flex-col gap-6">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#B7E34B] -mb-3">
              01 / About the Builder
            </p>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter text-[#F2F4F8]">
              About <span className="text-[#B7E34B]">Me.</span>
            </h2>
            {data.about?.paragraphs && data.about.paragraphs.length > 0 ? (
              data.about.paragraphs.map((paragraph, index) => (
                <p key={index} className="text-lg text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {paragraph}
                </p>
              ))
            ) : (
              <>
                <p className="text-lg text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  I'm {data.personal.name}. I combine frontend engineering, UI design, and system knowledge to build complete digital experiences—from UI mockups to deployment.
                </p>
                <p className="text-lg text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Based in {data.personal.location}, I specialize in building performant web applications with modern technologies like React, Next.js, and AI API integrations.
                </p>
              </>
            )}

            {data.about?.engineeringPrinciples && (
              <div className="mt-6 p-6 rounded-2xl glass-card">
                <h3 className="text-xs font-semibold text-[#F2F4F8] uppercase tracking-wider font-mono mb-4">
                  Engineering Principles
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.about.engineeringPrinciples.map((principle, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm text-[#b3b9c6] font-medium">
                      <CheckCircle2 className="w-4 h-4 text-[#35C982] shrink-0" />
                      {principle.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {/* Building Philosophy Strip */}
            <div className="mt-2 p-4 rounded-xl glass-inset border border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.14em]">
              <span className="text-[#7c8392]">Philosophy</span>
              <div className="flex flex-wrap items-center gap-2 text-[#cbd0dc]">
                <span className="text-[#B7E34B]">Understand</span>
                <span className="text-[#3a404d]">→</span>
                <span>Architect</span>
                <span className="text-[#3a404d]">→</span>
                <span>Implement</span>
                <span className="text-[#3a404d]">→</span>
                <span className="text-[#35C982]">Validate</span>
              </div>
            </div>

            {/* Quick Resume Preview */}
            <div className="mt-4 p-5 rounded-2xl glass-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-semibold text-[#F2F4F8] mb-1">Résumé Preview</h4>
                <div className="flex flex-wrap gap-2 text-xs font-mono text-[#949AA8]">
                  <span>Experience</span>
                  <span>•</span>
                  <span>Education</span>
                  <span>•</span>
                  <span>Skills</span>
                </div>
              </div>
              <a 
                href="/resume.pdf" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="px-5 py-2.5 rounded-full bg-[#B7E34B] hover:bg-[#c5ec63] text-[#101114] font-bold text-xs transition-colors whitespace-nowrap"
              >
                Download PDF
              </a>
            </div>
          </div>
          
          <div
            ref={imageRef}
            data-cursor-target=""
            data-cursor-label="MUJEEB RAHMAN"
            data-cursor-meta="KANNUR, IN · PORTRAIT OFFLINE"
            data-cursor-status="ID"
            className="relative aspect-square md:aspect-[4/5] rounded-2xl overflow-hidden glass-card flex items-center justify-center group"
          >
            {/* Profile image temporarily turned off — swap false -> true to re-enable */}
            {false ? (
              <img 
                src="/profile.jpg?v=2" 
                alt="Mujeeb Rahman — Systems, Network & Full-Stack Builder" 
                className="absolute inset-0 w-full h-full object-cover object-[50%_25%] filter brightness-[1.02] contrast-[1.05] group-hover:scale-105 transition-transform duration-700 ease-out"
              />
            ) : (
              <div className="relative z-10 flex flex-col items-center justify-center text-center px-6">
                <div className="w-24 h-24 rounded-2xl border border-[#B7E34B]/35 bg-[#101114]/90 flex items-center justify-center mb-5 shadow-[0_0_32px_rgba(183,227,75,0.12)]">
                  <span className="text-4xl font-black tracking-tighter text-[#B7E34B]">M.</span>
                </div>
                <p className="text-sm font-mono uppercase tracking-[0.22em] text-[#F2F4F8] font-bold">
                  Mujeeb Rahman
                </p>
                <p className="text-[11px] font-mono text-[#35C982] mt-1.5 tracking-wider">
                  mujis-star · Kannur, IN
                </p>
                <div className="mt-5 inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#252830] bg-[#101114]/80 text-[10px] font-mono text-[#949AA8] uppercase tracking-widest">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#35C982]" />
                  Portrait Offline
                </div>
              </div>
            )}
            {/* Subtle grid & vignette backdrop */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(183,227,75,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(183,227,75,0.035)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
            <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-3xl pointer-events-none" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
