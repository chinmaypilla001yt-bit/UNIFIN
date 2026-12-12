import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Layers, ShieldCheck } from "lucide-react";
import { ButtonLink, PageHero, SectionHead, Wrap } from "@/components/ui";
import { ProductIcon } from "@/components/ProductIcon";
import { ArchitectureMap } from "@/components/ecosystem/ArchitectureMap";
import { ECO_LIST } from "@/lib/ecosystem/demos";
import { PRODUCT_MAP } from "@/data/products";

export const metadata: Metadata = {
  title: "Integrated ecosystem — one intelligence ecosystem, six platforms",
  description:
    "See how UNIFIN's six specialist products work together in six integrated industry demonstrations: investment banking and M&A, private equity, quantitative research, institutional portfolios, corporate banking and AI governance.",
  alternates: { canonical: "/ecosystem" },
};

export default function EcosystemPage() {
  return (
    <>
      <PageHero
        eyebrow="Integrated ecosystem"
        title="One Intelligence Ecosystem. Six Specialist Platforms."
        actions={
          <>
            <ButtonLink href="#integrated-demos">Explore Integrated Live Demos</ButtonLink>
            <ButtonLink href="/demo" variant="ghost">Explore individual demos</ButtonLink>
          </>
        }
      >
        Experience how specialised financial intelligence platforms collaborate to transform fragmented financial workflows into connected, data-driven decision systems.
      </PageHero>

      <section className="py-16 sm:py-20">
        <Wrap>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { icon: <Layers size={16} aria-hidden />, t: "Connected by function", b: "Only integrations with a clear analytical purpose are shown. Each product remains usable on its own." },
              { icon: <ArrowRight size={16} aria-hidden />, t: "Structured handoffs", b: "Products pass defined fields — verified financials, valuation assumptions, risk metrics — not screenshots." },
              { icon: <ShieldCheck size={16} aria-hidden />, t: "Governed by default", b: "AuditTrail AI records each workflow step and evaluates it against configurable policy rules." },
            ].map((x) => (
              <div key={x.t} className="flex gap-3 border border-line bg-graphite p-4">
                <span className="mt-0.5 shrink-0 text-amber">{x.icon}</span>
                <div>
                  <p className="num text-[0.625rem] uppercase tracking-[0.12em] text-ink">{x.t}</p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink2">{x.b}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14">
            <SectionHead eyebrow="Ecosystem architecture" title="Six platforms, connected where it changes the answer.">
              Select any node to see its role in an integrated workflow, the inputs it receives and the outputs it sends on. Arrows represent functional data handoffs performed by the demonstrations below.
            </SectionHead>
          </div>
          <div className="mt-10"><ArchitectureMap /></div>
        </Wrap>
      </section>

      <section id="integrated-demos" className="scroll-mt-24 border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <SectionHead eyebrow="Industry demonstrations" title="Six professional workflows, executed end to end.">
            Each demonstration runs a scenario on fictional Indian company data, executes every participating product in sequence and produces one consolidated report. Download the sample package, upload it and run the workflow yourself.
          </SectionHead>

          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            {ECO_LIST.map((d, i) => (
              <article key={d.slug} className="hover-lift flex flex-col border border-line bg-graphite p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="num text-[0.625rem] uppercase tracking-[0.14em] text-muted">
                    <span className="text-amber">{String(i + 1).padStart(2, "0")}</span> · {d.industry}
                  </p>
                  <span className="num border border-line px-2 py-0.5 text-[0.5625rem] uppercase tracking-wider text-muted">
                    {d.steps.length} products
                  </span>
                </div>
                <h3 className="mt-3 text-xl text-ink">{d.title}</h3>
                <p className="mt-2 text-[0.9rem] leading-relaxed text-ink2">{d.scenario}</p>
                <p className="mt-2 flex-1 text-[0.8125rem] leading-relaxed text-muted">{d.problem}</p>

                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {Array.from(new Set(d.products)).map((slug) => (
                    <li key={slug} className="flex items-center gap-1.5 border border-line px-2 py-1">
                      <span style={{ color: PRODUCT_MAP[slug].accent }}><ProductIcon slug={slug} size={13} /></span>
                      <span className="num text-[0.625rem] uppercase tracking-wider text-ink2">{PRODUCT_MAP[slug].name}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-line pt-3">
                  <span className="num mr-1 text-[0.5625rem] uppercase tracking-wider text-muted">Workflow</span>
                  {d.steps.map((s, si) => (
                    <span key={s.id} className="num flex items-center gap-1.5 text-[0.6875rem] text-ink2">
                      {si > 0 && <ArrowRight size={10} className="text-muted" aria-hidden />}
                      {PRODUCT_MAP[s.product].name}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link href={`/ecosystem/${d.slug}`} className="btn btn-primary !min-h-10 !px-4 !text-[0.875rem]">
                    Open Integrated Demo <ArrowRight size={14} aria-hidden />
                  </Link>
                  <span className="num text-[0.625rem] uppercase tracking-wider text-muted">{d.docs.length} sample files</span>
                </div>
              </article>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
            <SectionHead eyebrow="What is real, what is simulated" title="A demonstration, described as one.">
              Every calculation runs in your browser on the supplied package. What is not implemented is a production AI platform: no external model, market feed or enterprise connector is called.
            </SectionHead>
            <ul className="grid gap-px border border-line bg-line sm:grid-cols-2">
              {[
                ["Executed", "Parsing, ratio analysis, DCF, comparable multiples, portfolio and stress arithmetic, backtests, policy rule evaluation."],
                ["Carried forward", "Structured fields pass from one product to the next and are used in the next step's calculation."],
                ["Simulated", "Agent processing time, the order of orchestration and the fictional documents. No live data is fetched."],
                ["Not claimed", "No certification, legal opinion, audit opinion, autonomous lending decision or live trading."],
              ].map(([t, b]) => (
                <li key={t} className="bg-surface p-5">
                  <p className="num text-[0.6875rem] uppercase tracking-wider text-amber">{t}</p>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-ink2">{b}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-14 border border-line bg-surface p-6 sm:p-8">
            <p className="num text-[0.625rem] uppercase tracking-[0.14em] text-amber">Enterprise conversation</p>
            <h2 className="mt-2 text-2xl text-ink sm:text-3xl">Experience the power of connected financial intelligence.</h2>
            <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-ink2">
              The demonstrations use fictional data. A production deployment would connect your own data rooms, market feeds, portfolio systems and governance controls under your institution&apos;s review.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/contact" className="btn btn-primary">Request an Enterprise Demo <ArrowRight size={15} aria-hidden /></Link>
              <Link href="/contact" className="btn btn-ghost">Discuss your requirements</Link>
              <Link href="/products" className="btn btn-ghost">Explore individual products</Link>
              <Link href="/contact" className="btn btn-ghost">Contact sales</Link>
            </div>
          </div>
        </Wrap>
      </section>
    </>
  );
}
