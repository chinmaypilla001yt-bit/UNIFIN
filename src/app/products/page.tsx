import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { ButtonLink, CtaBand, PageHero, SectionHead, Wrap } from "@/components/ui";
import { ProductIcon } from "@/components/ProductIcon";
import { MiniPreview } from "@/components/MiniPreviews";
import { Configurator } from "@/components/Configurator";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = {
  title: "Products — Six specialist financial intelligence engines",
  description: "DealMind AI, QuantPilot AI, DiligenceOS, SignalForge, AuditTrail AI and PortfolioOS: six specialist products that can be adopted individually or combined on one platform.",
  alternates: { canonical: "/products" },
};

export default function ProductsPage() {
  return (
    <>
      <PageHero
        eyebrow="Products"
        title="Six specialist engines. Choose one, or combine them."
        actions={<><ButtonLink href="#configurator">Build your configuration</ButtonLink><ButtonLink href="/platform" variant="ghost">How they connect</ButtonLink></>}
      >
        Each product addresses a distinct part of the financial decision-making workflow. They share a platform philosophy — provenance, review and governance — but none requires the others.
      </PageHero>

      <section className="py-20 sm:py-28">
        <Wrap>
          <ul className="space-y-px border border-line bg-line">
            {PRODUCTS.map((p, i) => (
              <li key={p.slug} className="bg-surface">
                <Link href={`/products/${p.slug}`} className="group grid gap-6 p-6 transition-colors hover:bg-graphite sm:p-8 lg:grid-cols-[60px_1.2fr_1.4fr_1fr_auto] lg:items-center">
                  <span className="num text-sm text-amber">{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <span className="flex items-center gap-3"><span style={{ color: p.accent }}><ProductIcon slug={p.slug} size={22} /></span><span className="text-2xl font-medium text-ink group-hover:text-amber">{p.name}</span></span>
                    <span className="num mt-2 block text-[0.6875rem] uppercase tracking-wider text-muted">{p.category}</span>
                  </span>
                  <span className="text-[0.9375rem] leading-relaxed text-ink2">{p.positioning}</span>
                  <span className="flex flex-wrap gap-1.5">{p.capabilityGroups.map((g) => <span key={g} className="num border border-line px-2 py-0.5 text-[0.6875rem] text-ink2">{g}</span>)}</span>
                  <ArrowRight aria-hidden className="hidden text-muted transition-transform group-hover:translate-x-1 group-hover:text-amber lg:block" />
                </Link>
              </li>
            ))}
          </ul>
        </Wrap>
      </section>

      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Interface concepts" title="Six distinct workspaces, one visual family.">Each interface reflects the professional workflow it supports. Sample data only.</SectionHead></Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.map((p) => (
              <Link key={p.slug} href={`/products/${p.slug}`} className="hover-lift group block border border-line bg-graphite p-3">
                <MiniPreview slug={p.slug} />
                <p className="mt-3 flex items-center justify-between px-1 text-ink group-hover:text-amber">{p.name}<ArrowRight size={15} aria-hidden /></p>
              </Link>
            ))}
          </div>
        </Wrap>
      </section>

      <section id="configurator" className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Build your UNIFIN" title="Your institution. Your configuration.">Start with the capabilities you need. Add specialist products as your workflows evolve.</SectionHead></Reveal>
          <div className="mt-12"><Configurator /></div>
        </Wrap>
      </section>
      <CtaBand />
    </>
  );
}
