import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { DEMOS } from "@/lib/demo";
import { SectionHead, Wrap, ButtonLink } from "./ui";
import { Reveal } from "./Reveal";
import { ProductIcon } from "./ProductIcon";
import { MiniPreview } from "./MiniPreviews";

export function DemoShowcase() {
  return (
    <section id="live-demos" className="border-y border-line bg-surface py-24 sm:py-32">
      <Wrap>
        <Reveal>
          <SectionHead eyebrow="Interactive demonstrations" title="Experience Financial Intelligence in Action.">
            Explore our AI-powered financial intelligence platforms. Upload sample data, interact with specialised agents and experience how complex financial workflows can be transformed into structured, actionable insights.
          </SectionHead>
        </Reveal>

        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PRODUCTS.map((p, i) => {
            const demo = DEMOS[p.slug];
            return (
              <Reveal key={p.slug} delay={(i % 3) * 70}>
                <article className="hover-lift flex h-full flex-col border border-line bg-graphite">
                  <div className="border-b border-line p-2.5">
                    <div className="pointer-events-none">
                      <MiniPreview slug={p.slug} />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2.5">
                      <span style={{ color: p.accent }}><ProductIcon slug={p.slug} size={18} /></span>
                      <h3 className="text-[1.0625rem] font-medium text-ink">{p.name}</h3>
                    </div>
                    <p className="mt-2 text-[0.875rem] leading-relaxed text-ink2">{p.positioning}</p>
                    <p className="mt-2 flex-1 text-[0.8125rem] leading-relaxed text-muted">{demo.demoScope}</p>
                    <p className="num mt-4 flex items-center gap-2 text-[0.5625rem] uppercase tracking-[0.12em] text-amber">
                      <Play size={11} aria-hidden /> Interactive · runs in your browser
                    </p>
                    <Link href={`/demo/${p.slug}`} className="btn btn-ghost mt-3">
                      Explore live demo <ArrowRight size={15} aria-hidden />
                    </Link>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/demo">Explore all product demos</ButtonLink>
          <ButtonLink href="/industries#integrated-demos" variant="ghost">Explore integrated industry demos</ButtonLink>
        </div>
      </Wrap>
    </section>
  );
}
