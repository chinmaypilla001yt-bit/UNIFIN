import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { SITE } from "@/data/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "UNIFIN — Unified Financial Intelligence OS",
    template: "%s | UNIFIN",
  },
  description:
    "UNIFIN brings six specialised financial intelligence products — DealMind AI, QuantPilot AI, DiligenceOS, SignalForge, AuditTrail AI and PortfolioOS — into one modular institutional platform.",
  applicationName: "UNIFIN",
  openGraph: {
    type: "website",
    siteName: "UNIFIN",
    title: "UNIFIN — Unified Financial Intelligence OS",
    description:
      "One financial intelligence infrastructure. Six specialised engines. Configured around the way your institution works.",
  },
  twitter: { card: "summary_large_image", title: "UNIFIN — Unified Financial Intelligence OS" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#090A0C",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

const orgLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "UNIFIN",
  description: "Unified Financial Intelligence OS — a modular platform of six specialised financial intelligence products.",
  url: SITE.url,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <noscript>
          <style>{`.reveal{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-amber focus:px-4 focus:py-2 focus:text-black"
        >
          Skip to content
        </a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
