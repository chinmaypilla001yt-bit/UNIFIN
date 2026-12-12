import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PRODUCTS, getProduct } from "@/data/products";
import { Wrap } from "@/components/ui";
import { ProductIcon } from "@/components/ProductIcon";
import { DemoWorkspace } from "@/components/demo/DemoWorkspace";
import { DEMOS } from "@/lib/demo";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const demo = DEMOS[slug as keyof typeof DEMOS];
  if (!demo) return {};
  return {
    title: `${demo.name} live demo — ${demo.title}`,
    description: `${demo.lead} Sample documents and calculations run in your browser.`,
    alternates: { canonical: `/demo/${demo.slug}` },
    openGraph: { title: `${demo.name} live demo | UNIFIN`, description: demo.lead, url: `/demo/${demo.slug}`, type: "website" },
  };
}

export default async function DemoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProduct(slug);
  const demo = DEMOS[slug as keyof typeof DEMOS];
  if (!p || !demo) notFound();

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div aria-hidden className="grid-bg grid-fade absolute inset-0 opacity-50" />
        <Wrap className="relative pb-10 pt-10 sm:pt-14">
          <nav aria-label="Breadcrumb" className="num mb-6 flex flex-wrap items-center gap-2 text-[0.75rem] text-muted">
            <Link href="/products" className="hover:text-amber">Products</Link>
            <span aria-hidden>/</span>
            <Link href={`/products/${demo.slug}`} className="hover:text-amber">{demo.name}</Link>
            <span aria-hidden>/</span>
            <Link href="/demo" className="hover:text-amber">Live demos</Link>
            <span aria-hidden>/</span>
            <span className="text-ink2">Workspace</span>
          </nav>
          <p className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center border border-line bg-graphite" style={{ color: demo.accent }}>
              <ProductIcon slug={p.slug} size={20} />
            </span>
            <span className="num text-[0.6875rem] uppercase tracking-[0.14em] text-ink2">{demo.name} · {demo.title}</span>
          </p>
          <h1 className="display mt-6 max-w-4xl text-[2.25rem] text-ink sm:text-[3.4rem]">{demo.demoScope}, run on your own files.</h1>
          <p className="mt-5 max-w-3xl text-[1.0625rem] leading-relaxed text-ink2">{demo.lead}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/products/${demo.slug}`} className="btn btn-ghost">
              Read the {demo.name} overview <ArrowRight size={15} aria-hidden />
            </Link>
            <Link href="/demo" className="btn btn-ghost">All six demos</Link>
          </div>
        </Wrap>
      </section>

      <section className="py-10 sm:py-14">
        <Wrap>
          <DemoWorkspace slug={p.slug} />
        </Wrap>
      </section>
    </>
  );
}
