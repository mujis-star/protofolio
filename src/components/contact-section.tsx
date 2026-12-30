"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Send, CheckCircle, AlertCircle, Copy, Check } from "lucide-react";
import { useContent } from "@/context/content-context";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useRouter } from "next/navigation";

export function ContactSection() {
  const data = useContent();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(data.personal.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus("idle");
    setErrorMessage("");

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const message = formData.get("message") as string;



    const formValues = {
      name: formData.get("name"),
      email,
      message,
    };

    try {
      await addDoc(collection(db, "messages"), {
        name: formValues.name,
        email: formValues.email,
        message: formValues.message,
        createdAt: serverTimestamp(),
        read: false
      });
      
      // Trigger the email notification via Resend API
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formValues),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to send email via API");
      }

      setStatus("success");
      (e.target as HTMLFormElement).reset();
    } catch (error: any) {
      console.error("Error saving message:", error);
      setStatus("error");
      setErrorMessage(error.message || "Failed to send message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-24 md:py-32 relative overflow-hidden bg-transparent">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#191B20]/40 pointer-events-none" />
      
      <div className="container mx-auto px-6 max-w-5xl relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4 text-[#F2F4F8]">
            Let's build something <span className="text-[#B7E34B]">together.</span>
          </h2>
          <p className="text-lg text-[#949AA8]">
            Reach out for freelance opportunities or just to say hi!
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8, delay: 0.2 }}
            data-cursor-target=""
            data-cursor-label="CONTACT COORDINATES"
            data-cursor-meta={`${data.personal.email} · ${data.personal.location}`}
            data-cursor-status="ONLINE"
            className="flex flex-col justify-between gap-8 p-6 sm:p-8 rounded-2xl glass-card"
          >
            <div className="relative z-10">
              <h3 className="text-2xl font-bold mb-2 text-[#F2F4F8]">Start a conversation</h3>
              <p className="text-sm text-[#949AA8] mb-4 leading-relaxed">
                Open for Full-Time Frontend / Systems Roles, Freelance Projects, and Open Source Collaboration.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#35C982]/10 border border-[#35C982]/25 text-xs font-mono text-[#35C982]">
                <span className="w-2 h-2 rounded-full bg-[#35C982]" />
                {data.personal.availabilityStatus}
              </div>
            </div>
            
            <div className="relative z-10 flex flex-col gap-5 text-sm font-mono">
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] text-[#7c8392] uppercase tracking-wider">Email</span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <a href={`mailto:${data.personal.email}`} className="text-base text-[#B7E34B] hover:text-[#c5ec63] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B] focus-visible:rounded">
                    {data.personal.email}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                    data-cursor-label={copiedEmail ? "COPIED" : "COPY EMAIL"}
                    data-cursor-meta={data.personal.email}
                    data-cursor-status={copiedEmail ? "DONE" : "COPY"}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                      copiedEmail
                        ? "border-[#35C982]/60 bg-[#35C982]/15 text-[#35C982]"
                        : "border-white/[0.12] bg-white/[0.04] text-[#cbd0dc] hover:border-[#B7E34B]/50 hover:text-[#B7E34B]"
                    }`}
                  >
                    {copiedEmail ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedEmail ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-[#7c8392] uppercase tracking-wider">Location</span>
                <span className="text-base text-[#cbd0dc]">
                  {data.personal.location}
                </span>
              </div>

              <div className="flex flex-wrap gap-4 pt-4 border-t border-[#252830]">
                <a 
                  href={data.personal.github} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-xs text-[#949AA8] hover:text-[#F2F4F8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B] focus-visible:rounded"
                >
                  GitHub
                </a>
                <span className="text-[#3a404d]">•</span>
                <a 
                  href={data.personal.linkedin} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-xs text-[#949AA8] hover:text-[#F2F4F8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B] focus-visible:rounded"
                >
                  LinkedIn
                </a>
                <span className="text-[#3a404d]">•</span>
                <a 
                  href="/resume.pdf" 
                  download 
                  className="text-xs text-[#949AA8] hover:text-[#F2F4F8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7E34B] focus-visible:rounded"
                >
                  Resume
                </a>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <form
              onSubmit={handleSubmit}
              data-cursor-target=""
              data-cursor-label="MESSAGE DISPATCH"
              data-cursor-meta="FIRESTORE + RESEND API PIPELINE"
              data-cursor-status="READY"
              className="flex flex-col gap-4 p-7 sm:p-8 rounded-2xl glass-card"
            >
              <div className="flex flex-col gap-2">
                <label htmlFor="name" className="text-xs font-mono uppercase tracking-wider text-[#949AA8] ml-0.5">Name</label>
                <input
                  required
                  id="name"
                  name="name"
                  type="text"
                  placeholder="John Doe"
                  className="h-11 px-4 rounded-xl bg-[#101114] border border-[#252830] text-[#F2F4F8] placeholder:text-[#636978] outline-none focus:border-[#B7E34B]/60 focus:ring-1 focus:ring-[#B7E34B]/40 transition-colors text-sm"
                />
              </div>
              
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-xs font-mono uppercase tracking-wider text-[#949AA8] ml-0.5">Email</label>
                <input
                  required
                  id="email"
                  name="email"
                  type="email"
                  placeholder="john@example.com"
                  className="h-11 px-4 rounded-xl bg-[#101114] border border-[#252830] text-[#F2F4F8] placeholder:text-[#636978] outline-none focus:border-[#B7E34B]/60 focus:ring-1 focus:ring-[#B7E34B]/40 transition-colors text-sm"
                />
              </div>

              <div className="flex flex-col gap-2 mb-3">
                <label htmlFor="message" className="text-xs font-mono uppercase tracking-wider text-[#949AA8] ml-0.5">Message</label>
                <textarea
                  required
                  id="message"
                  name="message"
                  rows={4}
                  data-lenis-prevent
                  placeholder="Tell me about your project..."
                  className="p-4 rounded-xl bg-[#101114] border border-[#252830] text-[#F2F4F8] placeholder:text-[#636978] outline-none focus:border-[#B7E34B]/60 focus:ring-1 focus:ring-[#B7E34B]/40 transition-colors resize-none text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                data-cursor-label="SEND MESSAGE"
                data-cursor-meta="TRANSMIT VIA RESEND API"
                data-cursor-status="SEND"
                className="h-12 flex items-center justify-center gap-2 rounded-full bg-[#B7E34B] hover:bg-[#c5ec63] text-[#101114] font-bold text-sm transition-colors disabled:opacity-70"
              >
                {isSubmitting ? (
                  <span className="w-5 h-5 border-2 border-[#101114]/30 border-t-[#101114] rounded-full animate-spin" />
                ) : (
                  <>
                    Send Message
                    <Send className="w-4 h-4" />
                  </>
                )}
              </button>

              {status === "success" && (
                <div className="flex items-center gap-2 mt-2 text-[#35C982] text-sm font-medium">
                  <CheckCircle className="w-4 h-4" />
                  Message sent successfully!
                </div>
              )}
              {status === "error" && (
                <div className="flex items-start gap-2 mt-2 text-red-600 dark:text-red-500 text-sm font-medium bg-red-500/10 border border-red-500/20 p-3 rounded-lg">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
