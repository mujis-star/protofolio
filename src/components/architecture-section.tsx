"use client";

import { motion } from "framer-motion";
import { Server, Database, Layers, Flame, Cpu, Globe } from "lucide-react";

export function ArchitectureSection() {
  const techChoices = [
    {
      title: "Next.js App Router",
      description: "Leveraging React Server Components (RSC) to ship less JavaScript to the client, resulting in near-instant page loads and optimal SEO.",
      icon: Globe,
      color: "text-[#B7E34B] bg-[#101114] border-[#252830]"
    },
    {
      title: "Firebase & Firestore",
      description: "NoSQL database paired with context providers for dynamic content management. Bypasses static build times for real-time updates.",
      icon: Database,
      color: "text-[#35C982] bg-[#101114] border-[#252830]"
    },
    {
      title: "Framer Motion",
      description: "Hardware-accelerated layout transitions and scroll-linked animations that maintain a steady 60 FPS without layout thrashing.",
      icon: Layers,
      color: "text-[#B7E34B] bg-[#101114] border-[#252830]"
    },
    {
      title: "Resend API",
      description: "Serverless email infrastructure integrated via Next.js Route Handlers (API routes) to securely manage the contact form.",
      icon: Flame,
      color: "text-[#35C982] bg-[#101114] border-[#252830]"
    }
  ];

  return (
    <section className="py-24 md:py-32 relative overflow-hidden bg-transparent" id="architecture" aria-label="Portfolio Architecture">
      <div className="container mx-auto px-6 max-w-5xl relative z-10">
        
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#191B20] border border-[#252830] text-xs font-mono text-[#949AA8] mb-4">
            <Cpu className="w-3 h-3 text-[#B7E34B]" />
            Under The Hood
          </div>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4 text-[#F2F4F8]">
            How I Built <span className="text-[#B7E34B]">This.</span>
          </h2>
          <p className="text-lg text-[#949AA8] max-w-xl mx-auto">
            This portfolio isn't just a static site. It's a full-stack application built to demonstrate performance, accessibility, and modern engineering practices.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {techChoices.map((tech, index) => {
            const Icon = tech.icon;
            return (
              <motion.div
                key={tech.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                data-cursor-target=""
                data-cursor-label={tech.title}
                data-cursor-meta="PORTFOLIO ARCHITECTURE MODULE"
                data-cursor-status="ACTIVE"
                className="p-7 rounded-2xl glass-card flex flex-col justify-center"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center border mb-5 ${tech.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#F2F4F8] mb-2">
                  {tech.title}
                </h3>
                <p className="text-sm text-[#949AA8] leading-relaxed font-sans">
                  {tech.description}
                </p>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
