"use client";

import { motion } from "framer-motion";
import { useContent } from "@/context/content-context";
import { SpotlightCard } from "@/components/spotlight-card";

export function TechStack() {
  const data = useContent();
  return (
    <section id="skills" className="py-24 md:py-32 relative overflow-hidden bg-transparent">
      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="mb-16 md:mb-24 flex flex-col md:flex-row md:items-center justify-between gap-8"
        >
          <div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4 text-[#F2F4F8]">
              Tech <span className="text-[#B7E34B]">Stack.</span>
            </h2>
            <p className="text-lg text-[#949AA8] max-w-xl">
              The tools and technologies I use to build high-performance, accessible, and stunning digital experiences.
            </p>
          </div>
          
          <div className="hidden md:flex relative w-56 h-16 items-center justify-center rounded-xl glass-card">
            <div className="flex gap-3 items-center z-10">
              <span className="w-2.5 h-2.5 rounded-full bg-[#35C982]" />
              <span className="font-mono text-xs tracking-widest uppercase text-[#cbd0dc]">System Ready</span>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {data.skills.map((skillGroup, groupIndex) => (
            <motion.div
              key={skillGroup.category}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, delay: groupIndex * 0.2 }}
              data-cursor-target=""
              data-cursor-label={skillGroup.category}
              data-cursor-meta={`${skillGroup.items.length} TOOLS · ${skillGroup.items.slice(0, 3).join(" / ")}`}
              data-cursor-status="READY"
            >
              <SpotlightCard className="p-8 h-full">
                <h3 className="relative z-10 text-lg font-bold mb-5 text-[#F2F4F8] group-hover:text-[#B7E34B] transition-colors">
                  {skillGroup.category}
                </h3>
              <ul className="relative z-10 flex flex-col gap-3.5">
                {skillGroup.items.map((item, index) => (
                  <motion.li
                    key={item}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: groupIndex * 0.2 + index * 0.1 }}
                    className="flex items-center gap-3"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B7E34B]/80 shrink-0" />
                    <span className="text-[#b3b9c6] text-sm font-medium">{item}</span>
                  </motion.li>
                ))}
              </ul>
            </SpotlightCard>
          </motion.div>
          ))}
        </div>
        {/* Currently Exploring */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-14 p-6 md:p-8 rounded-2xl glass-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative"
        >
          <div className="relative z-10">
            <h4 className="text-xs font-mono text-[#B7E34B] uppercase tracking-widest mb-1.5 font-semibold">Currently Exploring & Learning</h4>
            <p className="text-sm text-[#949AA8]">Actively expanding my horizons in modern software architecture, intelligence, and system scaling.</p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-2">
            {["AI Agents", "Three.js & R3F", "Cloud Architecture", "System Design"].map((item) => (
              <span key={item} className="px-3 py-1.5 text-xs font-mono rounded-lg glass-inset text-[#cbd0dc] font-medium">
                {item}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
