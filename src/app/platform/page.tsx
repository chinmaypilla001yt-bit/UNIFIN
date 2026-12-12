import type { Metadata } from "next";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { WorkflowViz } from "@/components/WorkflowViz";
import { Reveal } from "@/components/Reveal";
import { ButtonLink, CtaBand, PageHero, SectionHead, Wrap } from "@/components/ui";
import { DEPLOYMENTS, LAYER_META } from "@/data/site";

export const metadata: Metadata = {
  title: "Platform — Unified financial intelligence architecture",
  description: "How UNIFIN's five-layer architecture connects institutional data, evidence intelligence, shared infrastructure, six specialist engines and reviewed outputs.",
  alternates: { canonical: "/platform" },
};

const PILLARS = [
  { t: "The data and evidence layer", b: "Institutional information arrives as documents, spreadsheets and approved datasets. The evidence layer is designed to understand documents, extract data, organise it and — critically — keep a record of where each item came from. Provenance and data-quality awareness are properties of the platform, not features of one product." },
  { t: "AI orchestration", b: "Language models are useful for document understanding, summarisation, drafting and coordinating workflow steps. UNIFIN's orchestration layer is intended to route that assistance through governed workflows, with provider selection, permissions and logging handled explicitly." },
  { t: "Deterministic computation", b: "Backtests, statistics, risk metrics, valuation arithmetic and portfolio calculations are intended to run in deterministic, validated code. A language model's unverified numerical answer is never presented as a validated financial calculation." },
  { t: "Human review", b: "Review and approval states are first-class platform concepts. Outputs carry status, reviewer and evidence references. Professionals remain responsible for conclusions, models and decisions." },
  { t: "Product interoperability", b: "Because engines share provenance, permissions and review mechanisms, structured material can in principle move from one to another — for example, reviewed diligence findings into valuation preparation. These connections are intended platform design, not claims of current integration." },
  { t: "Modular adoption", b: "Every engine is designed to deliver value on its own. Shared infrastructure matters more as more engines are adopted, but it is never a precondition for starting." },
];

export default function PlatformPage() {
  return (
    <>
      <PageHero eyebrow="Platform" title="One shared foundation beneath six specialist engines."
        actions={<><ButtonLink href="/#configurator">Build your configuration</ButtonLink><ButtonLink href="/products" variant="ghost">The six products</ButtonLink></>}>
        A unified financial intelligence platform does not mean a single monolithic application. It means specialist engines that share the foundations institutional finance depends on: provenance, permissions, review and auditability.
      </PageHero>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Five layers" title="From institutional data to reviewed outputs.">The architecture below is the intended platform design. Select any product to trace its inputs, shared services, outputs and potential connections.</SectionHead></Reveal>
          <div className="mt-12"><ArchitectureDiagram /></div>
        </Wrap>
      </section>

      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Layer by layer" title="What each layer is for." /></Reveal>
          <ol className="mt-12 grid gap-px border border-line bg-line md:grid-cols-2 lg:grid-cols-5">
            {LAYER_META.map((l) => (
              <li key={l.key} className="bg-graphite p-6">
                <p className="num text-amber">{l.n}</p>
                <h3 className="mt-3 font-medium text-ink">{l.title}</h3>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-ink2">{l.text}</p>
              </li>
            ))}
          </ol>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Shared infrastructure" title="The concepts that make six products one platform." /></Reveal>
          <div className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
            {PILLARS.map((p, i) => (
              <Reveal key={p.t} delay={(i % 2) * 80}>
                <div className="border-t border-line pt-6">
                  <p className="num text-sm text-amber">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-2 text-xl font-medium text-ink">{p.t}</h3>
                  <p className="mt-3 leading-relaxed text-ink2">{p.b}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Calculation integrity" title="Language models explain. Deterministic code calculates.">This distinction runs through the whole platform, and is most visible in QuantPilot AI, DealMind AI and PortfolioOS.</SectionHead></Reveal>
          <div className="mt-12 grid gap-px border border-line bg-line md:grid-cols-2">
            <div className="bg-graphite p-8">
              <h3 className="font-medium text-amber">Language models may assist with</h3>
              <ul className="mt-4 space-y-3 text-ink2">{["Document understanding and extraction support", "Research organisation and summarisation", "Plain-language explanation of results", "Drafting documentation for review", "Workflow orchestration"].map((x) => <li key={x}>— {x}</li>)}</ul>
            </div>
            <div className="bg-panel/60 p-8">
              <h3 className="font-medium text-ink">Deterministic, validated code must perform</h3>
              <ul className="mt-4 space-y-3 text-ink2">{["Backtests and simulation", "Statistical tests and risk metrics", "Valuation and financial-model arithmetic", "Portfolio allocation, exposure and attribution calculations", "Scenario sensitivities"].map((x) => <li key={x}>— {x}</li>)}</ul>
            </div>
          </div>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Example cross-product workflows" title="Connected where it helps. Never required.">All examples are illustrative. Not every institution uses every module, and not every workflow requires all six.</SectionHead></Reveal>
          <div className="mt-12"><WorkflowViz /></div>
        </Wrap>
      </section>

      <section className="border-t border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Modular adoption & deployment" title="Begin with one engine. Expand later.">Possible deployment approaches are proposals for discussion; none is presented as currently available.</SectionHead></Reveal>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEPLOYMENTS.map((d) => (
              <li key={d.t} className="border-t border-line pt-4"><p className="font-medium text-ink">{d.t}</p><p className="mt-2 text-[0.9rem] leading-relaxed text-ink2">{d.b}</p></li>
            ))}
          </ul>
        </Wrap>
      </section>
      <CtaBand />
    </>
  );
}
