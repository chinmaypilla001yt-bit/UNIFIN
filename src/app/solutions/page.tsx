import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink, CtaBand, PageHero, SectionHead, Wrap } from "@/components/ui";
import { Reveal } from "@/components/Reveal";
import { ProductIcon } from "@/components/ProductIcon";
import { WorkflowViz } from "@/components/WorkflowViz";
import { PRODUCT_MAP } from "@/data/products";
import { INDUSTRIES } from "@/data/industries";
import type { ProductSlug } from "@/data/types";

export const metadata: Metadata = {
  title: "Solutions — Financial workflows, by need",
  description: "Start from the financial workflow that matters: research and signal discovery, deal execution, due diligence, strategy validation, portfolio intelligence and AI governance.",
  alternates: { canonical: "/solutions" },
};

const THEMES: { id: string; title: string; product: ProductSlug; problem: string; how: string; industries: string[] }[] = [
  { id: "research", title: "Research & signal discovery", product: "signalforge", problem: "Teams investigate information beyond financial statements, but datasets vary in format, coverage, timing and licensing, and origin is often unclear.", how: "Organise approved sources, compare datasets, develop hypotheses and keep provenance and limitations visible — then pass reviewed research downstream.", industries: ["financial-research", "hedge-funds", "asset-management"] },
  { id: "deals", title: "Deal execution", product: "dealmind", problem: "Company data, financial statements, valuation assumptions and deal materials are spread across sources, consuming analyst time before analysis begins.", how: "Bring company intelligence, comparables, valuation preparation and documentation support into one workspace, with source references and review.", industries: ["investment-banking", "private-equity", "venture-capital"] },
  { id: "diligence", title: "Due diligence", product: "diligence", problem: "Large document sets contain inconsistencies, gaps and duplicates, and findings lose their link to evidence.", how: "Ingest, extract, compare and flag — with every finding linked to source passages and a visible review status.", industries: ["private-equity", "banking", "family-offices"] },
  { id: "validation", title: "Strategy validation", product: "quantpilot", problem: "Backtests can look convincing while hiding overfitting, biased data or optimistic cost assumptions.", how: "Run reproducible, deterministic backtests; test sensitivity, robustness and bias; and document results for review.", industries: ["quantitative-finance", "hedge-funds", "asset-management"] },
  { id: "portfolio", title: "Portfolio intelligence", product: "portfolio", problem: "Allocation, performance, exposure and risk sit in different reports, making the portfolio as a whole hard to see.", how: "Consolidate approved holdings and examine allocation, exposure, concentration, performance, risk and hypothetical scenarios.", industries: ["asset-management", "wealth-management", "family-offices"] },
  { id: "governance", title: "AI governance", product: "audittrail", problem: "Institutions need to know what AI-assisted tools were used, what they produced and who reviewed and approved it.", how: "Register models and workflows, record events and approvals, collect evidence and produce governance views.", industries: ["banking", "nbfcs", "asset-management"] },
];

export default function SolutionsPage() {
  return (
    <>
      <PageHero eyebrow="Solutions" title="Start from the workflow, not the product list."
        actions={<><ButtonLink href="/#configurator">Build your configuration</ButtonLink><ButtonLink href="/industries" variant="ghost">Browse by industry</ButtonLink></>}>
        Six workflow themes, each served by a specialist engine. Pick the one that matters most today — and connect others when it helps.
      </PageHero>

      {THEMES.map((t, i) => {
        const p = PRODUCT_MAP[t.product];
        return (
          <section key={t.id} id={t.id} className={`scroll-mt-20 border-b border-line py-16 sm:py-24 ${i % 2 ? "bg-surface" : ""}`}>
            <Wrap>
              <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
                <Reveal>
                  <p className="num text-sm text-amber">{String(i + 1).padStart(2, "0")}</p>
                  <h2 className="h-section mt-3 text-3xl text-ink sm:text-4xl">{t.title}</h2>
                  <Link href={`/products/${p.slug}`} className="mt-6 inline-flex items-center gap-3 border border-line bg-graphite px-4 py-3 hover:border-amber">
                    <span style={{ color: p.accent }}><ProductIcon slug={p.slug} size={20} /></span>
                    <span><span className="block text-ink">{p.name}</span><span className="num block text-[0.6875rem] uppercase tracking-wider text-muted">{p.category}</span></span>
                    <ArrowRight size={14} aria-hidden className="ml-2 text-amber" />
                  </Link>
                </Reveal>
                <Reveal delay={100}>
                  <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">The problem</p>
                  <p className="mt-2 text-lg leading-relaxed text-ink">{t.problem}</p>
                  <p className="num mt-6 text-[0.6875rem] uppercase tracking-wider text-muted">How the engine supports it</p>
                  <p className="mt-2 leading-relaxed text-ink2">{t.how}</p>
                  <p className="num mt-6 text-[0.6875rem] uppercase tracking-wider text-muted">Industries where it applies</p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {t.industries.map((s) => <li key={s}><Link href={`/solutions/${s}`} className="inline-flex min-h-9 items-center border border-line px-3 text-[0.8125rem] text-ink2 hover:border-amber hover:text-ink">{INDUSTRIES.find((x) => x.slug === s)?.name}</Link></li>)}
                  </ul>
                </Reveal>
              </div>
            </Wrap>
          </section>
        );
      })}

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Connected workflows" title="When workflows connect.">Illustrative only. Many institutions will use a single engine.</SectionHead></Reveal>
          <div className="mt-12"><WorkflowViz /></div>
        </Wrap>
      </section>
      <CtaBand />
    </>
  );
}
