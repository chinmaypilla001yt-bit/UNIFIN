import type { Metadata } from "next";
import { CtaBand, PageHero, SectionHead, Wrap } from "@/components/ui";
import { Reveal } from "@/components/Reveal";
import { PRODUCTS } from "@/data/products";
import { ProductIcon } from "@/components/ProductIcon";

export const metadata: Metadata = {
  title: "Company — Vision and long-term ambition",
  description: "Why UNIFIN exists: financial intelligence workflows are connected, and the tools that support them should be too — modular, evidence-linked and governed.",
  alternates: { canonical: "/company" },
};

const BELIEFS = [
  { t: "Financial work is connected", b: "A sector view informs a valuation. A diligence finding changes an assumption. A validated strategy changes portfolio risk. Yet the tools behind each step rarely share evidence, permissions or review history." },
  { t: "Specialisation matters", b: "Valuation preparation, strategy validation, evidence review, alternative-data research, governance and portfolio analysis are different professions with different standards. Each deserves a purpose-built engine, not a generic assistant." },
  { t: "Modularity respects institutions", b: "No two institutions work alike. A boutique bank, a quant fund and a family office should each be able to adopt exactly what they need — and grow from there — without being pushed into a bundle." },
  { t: "Evidence and oversight are not optional", b: "In finance, an answer without a source is a liability. UNIFIN is designed so outputs can be traced, reviewed and approved by accountable professionals." },
];

export default function CompanyPage() {
  return (
    <>
      <PageHero eyebrow="Company" title="A modular intelligence layer for modern finance.">
        UNIFIN is built on one conviction: the workflows of institutional finance are connected, and the technology supporting them should be specialised where it must be and unified where it can be.
      </PageHero>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Vision" title="Specialist financial intelligence, on one foundation.">
            <p>UNIFIN&apos;s ambition is a unified financial intelligence infrastructure: six specialised engines that operate independently, and — where a workflow benefits — share governed data, evidence and review. The long-term goal is not to replace professional judgement but to give financial professionals better organised information, clearer evidence and more disciplined workflows.</p>
          </SectionHead></Reveal>
          <div className="mt-16 grid gap-x-14 gap-y-10 md:grid-cols-2">
            {BELIEFS.map((b, i) => (
              <Reveal key={b.t} delay={(i % 2) * 80}>
                <div className="border-t border-line pt-6"><h3 className="text-xl font-medium text-ink">{b.t}</h3><p className="mt-3 leading-relaxed text-ink2">{b.b}</p></div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Why six products" title="Six engines, because the work is six kinds of work.">Each engine maps to a distinct stage of the path from information to decision.</SectionHead></Reveal>
          <ul className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.map((p) => (
              <li key={p.slug} className="bg-graphite p-6">
                <span style={{ color: p.accent }}><ProductIcon slug={p.slug} size={22} /></span>
                <p className="mt-4 font-medium text-ink">{p.name}</p>
                <p className="mt-1 text-[0.9rem] leading-relaxed text-ink2">{p.summary}</p>
              </li>
            ))}
          </ul>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap>
          <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
            <div>
              <SectionHead eyebrow="Focus" title="Institutional finance, first and only." />
              <p className="mt-5 leading-relaxed text-ink2">UNIFIN is shaped around investment banks, quantitative and systematic firms, hedge funds, private equity and venture capital, asset and wealth managers, banks and NBFCs, research teams and family offices. That focus informs the design priorities: traceability, reviewability, confidentiality and honesty about what AI can and cannot do.</p>
            </div>
            <div className="border border-line bg-graphite p-8">
              <p className="eyebrow">What this site does not say</p>
              <p className="mt-4 leading-relaxed text-ink2">UNIFIN is presented here as a product vision and platform concept. This site does not publish founders, team members, offices, incorporation details, company history, customers, partnerships, funding, awards or endorsements. Where such information is not established, it is not stated.</p>
            </div>
          </div>
        </Wrap>
      </section>
      <CtaBand />
    </>
  );
}
