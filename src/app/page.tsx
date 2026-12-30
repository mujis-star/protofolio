"use client";

import { useCallback, useState } from "react";
import { LoadingScreen } from "@/components/loading-screen";
import { HeroSection } from "@/components/hero-section";
import { AboutSection } from "@/components/about-section";
import { ServicesSection } from "@/components/services-section";
import { TechStack } from "@/components/tech-stack";
import { ProjectsSection } from "@/components/projects-section";
import { ExperienceSection } from "@/components/experience-section";
import { AchievementsSection } from "@/components/achievements-section";
import { ContactSection } from "@/components/contact-section";
import { GitHubActivity } from "@/components/github-activity";
import { ArchitectureSection } from "@/components/architecture-section";
import { StationPortalSection } from "@/components/station-portal-section";

export default function Home() {
  const [isLoading, setIsLoading] = useState(true);
  const handleBootComplete = useCallback(() => setIsLoading(false), []);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://mujeeb-rahman-protfolio.vercel.app";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "name": "Mujeeb Rahman — Engineering Portfolio",
        "url": siteUrl,
        "description": "Systems, Network & Full-Stack Builder in Kannur, Kerala — Synapse, DiGiHub Print Portal, Computing Lab Twin & Telemetry 2.0."
      },
      {
        "@type": "Person",
        "name": "Mujeeb Rahman",
        "alternateName": "mujis-star",
        "jobTitle": "Systems, Network & Full-Stack Builder",
        "description": "Builder of Synapse, DiGiHub Print Portal, DIGIHUB Telemetry 2.0, and the 3D Computing Lab Twin in Kannur, Kerala.",
        "url": siteUrl,
        "image": `${siteUrl}/images/projects/synapse.jpg`,
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Kannur",
          "addressRegion": "Kerala",
          "addressCountry": "IN"
        },
        "knowsAbout": [
          "pfSense",
          "Proxmox VE",
          "Samba Active Directory",
          "FOG Server",
          "Next.js",
          "Firebase",
          "Syslog Telemetry",
          "AI Workflows"
        ],
        "sameAs": [
          "https://github.com/mujis-star",
          "https://linkedin.com/in/mujeeb-rahman"
        ]
      },
      {
        "@type": "ItemList",
        "name": "Featured Engineering Projects",
        "itemListElement": [
          { "@type": "CreativeWork", "position": 1, "name": "Synapse (v4.11.9.6)", "url": `${siteUrl}/projects/synapse`, "description": "Black-themed cross-platform classroom monitoring & BYOD management suite." },
          { "@type": "CreativeWork", "position": 2, "name": "DiGiHub Print Portal", "url": `${siteUrl}/projects/print-portal`, "description": "Campus print & Canon iR2224 management web portal." },
          { "@type": "CreativeWork", "position": 3, "name": "DIGIHUB Computing Lab", "url": `${siteUrl}/projects/digihub-lab`, "description": "Interactive 3D computing lab digital twin & telemetry platform." },
          { "@type": "CreativeWork", "position": 4, "name": "DIGIHUB Telemetry 2.0", "url": `${siteUrl}/projects/digihub-telemetry`, "description": "pfSense DNS syslog monitoring & compliance dashboard." }
        ]
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LoadingScreen onComplete={handleBootComplete} />

      {/* Keep content always visible in DOM/paint for instant SEO indexing */}
      <div>
        <HeroSection />
        <AboutSection />
        <ServicesSection />
        <TechStack />
        <ArchitectureSection />
        <AchievementsSection />
        <ProjectsSection />
        <ExperienceSection />
        <GitHubActivity />
        <ContactSection />
        <StationPortalSection />
      </div>
    </>
  );
}
