import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { INDUSTRIES, getIndustry } from "@/data/industries";
import { PRODUCT_MAP } from "@/data/products";
import { BulletList, ButtonLink, CtaBand, PageHero, SectionHead, Wrap } from "@/components/ui";
import { ProductIcon } from "@/components/ProductIcon";
import { Reveal } from "@/components/Reveal";

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ slug: i.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const i = getIndustry(slug);
  if (!i) return {};
  return {
    title: `${i.name} — ${i.headline}`,
    description: `${i.short} ${i.description.slice(0, 120)}…`,
    alternates: { canonical: `/solutions/${i.slug}` },
    openGraph: { title: `${i.name} | UNIFIN`, description: i.short, url: `/solutions/${i.slug}`, type: "website" },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = getIndustry(slug);
  if (!i) notFound();
  const cfgHref = `/contact?products=${i.exampleConfig.products.join(",")}#enquiry`;
  const relatedHref = `/contact?products=${i.products.map((p) => p.slug).join(",")}#enquiry`;

  return (
    <>
      <PageHero eyebrow={`Solutions · ${i.name}`} title={i.headline}
        actions={<><ButtonLink href={cfgHref}>Discuss this configuration</ButtonLink><ButtonLink href="/industries" variant="ghost">All industries</ButtonLink></>}>
        {i.description}
      </PageHero>

      <section className="py-20 sm:py-28">
        <Wrap>
          <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
            <Reveal>
              <h2 className="eyebrow">Typical workflows</h2>
              <ul className="mt-5 flex flex-wrap gap-2">{i.workflows.map((w) => <li key={w} className="border border-line px-3 py-1.5 text-[0.9rem] text-ink2">{w}</li>)}</ul>
            </Reveal>
            <Reveal delay={100}>
              <h2 className="eyebrow">Important problems</h2>
              <div className="mt-5"><BulletList items={i.challenges} tone="neg" /></div>
            </Reveal>
          </div>
        </Wrap>
      </section>

      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Relevant products" title="Which engines may help — and what each does here.">Not every institution needs every product. Start where the workflow is most pressing.</SectionHead></Reveal>
          <ul className="mt-12 grid gap-px border border-line bg-line md:grid-cols-2">
            {i.products.map((p) => {
              const prod = PRODUCT_MAP[p.slug];
              return (
                <li key={p.slug} className="bg-graphite">
                  <Link href={`/products/${p.slug}`} className="group flex h-full gap-4 p-6 hover:bg-panel/60">
                    <span style={{ color: prod.accent }} className="mt-1 shrink-0"><ProductIcon slug={p.slug} size={24} /></span>
                    <span>
                      <span className="flex items-center gap-2 text-lg font-medium text-ink group-hover:text-amber">{prod.name}<ArrowRight size={15} aria-hidden /></span>
                      <span className="num block text-[0.6875rem] uppercase tracking-wider text-muted">{prod.category}</span>
                      <span className="mt-3 block text-[0.9375rem] leading-relaxed text-ink2">{p.role}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <div className="border-l-2 border-amber pl-5"><p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Used independently</p><p className="mt-2 leading-relaxed text-ink2">{i.independent}</p></div>
            <div className="border-l-2 border-line pl-5"><p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Used together</p><p className="mt-2 leading-relaxed text-ink2">{i.together}</p></div>
          </div>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap>
          <div className="grid gap-14 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
            <div>
              <Reveal><SectionHead eyebrow="Illustrative workflow" title={i.workflow.name} /></Reveal>
              <ol className="mt-10 space-y-0 border-l border-line">
                {i.workflow.steps.map((s, n) => {
                  const p = PRODUCT_MAP[s.product];
                  return (
                    <li key={n} className="relative pb-8 pl-8 last:pb-0">
                      <span aria-hidden className="num absolute -left-[13px] top-0 flex h-[26px] w-[26px] items-center justify-center border border-amber bg-obsidian text-[0.75rem] text-amber">{n + 1}</span>
                      <Link href={`/products/${s.product}`} className="font-medium text-ink hover:text-amber">{p.name}</Link>
                      <p className="mt-1 text-ink2">{s.text}</p>
                    </li>
                  );
                })}
                <li className="relative pl-8 pt-8">
                  <span aria-hidden className="absolute -left-[5px] top-8 h-2.5 w-2.5 bg-amber" />
                  <p className="text-ink">Human review and decision</p>
                  <p className="text-[0.875rem] text-muted">Outputs return to accountable professionals at each stage.</p>
                </li>
              </ol>
              <p className="mt-6 text-[0.8125rem] text-muted">Illustrative workflow — not every institution will follow it, and not every step requires every module.</p>
            </div>
            <div className="space-y-8">
              <div className="panel p-6">
                <p className="eyebrow">Example configuration</p>
                <p className="mt-3 text-lg text-ink">{i.exampleConfig.name}</p>
                <ul className="mt-3 flex flex-wrap gap-2">{i.exampleConfig.products.map((s) => <li key={s} className="border border-amber/50 bg-[rgba(210,166,83,0.08)] px-3 py-1 text-[0.8125rem] text-ink">{PRODUCT_MAP[s].name}</li>)}</ul>
                <p className="mt-3 text-[0.875rem] text-ink2">{i.exampleConfig.note} This is not a mandatory bundle.</p>
                <Link href={cfgHref} className="btn btn-ghost mt-5">Discuss this configuration <ArrowRight size={15} aria-hidden /></Link>
              </div>
              <div>
                <p className="eyebrow">Specific benefits</p>
                <div className="mt-4"><BulletList items={i.benefits} /></div>
                <p className="mt-4 text-[0.8125rem] text-muted">Benefits describe intended workflow improvements; no measured results are claimed.</p>
              </div>
              {i.caution && <p className="border-l-2 border-neg pl-4 text-[0.9rem] leading-relaxed text-ink2">{i.caution}</p>}
            </div>
          </div>
        </Wrap>
      </section>

      <CtaBand
        title={`Discuss UNIFIN for ${i.name.toLowerCase()}.`}
        text="Tell us how your team works and which engines you want to explore. Relevant products will be pre-selected in the enquiry form."
        primary={{ href: relatedHref, label: "Discuss your requirements" }}
        secondary={{ href: "/products", label: "Explore all products" }}
      />
    </>
  );
}
