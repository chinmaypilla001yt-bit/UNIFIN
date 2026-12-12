import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Plus } from "lucide-react";

export function Wrap({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1280px] px-5 sm:px-8 ${className}`}>{children}</div>;
}

export function SectionHead({
  eyebrow,
  title,
  children,
  className = "",
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <div className={`max-w-3xl ${className}`}>
      {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
      <Tag className="h-section text-[2rem] text-ink sm:text-[2.6rem] lg:text-[3rem]">{title}</Tag>
      {children && <div className="mt-5 text-[1.0625rem] leading-relaxed text-ink2">{children}</div>}
    </div>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  className?: string;
}) {
  return (
    <Link href={href} className={`btn ${variant === "primary" ? "btn-primary" : "btn-ghost"} group ${className}`}>
      {children}
      <ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export function IllustrativeTag({ text = "Illustrative interface · Sample data" }: { text?: string }) {
  return (
    <span className="num inline-flex items-center gap-2 rounded-sm border border-line bg-obsidian/60 px-2 py-1 text-[0.6875rem] uppercase tracking-[0.1em] text-ink2">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-amber" />
      {text}
    </span>
  );
}

export function CtaBand({
  title = "Build your institution's financial intelligence stack.",
  text = "Tell us how your team works, which workflows matter most and which specialist capabilities you want to bring together.",
  primary = { href: "/contact", label: "Discuss your requirements" },
  secondary = { href: "/products", label: "Explore all products" },
}: {
  title?: string;
  text?: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="relative overflow-hidden border-t border-line">
      <div aria-hidden className="grid-bg grid-fade absolute inset-0 opacity-70" />
      <Wrap className="relative py-24 sm:py-32">
        <div className="max-w-3xl">
          <h2 className="display text-[2.5rem] text-ink sm:text-[3.75rem]">{title}</h2>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink2">{text}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href={primary.href}>{primary.label}</ButtonLink>
            <ButtonLink href={secondary.href} variant="ghost">
              {secondary.label}
            </ButtonLink>
          </div>
        </div>
      </Wrap>
    </section>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((f) => (
        <details key={f.q} className="group">
          <summary className="flex min-h-14 items-center justify-between gap-6 py-5 text-left text-[1.0625rem] font-medium text-ink hover:text-amber">
            <span>{f.q}</span>
            <Plus aria-hidden size={20} className="faq-plus shrink-0 text-amber transition-transform duration-200" />
          </summary>
          <p className="max-w-3xl pb-6 leading-relaxed text-ink2">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function BulletList({ items, tone = "amber" }: { items: string[]; tone?: "amber" | "pos" | "neg" | "neu" }) {
  const c = { amber: "bg-amber", pos: "bg-pos", neg: "bg-neg", neu: "bg-neu" }[tone];
  return (
    <ul className="space-y-3">
      {items.map((t) => (
        <li key={t} className="flex gap-3 leading-relaxed text-ink2">
          <span aria-hidden className={`mt-[0.6em] h-1 w-3 shrink-0 ${c}`} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

export function PageHero({
  eyebrow,
  title,
  children,
  actions,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div aria-hidden className="grid-bg grid-fade absolute inset-0 opacity-60" />
      <Wrap className="relative pb-16 pt-20 sm:pb-24 sm:pt-28">
        <p className="eyebrow mb-5">{eyebrow}</p>
        <h1 className="display max-w-4xl text-[2.75rem] text-ink sm:text-[4.25rem]">{title}</h1>
        {children && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-ink2">{children}</div>}
        {actions && <div className="mt-9 flex flex-wrap gap-3">{actions}</div>}
      </Wrap>
    </section>
  );
}
