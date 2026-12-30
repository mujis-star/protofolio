"use client";

import { motion } from "framer-motion";
import { useContent } from "@/context/content-context";
import { Award, ShieldCheck, Trophy } from "lucide-react";

export function AchievementsSection() {
  const data = useContent();
  return (
    <section id="achievements" className="py-24 md:py-32 relative overflow-hidden bg-transparent">
      <div className="container mx-auto px-6 max-w-5xl relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16 md:mb-24"
        >
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#B7E34B] mb-2">
            04 / Proof &amp; Recognition
          </p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4 text-[#F2F4F8]">
            Key <span className="text-[#B7E34B]">Milestones.</span>
          </h2>
          <p className="text-lg text-[#949AA8] max-w-2xl mx-auto">
            Milestones and recognitions from my journey in tech, AI, and cybersecurity.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {data.achievements.map((achievement, index) => {
            // Pick a random icon based on index to make it look dynamic
            const Icon = index % 3 === 0 ? Trophy : index % 3 === 1 ? ShieldCheck : Award;
            
            return (
              <motion.div
                key={achievement.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8, delay: index * 0.2 }}
                data-cursor-target=""
                data-cursor-label={achievement.title}
                data-cursor-meta={`${achievement.category} · ${achievement.date}`}
                data-cursor-status="MILESTONE"
                className="group relative p-7 rounded-2xl glass-card overflow-hidden"
              >
                <div className="relative z-10">
                  <div className="w-12 h-12 rounded-xl glass-inset flex items-center justify-center mb-5">
                    <Icon className="w-6 h-6 text-[#B7E34B]" />
                  </div>
                  
                  <div className="flex items-center gap-3 mb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#35C982] font-mono">
                      {achievement.category}
                    </span>
                    <span className="text-xs font-mono text-[#7c8392]">
                      // {achievement.date}
                    </span>
                  </div>
                  
                  <h3 className="text-lg font-bold mb-2.5 text-[#F2F4F8] group-hover:text-[#B7E34B] transition-colors">
                    {achievement.title}
                  </h3>
                  <p className="text-[#949AA8] leading-relaxed text-sm">
                    {achievement.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
