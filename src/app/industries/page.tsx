import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { IndustryExplorer } from "@/components/IndustryExplorer";
import { CtaBand, PageHero, SectionHead, Wrap } from "@/components/ui";
import { Reveal } from "@/components/Reveal";
import { INDUSTRIES, INDUSTRY_GROUPS } from "@/data/industries";
import { PRODUCT_MAP } from "@/data/products";
import { ECO_LIST } from "@/lib/ecosystem/demos";

export const metadata: Metadata = {
  title: "Industries — Built for institutional finance",
  description: "How investment banks, quant firms, hedge funds, private equity, venture capital, asset and wealth managers, banks, NBFCs, research teams and family offices may use UNIFIN.",
  alternates: { canonical: "/industries" },
};

export default function IndustriesPage() {
  return (
    <>
      <PageHero eyebrow="Industries" title="Built around the realities of institutional finance.">
        Different institutions combine different engines. Explore each segment&apos;s workflows, challenges and the products that may be relevant — alone or together.
      </PageHero>

      <section className="py-20 sm:py-28">
        <Wrap>
          <IndustryExplorer />
        </Wrap>
      </section>

      <section id="integrated-demos" className="scroll-mt-24 border-t border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Integrated live demos" title="Industry workflows, executed end to end.">
            Each integrated demo runs several UNIFIN products in sequence on fictional Indian company data, passing structured output from one product to the next and producing one consolidated PDF report. Open the workflow for your industry, load the sample package and run it.
          </SectionHead></Reveal>
          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            {ECO_LIST.map((d, i) => (
              <article key={d.slug} className="hover-lift flex flex-col border border-line bg-graphite p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="num text-[0.625rem] uppercase tracking-[0.14em] text-muted">
                    <span className="text-amber">{String(i + 1).padStart(2, "0")}</span> · {d.industry}
                  </p>
                  <span className="num border border-line px-2 py-0.5 text-[0.5625rem] uppercase tracking-wider text-muted">{d.steps.length} products</span>
                </div>
                <h3 className="mt-3 text-xl text-ink">{d.title}</h3>
                <p className="mt-2 flex-1 text-[0.9rem] leading-relaxed text-ink2">{d.scenario}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-line pt-3">
                  <span className="num mr-1 text-[0.5625rem] uppercase tracking-wider text-muted">Workflow</span>
                  {d.steps.map((s, si) => (
                    <span key={s.id} className="num flex items-center gap-1.5 text-[0.6875rem] text-ink2">
                      {si > 0 && <ArrowRight size={10} className="text-muted" aria-hidden />}
                      {PRODUCT_MAP[s.product].name}
                    </span>
                  ))}
                </div>
                <div className="mt-4">
                  <Link href={`/ecosystem/${d.slug}`} className="btn btn-primary !min-h-10 !px-4 !text-[0.875rem]">
                    Open Integrated Live Demo <ArrowRight size={14} aria-hidden />
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-6 text-[0.9rem] text-ink2">
            Want the architecture behind these workflows? <Link href="/ecosystem" className="text-amber hover:text-ink">Explore the integrated ecosystem</Link> — six specialist platforms and the handoffs between them.
          </p>
        </Wrap>
      </section>

      <section className="border-t border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="All solution pages" title="Eleven institutional segments, each with its own workflow." /></Reveal>
          <div className="mt-12 space-y-14">
            {INDUSTRY_GROUPS.map((g) => (
              <div key={g}>
                <h3 className="eyebrow mb-5">{g}</h3>
                <ul className="grid gap-px border border-line bg-line md:grid-cols-2 lg:grid-cols-3">
                  {INDUSTRIES.filter((i) => i.group === g).map((i) => (
                    <li key={i.slug} className="bg-graphite">
                      <Link href={`/solutions/${i.slug}`} className="group block h-full p-6 hover:bg-panel/60">
                        <span className="flex items-center justify-between text-lg font-medium text-ink group-hover:text-amber">{i.name}<ArrowRight size={16} aria-hidden className="text-muted transition-transform group-hover:translate-x-1" /></span>
                        <span className="mt-2 block text-[0.9rem] leading-relaxed text-ink2">{i.short}</span>
                        <span className="num mt-4 block text-[0.6875rem] uppercase tracking-wider text-muted">{i.products.map((p) => PRODUCT_MAP[p.slug].name).join(" · ")}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Wrap>
      </section>
      <CtaBand />
    </>
  );
}
