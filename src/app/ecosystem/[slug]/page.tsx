import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowLeftRight } from "lucide-react";
import { Wrap } from "@/components/ui";
import { PRODUCT_MAP } from "@/data/products";
import { ProductIcon } from "@/components/ProductIcon";
import { IntegratedWorkspace } from "@/components/ecosystem/IntegratedWorkspace";
import { ECO_DEMOS, ECO_LIST, isEcoSlug } from "@/lib/ecosystem/demos";

export const dynamicParams = false;

export function generateStaticParams() {
  return ECO_LIST.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!isEcoSlug(slug)) return {};
  const demo = ECO_DEMOS[slug];
  return {
    title: `${demo.title} — integrated demo`,
    description: demo.scenario,
    alternates: { canonical: `/ecosystem/${demo.slug}` },
    openGraph: { title: `${demo.title} | UNIFIN`, description: demo.scenario, url: `/ecosystem/${demo.slug}`, type: "website" },
  };
}

export default async function IntegratedDemoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isEcoSlug(slug)) notFound();
  const demo = ECO_DEMOS[slug];

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div aria-hidden className="grid-bg grid-fade absolute inset-0 opacity-50" />
        <Wrap className="relative pb-10 pt-10 sm:pt-14">
          <nav aria-label="Breadcrumb" className="num mb-6 flex flex-wrap items-center gap-2 text-[0.75rem] text-muted">
            <Link href="/ecosystem" className="hover:text-amber">Integrated ecosystem</Link>
            <span aria-hidden>/</span>
            <span className="text-ink2">{demo.navTitle}</span>
          </nav>
          <p className="num flex flex-wrap items-center gap-3 text-[0.6875rem] uppercase tracking-[0.14em] text-ink2">
            <span className="border border-amber/60 px-2 py-0.5 text-amber">Integrated demo</span>
            <span>{demo.industry}</span>
            <span className="text-muted">Fictional data</span>
          </p>
          <h1 className="display mt-5 max-w-4xl text-[2.25rem] text-ink sm:text-[3.25rem]">{demo.title}</h1>
          <p className="mt-4 max-w-3xl text-[1.0625rem] leading-relaxed text-ink2">
            {demo.scenario} The workflow runs {new Set(demo.products).size} UNIFIN products in sequence, passing structured output from one to the next, and produces one consolidated report.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-1.5">
            {demo.steps.map((s, i) => (
              <span key={s.id} className="flex items-center gap-1.5">
                {i > 0 && <ArrowRight size={11} className="text-muted" aria-hidden />}
                <span className="flex items-center gap-1.5 border border-line bg-graphite px-2 py-1">
                  <span style={{ color: PRODUCT_MAP[s.product].accent }}><ProductIcon slug={s.product} size={13} /></span>
                  <span className="num text-[0.625rem] uppercase tracking-wider text-ink2">{PRODUCT_MAP[s.product].name}</span>
                </span>
              </span>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/industries#integrated-demos" className="btn btn-ghost"><ArrowLeftRight size={15} aria-hidden /> All integrated demos</Link>
            <Link href={`/industries#integrated-demos`} className="btn btn-ghost">Other industry workflows</Link>
          </div>
        </Wrap>
      </section>

      <section className="py-10 sm:py-14">
        <Wrap>
          <IntegratedWorkspace slug={demo.slug} />
        </Wrap>
      </section>
    </>
  );
}
