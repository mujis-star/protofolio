import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Navigation } from "@/components/navigation";
import { CustomCursor } from "@/components/custom-cursor";
import { ReadingProgress } from "@/components/reading-progress";
import { Footer } from "@/components/footer";
import { SmoothScroll } from "@/components/smooth-scroll";
import { AnimatedBackground } from "@/components/animated-background";
import { CommandPalette } from "@/components/command-palette";

import { Outfit, Space_Grotesk } from "next/font/google";

const outfit = Outfit({
  variable: "--font-sans",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-heading",
  subsets: ["latin"],
});

import { ContentProvider } from "@/context/content-context";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mujeeb-rahman-protfolio.vercel.app";
const SITE_TITLE = "Mujeeb Rahman — Systems, Network & Full-Stack Builder | Kannur";
const SITE_DESC =
  "Mujeeb Rahman (mujis-star) in Kannur, Kerala. Builder of Synapse, DiGiHub Print Portal, DIGIHUB Telemetry 2.0, and the 3D Computing Lab Twin — specializing in pfSense, Proxmox VE, Samba AD, Next.js, Firebase & AI workflows.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  title: {
    default: SITE_TITLE,
    template: "%s | Mujeeb Rahman",
  },
  description: SITE_DESC,
  keywords: [
    "Mujeeb Rahman",
    "Mujeeb Rahman Kannur",
    "mujis-star",
    "DIGIHUB",
    "Synapse classroom monitoring",
    "Systems and Network Engineer",
    "Full-Stack Builder Kerala",
    "pfSense",
    "Samba AD",
    "Proxmox VE",
    "FOG Server",
    "Next.js",
    "AI Workflows",
  ],
  authors: [{ name: "Mujeeb Rahman", url: SITE_URL }],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    title: SITE_TITLE,
    description: SITE_DESC,
    siteName: "Mujeeb Rahman — Systems & Full-Stack",
    images: [
      {
        url: "/images/projects/synapse.jpg",
        width: 1200,
        height: 630,
        alt: "Mujeeb Rahman — Systems, Network & Full-Stack Builder (Synapse & DIGIHUB)",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESC,
    images: ["/images/projects/synapse.jpg"],
    creator: "@mujeeb",
  },
  verification: {
    google: "r5HJUpVSFMw7h3xPvmNC0jywmwmb-mEemyxkogNMkac",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${outfit.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a 
          href="#main-content" 
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[99999] focus:px-6 focus:py-3 focus:bg-blue-600 focus:text-white focus:font-bold focus:rounded-xl focus:shadow-2xl focus:outline-none"
        >
          Skip to main content
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          forcedTheme="dark"
          disableTransitionOnChange
        >
          <SmoothScroll>
            <ContentProvider>
              <CustomCursor />
              <ReadingProgress />
              <CommandPalette />
              <AnimatedBackground />
              <Navigation />
              <main id="main-content" tabIndex={-1} className="flex-1 pt-20 outline-none">
                {children}
              </main>
              <Footer />
            </ContentProvider>
          </SmoothScroll>
        </ThemeProvider>
      </body>
    </html>
  );
}
