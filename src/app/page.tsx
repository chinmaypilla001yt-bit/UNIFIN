import Link from "next/link";
import type { Metadata } from "next";
import { Layers, ShieldCheck } from "lucide-react";
import { HeroVisual } from "@/components/HeroVisual";
import { Reveal } from "@/components/Reveal";
import { ButtonLink, CtaBand, SectionHead, Wrap } from "@/components/ui";
import { ProductIcon } from "@/components/ProductIcon";
import { Configurator } from "@/components/Configurator";
import { IndustryExplorer } from "@/components/IndustryExplorer";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { WorkflowViz } from "@/components/WorkflowViz";
import { DemoShowcase } from "@/components/DemoShowcase";
import { PRODUCTS } from "@/data/products";
import { DEPLOYMENTS, PRINCIPLES, SECURITY_SECTIONS, WHY } from "@/data/site";

export const metadata: Metadata = {
  title: { absolute: "UNIFIN — Unified Financial Intelligence OS" },
  description:
    "Financial intelligence, finally connected. UNIFIN is a modular institutional platform of six specialist products for research, deal execution, due diligence, quantitative validation, alternative data, governance and portfolio analysis.",
  alternates: { canonical: "/" },
};

const FRAGMENTS = [
  ["Spreadsheets", "-rotate-2"],
  ["Financial statements", "rotate-1 md:translate-y-6"],
  ["Research documents", "rotate-2"],
  ["Transaction files", "-rotate-1 md:-translate-y-3"],
  ["Data providers", "rotate-1"],
  ["Analytical tools", "-rotate-2 md:translate-y-5"],
  ["Risk reports", "rotate-2 md:-translate-y-2"],
  ["Governance records", "-rotate-1"],
  ["Portfolio systems", "rotate-1 md:translate-y-4"],
] as const;

export default function Home() {
  return (
    <>
      {/* 1 — HERO */}
      <section className="relative overflow-hidden border-b border-line">
        <div aria-hidden className="grid-bg grid-fade absolute inset-0 opacity-70" />
        <div aria-hidden className="absolute -top-40 right-0 h-[620px] w-[620px] rounded-full bg-amber/[0.06] blur-3xl" />
        <Wrap className="relative grid items-center gap-12 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-28 lg:pt-24">
          <div>
            <p className="eyebrow mb-6">Unified Financial Intelligence OS</p>
            <h1 className="display text-[3.1rem] text-ink sm:text-[4.75rem] lg:text-[5.5rem]">
              Financial intelligence. <em className="text-amber">Finally,</em> connected.
            </h1>
            <p className="mt-7 max-w-xl text-[1.0625rem] leading-relaxed text-ink2 sm:text-lg">
              UNIFIN brings together six specialised financial intelligence products for research, deal execution, due diligence, quantitative validation, alternative-data intelligence, governance and portfolio analysis — within one modular platform.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/platform">Explore the platform</ButtonLink>
              <ButtonLink href="/products" variant="ghost">Discover the six products</ButtonLink>
            </div>
            <dl className="mt-12 grid max-w-xl grid-cols-3 gap-4 border-t border-line pt-6">
              {[
                ["Built for", "Institutional finance"],
                ["Contains", "Six specialist products"],
                ["Adopted", "Singly or combined"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="num text-[0.6875rem] uppercase tracking-wider text-muted">{k}</dt>
                  <dd className="mt-1.5 text-[0.9rem] leading-snug text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <HeroVisual />
        </Wrap>
      </section>

      {/* 2 — PROBLEM */}
      <section className="py-24 sm:py-32">
        <Wrap>
          <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
            <Reveal>
              <SectionHead eyebrow="The problem" title="Financial intelligence is fragmented.">
                <p>
                  Institutional finance is made of interconnected activities — research, valuation, diligence, validation, portfolio oversight and governance. Yet the information behind them is often distributed across disconnected files, tools and teams.
                </p>
                <p className="mt-4 text-[0.9375rem] text-muted">Not every institution experiences this in the same way. The pattern is common enough to design for.</p>
              </SectionHead>
              <ul className="mt-10 space-y-3">
                {["Repeated data handling", "Disconnected information", "Manual research processes", "Limited traceability", "Inconsistent workflows", "Difficulty connecting insights across teams", "Time-consuming review and validation"].map((c, i) => (
                  <li key={c} className="flex items-baseline gap-4 border-b border-line pb-3 text-ink2">
                    <span className="num text-[0.75rem] text-amber">{String(i + 1).padStart(2, "0")}</span>
                    {c}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={120}>
              <div aria-hidden className="relative">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                  {FRAGMENTS.map(([t, cls]) => (
                    <div key={t} className={`panel flex min-h-24 flex-col justify-between p-4 ${cls}`}>
                      <span className="space-y-1.5">
                        <span className="block h-1 w-3/4 bg-line" />
                        <span className="block h-1 w-1/2 bg-line" />
                        <span className="block h-1 w-2/3 bg-line" />
                      </span>
                      <span className="num mt-4 text-[0.6875rem] uppercase tracking-wider text-ink2">{t}</span>
                    </div>
                  ))}
                </div>
                <p className="num mt-8 text-center text-[0.75rem] uppercase tracking-[0.14em] text-muted">
                  nine places · few shared links · little provenance
                </p>
              </div>
            </Reveal>
          </div>
        </Wrap>
      </section>

      {/* 3 — APPROACH */}
      <section className="border-y border-line bg-surface py-24 sm:py-32">
        <Wrap>
          <Reveal>
            <SectionHead eyebrow="The UNIFIN approach" title="Six specialist capabilities. One unified foundation.">
              UNIFIN connects specialised engines through a shared platform foundation — so access control, provenance, review and audit are designed once, and every engine can benefit.
            </SectionHead>
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-14">
              <div className="mb-2 flex items-center gap-3 border border-dashed border-amber/60 bg-[rgba(210,166,83,0.05)] px-4 py-3 text-[0.8125rem] text-ink2">
                <span className="num text-amber">HUMAN REVIEW & DECISION</span>
                <span className="hidden sm:inline">Professionals remain accountable for conclusions.</span>
              </div>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
                {PRODUCTS.map((p) => (
                  <Link key={p.slug} href={`/products/${p.slug}`} className="hover-lift flex min-h-32 flex-col justify-between border border-line bg-graphite p-4">
                    <span style={{ color: p.accent }}><ProductIcon slug={p.slug} size={20} /></span>
                    <span>
                      <span className="block text-[0.9375rem] font-medium text-ink">{p.name}</span>
                      <span className="num mt-1 block text-[0.625rem] uppercase leading-snug tracking-wider text-muted">{p.capabilityGroups[0]}</span>
                    </span>
                  </Link>
                ))}
              </div>
              <div className="mt-2 border border-amber/50 bg-panel p-5 sm:p-6">
                <p className="flex items-center gap-2 text-[0.75rem] uppercase tracking-[0.14em] text-amber"><Layers size={15} aria-hidden /> Shared foundation</p>
                <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[0.9rem] text-ink2">
                  {["Permission-aware access", "AI orchestration", "Governed workflows", "Source provenance", "Auditability", "Human-review mechanisms"].map((s) => <span key={s}>{s}</span>)}
                </p>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[0.75rem] text-muted md:grid-cols-4">
                {["Institutional data sources", "Data & evidence intelligence", "Specialist engines", "Reviewed outputs"].map((s, i) => (
                  <span key={s} className="num uppercase tracking-wider"><span className="text-amber">{i + 1}</span> {s}</span>
                ))}
              </div>
            </div>
          </Reveal>
          <div className="mt-16 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {PRINCIPLES.map((p, i) => (
              <Reveal key={p.t} delay={i * 60}>
                <div className="border-t border-line pt-5">
                  <h3 className="font-medium text-ink">{p.t}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink2">{p.b}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      {/* 4 — INTERACTIVE DEMONSTRATIONS */}
      <DemoShowcase />

      {/* 5 — CONFIGURATOR */}
      <section id="configurator" className="relative border-y border-line bg-surface py-24 sm:py-32">
        <Wrap>
          <Reveal>
            <SectionHead eyebrow="Build your UNIFIN" title="Your institution. Your configuration.">
              Start with the capabilities you need. Add specialist products as your workflows evolve.
            </SectionHead>
          </Reveal>
          <div className="mt-12"><Configurator /></div>
        </Wrap>
      </section>

      {/* 6 — INDUSTRY EXPLORER */}
      <section className="py-24 sm:py-32">
        <Wrap>
          <Reveal>
            <SectionHead eyebrow="Industries" title="Built around the realities of institutional finance.">
              Select an institution type to see its workflows, its challenges and which engines may be relevant — alone or together.
            </SectionHead>
          </Reveal>
          <div className="mt-12"><IndustryExplorer /></div>
        </Wrap>
      </section>

      {/* 7 — ARCHITECTURE */}
      <section className="border-y border-line bg-surface py-24 sm:py-32">
        <Wrap>
          <Reveal>
            <SectionHead eyebrow="Platform architecture" title="Six specialist engines. One shared foundation.">
              Five layers take institutional information from source to reviewed output. Pick a product to trace how it relates to them.
            </SectionHead>
          </Reveal>
          <div className="mt-12"><ArchitectureDiagram /></div>
          <div className="mt-10"><ButtonLink href="/platform" variant="ghost">Read the platform overview</ButtonLink></div>
        </Wrap>
      </section>

      {/* 8 — WORKFLOWS */}
      <section className="py-24 sm:py-32">
        <Wrap>
          <Reveal>
            <SectionHead eyebrow="Connected workflows" title="Financial work is connected. UNIFIN is designed to follow it.">
              Three illustrative workflows show how engines may hand structured, reviewed material to one another.
            </SectionHead>
          </Reveal>
          <div className="mt-12"><WorkflowViz /></div>
        </Wrap>
      </section>

      {/* 9 — WHY */}
      <section className="border-y border-line bg-surface py-24 sm:py-32">
        <Wrap>
          <Reveal>
            <SectionHead eyebrow="Why UNIFIN" title="A platform designed around financial workflows.">
              The differentiation is architectural and procedural — not a claim of superiority over any named alternative.
            </SectionHead>
          </Reveal>
          <ol className="mt-14 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {WHY.map((w, i) => (
              <Reveal key={w.t} delay={(i % 2) * 80}>
                <li className="grid grid-cols-[3rem_1fr] gap-2 border-t border-line pt-6">
                  <span className="num text-sm text-amber">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-lg font-medium text-ink">{w.t}</h3>
                    <p className="mt-2 leading-relaxed text-ink2">{w.b}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </Wrap>
      </section>

      {/* 10 — SECURITY */}
      <section className="py-24 sm:py-32">
        <Wrap>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
            <Reveal>
              <SectionHead eyebrow="Security, privacy & trust" title="Designed for confidential financial information.">
                The principles below describe UNIFIN&apos;s intended architecture. They are not claims of certification, audit or guaranteed security.
              </SectionHead>
              <div className="mt-8 flex gap-3 border border-line bg-graphite p-4 text-[0.875rem] leading-relaxed text-ink2">
                <ShieldCheck size={20} className="mt-0.5 shrink-0 text-amber" aria-hidden />
                No SOC 2, ISO 27001, regulatory approval or other certification is claimed. Security statements are intended-design principles until verified.
              </div>
              <div className="mt-8"><ButtonLink href="/security">Read the security principles</ButtonLink></div>
            </Reveal>
            <Reveal delay={100}>
              <ul className="grid gap-px border border-line bg-line sm:grid-cols-2">
                {SECURITY_SECTIONS.map((s) => (
                  <li key={s.id} className="bg-surface p-5">
                    <p className="font-medium text-ink">{s.t}</p>
                    <p className="num mt-1.5 text-[0.6875rem] uppercase tracking-wider text-amber">{s.status}</p>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </Wrap>
      </section>

      {/* 11 — ADOPTION */}
      <section className="border-y border-line bg-surface py-24 sm:py-32">
        <Wrap>
          <Reveal>
            <SectionHead eyebrow="Flexible institutional adoption" title="Begin with one module. Expand when it makes sense.">
              There is no required starting point and no requirement to adopt the whole platform. Many institutions may begin with a single engine for the workflow that matters most.
            </SectionHead>
          </Reveal>
          <div className="mt-12 grid gap-px border border-line bg-line md:grid-cols-3">
            {[["1", "Start with one engine", "Solve a specific workflow with a specialist product."], ["2–3", "Connect what benefits", "Add engines where shared evidence and review help."], ["6", "Or the full architecture", "Larger institutions may choose all six on one foundation."]].map(([n, t, b]) => (
              <div key={n} className="bg-graphite p-7">
                <p className="display text-5xl text-amber">{n}</p>
                <p className="mt-4 font-medium text-ink">{t}</p>
                <p className="mt-2 text-[0.9375rem] text-ink2">{b}</p>
              </div>
            ))}
          </div>
          <h3 className="eyebrow mt-16">Possible deployment approaches — proposed, not currently offered</h3>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEPLOYMENTS.map((d) => (
              <li key={d.t} className="border-t border-line pt-4">
                <p className="font-medium text-ink">{d.t}</p>
                <p className="mt-2 text-[0.9rem] leading-relaxed text-ink2">{d.b}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[0.8125rem] text-muted">Deployment models are discussed during requirements conversations and are not presented as available offerings until implemented.</p>
        </Wrap>
      </section>

      {/* 12 — CTA */}
      <CtaBand />
    </>
  );
}
