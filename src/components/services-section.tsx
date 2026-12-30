"use client";

import { motion } from "framer-motion";
import { Code2, Bot, Users, Layout } from "lucide-react";

export function ServicesSection() {
  const buildItems = [
    {
      title: "Web Applications",
      description: "High-performance React & Next.js applications engineered for speed, clean state, and accessibility.",
      icon: Code2,
      tag: "Next.js • React • TypeScript",
    },
    {
      title: "AI Tools & Interfaces",
      description: "Real-time AI document assistants, OpenAI GPT-4 API pipelines, and vector database search tools.",
      icon: Bot,
      tag: "OpenAI API • Vector DB • LLMs",
    },
    {
      title: "Community Platforms",
      description: "Accessible, mobile-responsive web portals designed to connect communities with media assets.",
      icon: Users,
      tag: "Vercel • HTML5/CSS3 • Responsive UI",
    },
    {
      title: "UI Systems & Motion",
      description: "Custom design token systems, fluid Framer Motion transitions, and interactive visual HUDs.",
      icon: Layout,
      tag: "Framer Motion • Tailwind • Figma",
    },
  ];

  return (
    <section id="services" className="py-24 md:py-32 relative overflow-hidden bg-transparent" aria-label="What I Build">
      <div className="container mx-auto px-6 max-w-5xl relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#191B20] border border-[#252830] text-xs font-mono text-[#B7E34B] mb-4">
            Product Capabilities
          </div>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4 text-[#F2F4F8]">
            What I <span className="text-[#B7E34B]">Build.</span>
          </h2>
          <p className="text-lg text-[#949AA8] max-w-2xl mx-auto">
            Focusing on digital applications that combine UI design excellence with scalable frontend code.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {buildItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                data-cursor-target=""
                data-cursor-label={item.title}
                data-cursor-meta={item.tag}
                data-cursor-status="MODULE"
                className="group p-6 rounded-2xl glass-card relative flex flex-col justify-between overflow-hidden"
              >
                <div className="pointer-events-none absolute -top-12 -right-12 w-28 h-28 rounded-full bg-[#B7E34B]/[0.05] blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative z-10">
                  <div className="w-11 h-11 rounded-xl glass-inset flex items-center justify-center mb-6 text-[#B7E34B]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#F2F4F8] mb-2.5 group-hover:text-[#B7E34B] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#949AA8] leading-relaxed font-sans mb-6">
                    {item.description}
                  </p>
                </div>

                <div className="relative z-10 pt-4 border-t border-white/[0.08]">
                  <span className="text-[10px] font-mono text-[#7c8392] uppercase tracking-wider">
                    {item.tag}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
