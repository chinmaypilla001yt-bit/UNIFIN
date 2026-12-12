import Link from "next/link";
import { Logo } from "./Logo";
import { PRODUCTS } from "@/data/products";
import { INDUSTRIES } from "@/data/industries";

export function Footer() {
  const col = "space-y-3 text-[0.9375rem]";
  const a = "text-ink2 hover:text-amber py-1 inline-block";
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-sm leading-relaxed text-ink2">
              Unified Financial Intelligence OS. One financial intelligence infrastructure. Six specialised engines. Configured around the way your institution works.
            </p>
            <Link href="/contact" className="btn btn-ghost mt-6">Discuss your requirements</Link>
          </div>
          <nav aria-label="Products">
            <p className="eyebrow mb-4">Products</p>
            <ul className={col}>
              {PRODUCTS.map((p) => (
                <li key={p.slug}><Link className={a} href={`/products/${p.slug}`}>{p.name}</Link></li>
              ))}
              <li><Link className={a} href="/products">All products</Link></li>
            </ul>
          </nav>
          <nav aria-label="Solutions">
            <p className="eyebrow mb-4">Solutions</p>
            <ul className={col}>
              {INDUSTRIES.map((i) => (
                <li key={i.slug}><Link className={a} href={`/solutions/${i.slug}`}>{i.name}</Link></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Company">
            <p className="eyebrow mb-4">Explore</p>
            <ul className={col}>
              <li><Link className={a} href="/platform">Platform</Link></li>
              <li><Link className={a} href="/solutions">Solutions</Link></li>
              <li><Link className={a} href="/industries">Industries</Link></li>
              <li><Link className={a} href="/industries#integrated-demos">Integrated industry demos</Link></li>
              <li><Link className={a} href="/security">Security</Link></li>
              <li><Link className={a} href="/company">Company</Link></li>
              <li><Link className={a} href="/contact">Contact</Link></li>
            </ul>
          </nav>
        </div>
        <div className="mt-14 border-t border-line pt-8 text-[0.8125rem] leading-relaxed text-muted">
          <p className="max-w-4xl">
            UNIFIN is presented as a product vision and platform concept. Interfaces, data and figures shown on this site are illustrative and use fictional entities and hypothetical data. Nothing here represents live integrations, customer deployments, investment performance, certifications or regulatory approval. Outputs of AI-assisted tools require professional review; professionals remain responsible for financial and institutional decisions. Nothing on this site is investment, legal or compliance advice.
          </p>
          <p className="mt-4">© UNIFIN</p>
        </div>
      </div>
    </footer>
  );
}
