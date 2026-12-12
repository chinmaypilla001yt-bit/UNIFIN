import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download, FileText, Upload } from "lucide-react";
import { PageHero, SectionHead, Wrap, ButtonLink } from "@/components/ui";
import { ProductIcon } from "@/components/ProductIcon";
import { DEMO_LIST } from "@/lib/demo";

export const metadata: Metadata = {
  title: "Interactive product demos",
  description:
    "Run all six UNIFIN product demonstrations in your browser with fictional sample documents: DealMind AI, QuantPilot AI, DiligenceOS, SignalForge, AuditTrail AI and PortfolioOS.",
  alternates: { canonical: "/demo" },
};

export default function DemoOverviewPage() {
  return (
    <>
      <PageHero
        eyebrow="Interactive demonstrations"
        title="Six workspaces you can run yourself."
        actions={
          <>
            <ButtonLink href="/products">Explore the six products</ButtonLink>
            <ButtonLink href="/contact" variant="ghost">Talk to us about a pilot</ButtonLink>
          </>
        }
      >
        Every product has a working workspace: download the fictional sample documents, upload them, watch each agent process them and read the results the calculations produce. Everything runs in your browser against the files you provide.
      </PageHero>

      <section className="py-16 sm:py-24">
        <Wrap>
          <div className="grid gap-3 border border-line bg-graphite p-4 sm:grid-cols-3">
            {[
              { icon: <Download size={16} aria-hidden />, t: "Download", b: "Eighteen fictional sample PDFs and supporting CSV datasets, generated on request." },
              { icon: <Upload size={16} aria-hidden />, t: "Upload", b: "Documents are read in this browser. Text is extracted locally; nothing is sent to a server." },
              { icon: <FileText size={16} aria-hidden />, t: "Analyse and report", b: "Agents show their inputs and outputs, and each run produces a downloadable PDF report." },
            ].map((x) => (
              <div key={x.t} className="flex gap-3">
                <span className="mt-0.5 shrink-0 text-amber">{x.icon}</span>
                <div>
                  <p className="num text-[0.625rem] uppercase tracking-[0.12em] text-ink">{x.t}</p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink2">{x.b}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {DEMO_LIST.map((d) => (
              <article key={d.slug} className="hover-lift flex flex-col border border-line bg-graphite p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center border border-line bg-obsidian/60" style={{ color: d.accent }}>
                    <ProductIcon slug={d.slug} size={20} />
                  </span>
                  <span className="num text-[0.5625rem] uppercase tracking-[0.12em] text-muted">{d.category}</span>
                </div>
                <h2 className="mt-4 text-lg font-medium text-ink">{d.name}</h2>
                <p className="mt-1 text-[0.8125rem] italic text-muted">{d.title}</p>
                <p className="mt-3 flex-1 text-[0.875rem] leading-relaxed text-ink2">{d.demoScope}</p>
                <p className="num mt-3 text-[0.625rem] uppercase tracking-wider text-muted">{d.docs.length} sample documents</p>
                <Link href={`/demo/${d.slug}`} className="btn btn-ghost mt-4">
                  Open workspace <ArrowRight size={15} aria-hidden />
                </Link>
              </article>
            ))}
          </div>

          <div className="mt-14 max-w-3xl border-l-2 border-amber pl-5">
            <SectionHead eyebrow="What is simulated" title="Honest about the boundary." as="h3">
              The calculations run for real on the documents you upload. What is not implemented is a production AI service: no language model is called, no external data provider is connected and no document leaves your browser. Agent activity shows extraction, rules and arithmetic — never invented reasoning.
            </SectionHead>
          </div>
        </Wrap>
      </section>
    </>
  );
}
