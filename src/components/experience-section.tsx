"use client";

import { motion } from "framer-motion";
import { useContent } from "@/context/content-context";

export function ExperienceSection() {
  const data = useContent();
  return (
    <section id="experience" className="py-24 md:py-32 relative overflow-hidden bg-transparent">
      <div className="container mx-auto px-6 max-w-4xl relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16 md:mb-24"
        >
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#B7E34B] mb-2">
            05 / Career & Platforms
          </p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4 text-[#F2F4F8]">
            Experience & <span className="text-[#B7E34B]">Platforms.</span>
          </h2>
          <p className="text-lg text-[#949AA8]">
            A timeline of my professional journey.
          </p>
        </motion.div>

        {/* Timeline */}
        <div className="relative border-l border-[#B7E34B]/30 ml-3 md:ml-0 md:pl-0 mb-24">
          {data.experience.map((exp, index) => (
            <motion.div
              key={exp.company}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, delay: index * 0.2 }}
              className="relative pl-8 md:pl-0 mb-12 last:mb-0"
            >
              {/* Timeline Dot */}
              <div className="absolute left-[-5px] md:left-1/2 md:-translate-x-1/2 top-1.5 w-2.5 h-2.5 rounded-full bg-[#B7E34B] ring-4 ring-[#101114] z-10" />
              
              <div className={`md:w-1/2 flex ${index % 2 === 0 ? "md:pr-12 md:justify-end" : "md:pl-12 md:justify-start md:ml-auto"}`}>
                <div
                  data-cursor-target=""
                  data-cursor-label={exp.role}
                  data-cursor-meta={`${exp.company} · ${exp.period}`}
                  data-cursor-status="ROLE"
                  className="glass-card p-6 sm:p-7 rounded-2xl w-full text-left"
                >
                  <span className="inline-block px-3 py-1 mb-3 text-xs font-mono font-semibold text-[#B7E34B] bg-[#101114] border border-[#252830] rounded-full">
                    {exp.period}
                  </span>
                  <h3 className="text-lg font-bold mb-1 text-[#F2F4F8]">{exp.role}</h3>
                  <h4 className="text-sm font-mono text-[#35C982] mb-3">{exp.company}</h4>
                  <p className="text-sm text-[#949AA8] leading-relaxed">
                    {exp.description}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Client Logos Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="pt-14 border-t border-[#252830] relative"
        >
          <p className="text-center text-xs font-mono font-semibold text-[#949AA8] uppercase tracking-widest mb-8">
            Core Platforms & Environments Administered
          </p>
          
          <div className="relative w-full overflow-hidden flex justify-center">
            <div className="absolute top-0 bottom-0 left-0 w-24 bg-gradient-to-r from-[#101114] to-transparent z-10" />
            <div className="absolute top-0 bottom-0 right-0 w-24 bg-gradient-to-l from-[#101114] to-transparent z-10" />
            
            <div className="flex flex-wrap justify-center gap-8 md:gap-14 opacity-70 hover:opacity-100 transition-opacity duration-300">
              {data.clients.slice(0, 5).map((client, i) => (
                <div key={i} className="flex items-center justify-center transition-colors duration-200">
                  <span className="text-xl md:text-2xl font-bold tracking-tight text-[#949AA8] hover:text-[#B7E34B] transition-colors">
                    {client.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
