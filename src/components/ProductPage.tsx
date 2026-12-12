import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/data/types";
import { PRODUCT_MAP } from "@/data/products";
import { INDUSTRIES } from "@/data/industries";
import { BulletList, ButtonLink, CtaBand, Faq, SectionHead, Wrap } from "./ui";
import { Reveal } from "./Reveal";
import { ProductIcon } from "./ProductIcon";
import { MiniPreview } from "./MiniPreviews";
import { ProductPreview } from "./ProductPreview";
import { StepTimeline } from "./StepTimeline";
import { AgentsBehindPlatform } from "./AgentsBehindPlatform";

const SIGNATURE_FIRST = ["quantpilot", "audittrail", "signalforge"];

function Signature({ p }: { p: Product }) {
  const s = p.signature;
  return (
    <section className="border-y border-line bg-surface py-20 sm:py-28">
      <Wrap>
        <Reveal>
          <SectionHead eyebrow={s.eyebrow} title={s.title}>{s.intro}</SectionHead>
        </Reveal>
        <div className={`mt-12 grid gap-px border border-line bg-line ${s.columns.length === 2 ? "md:grid-cols-2" : s.columns.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2 lg:grid-cols-4"}`}>
          {s.columns.map((c, i) => (
            <div key={c.heading} className={`p-6 sm:p-8 ${i === 0 ? "bg-graphite" : "bg-panel/60"}`}>
              <h3 className="font-medium" style={{ color: p.accent }}>{c.heading}</h3>
              <ul className="mt-4 space-y-3">
                {c.items.map((it) => (
                  <li key={it} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink2">
                    <span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0" style={{ background: p.accent }} />
                    {it}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {s.footnote && <p className="mt-6 max-w-3xl border-l-2 border-amber pl-4 text-[0.9375rem] leading-relaxed text-ink2">{s.footnote}</p>}
      </Wrap>
    </section>
  );
}

export function ProductPage({ p }: { p: Product }) {
  const enquire = `/contact?products=${p.slug}#enquiry`;
  const sigFirst = SIGNATURE_FIRST.includes(p.slug);
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: p.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* 1 Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div aria-hidden className="grid-bg grid-fade absolute inset-0 opacity-60" />
        <div aria-hidden className="absolute -right-32 -top-32 h-[480px] w-[480px] rounded-full blur-3xl" style={{ background: `${p.accent}10` }} />
        <Wrap className="relative pb-16 pt-14 sm:pt-20 lg:pb-24">
          <nav aria-label="Breadcrumb" className="num mb-8 text-[0.75rem] text-muted">
            <Link href="/products" className="hover:text-amber">Products</Link> <span aria-hidden>/</span> <span className="text-ink2">{p.name}</span>
          </nav>
          <div className={p.hero.layout === "split" ? "grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]" : ""}>
            <div className={p.hero.layout === "stack" ? "max-w-4xl" : ""}>
              <p className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center border border-line bg-graphite" style={{ color: p.accent }}><ProductIcon slug={p.slug} size={20} /></span>
                <span className="num text-[0.75rem] uppercase tracking-[0.14em] text-ink2">{p.name} · {p.category}</span>
              </p>
              <h1 className="display mt-7 text-[2.75rem] text-ink sm:text-[4.25rem]">{p.hero.headline}</h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink2">{p.hero.intro}</p>
              <p className="mt-4 text-[0.9375rem] italic text-muted">{p.positioning}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <ButtonLink href={enquire}>Enquire about {p.name}</ButtonLink>
                <ButtonLink href="#how" variant="ghost">See how it works</ButtonLink>
                <ButtonLink href={`/demo/${p.slug}`} variant="ghost" className="!border-amber/70 !text-amber">Open Live Demo</ButtonLink>
              </div>
            </div>
            <div className={p.hero.layout === "split" ? "" : "mt-14"}>
              <div className="panel p-2 sm:p-3"><MiniPreview slug={p.slug} /></div>
            </div>
          </div>
        </Wrap>
      </section>

      {/* 2 Problem */}
      <section className="py-20 sm:py-28">
        <Wrap>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
            <Reveal>
              <SectionHead eyebrow="The professional problem" title="Where the friction occurs.">
                <p><span className="text-ink">Who experiences it: </span>{p.problem.who}</p>
                <p className="mt-4"><span className="text-ink">The current workflow: </span>{p.problem.current}</p>
              </SectionHead>
            </Reveal>
            <Reveal delay={100}>
              <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Friction points</p>
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {p.problem.friction.map((f, i) => (
                  <li key={f} className="flex gap-4 py-3.5 text-ink2"><span className="num text-[0.75rem] text-amber">{String(i + 1).padStart(2, "0")}</span>{f}</li>
                ))}
              </ul>
              <p className="mt-6 leading-relaxed text-ink2"><span className="text-ink">Why it matters: </span>{p.problem.why}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {p.problem.consequences.map((c) => <li key={c} className="border border-neg/40 px-2.5 py-1 text-[0.8125rem] text-ink2">{c}</li>)}
              </ul>
            </Reveal>
          </div>
        </Wrap>
      </section>

      {sigFirst && <Signature p={p} />}

      {/* 3 Role */}
      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow={`The role of ${p.name}`} title="What it supports, what it assists — and what stays with professionals." /></Reveal>
          <div className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-3">
            {([
              ["What it does", p.capabilityGroups.join(" · ")],
              ["Who uses it", p.userGroups.join(", ")],
              ["What it produces", p.outputs.map((o) => o.title).join(", ")],
            ] as const).map(([label, text]) => (
              <div key={label} className="bg-graphite p-5">
                <p className="num text-[0.6875rem] uppercase tracking-wider" style={{ color: p.accent }}>{label}</p>
                <p className="mt-2 text-[0.9rem] leading-relaxed text-ink2">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-px border border-line bg-line md:grid-cols-2 lg:grid-cols-4">
            {([
              ["Supports", p.role.supports, "amber"],
              ["Automates or assists", p.role.assists, "amber"],
              ["Requires professional review", p.role.review, "neg"],
              ["Depends on data & integrations", p.role.depends, "neu"],
            ] as const).map(([t, items, tone]) => (
              <div key={t} className="bg-graphite p-6">
                <h3 className="num mb-4 text-[0.75rem] uppercase tracking-wider text-ink">{t}</h3>
                <BulletList items={items as unknown as string[]} tone={tone} />
              </div>
            ))}
          </div>
        </Wrap>
      </section>

      {/* 4 Capabilities */}
      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Detailed capabilities" title={`What ${p.name} is designed to do.`} /></Reveal>
          <ol className="mt-12 grid gap-x-14 gap-y-0 md:grid-cols-2">
            {p.capabilities.map((c, i) => (
              <li key={c.title} className="grid grid-cols-[2.5rem_1fr] gap-2 border-t border-line py-6">
                <span className="num text-sm" style={{ color: p.accent }}>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-medium text-ink">{c.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink2">{c.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Wrap>
      </section>

      {!sigFirst && <Signature p={p} />}

      {/* 5 How it works */}
      <section id="how" className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="How it works" title={`The ${p.name} workflow, step by step.`}>Select a step to see what enters, what leaves and where human oversight applies.</SectionHead></Reveal>
          <div className="mt-12"><StepTimeline steps={p.steps} accent={p.accent} /></div>
        </Wrap>
      </section>

      {/* 6 Agents behind the platform */}
      <AgentsBehindPlatform agents={p.agents} accent={p.accent} productName={p.name} />

      {/* 7 Expected business value */}
      <section id="value" className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Expected business value" title="What changes for the team.">
            Intended outcomes from using {p.name} in a professional workflow — dependent on data quality, configuration and review discipline.
          </SectionHead></Reveal>
          <ol className="mt-12 grid gap-x-14 gap-y-8 md:grid-cols-2">
            {p.businessValue.map((v, i) => (
              <li key={v.title} className="flex gap-5 border-l-2 pl-5" style={{ borderColor: p.accent }}>
                <span className="num mt-0.5 text-sm" style={{ color: p.accent }}>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="text-lg font-medium text-ink">{v.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink2">{v.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Wrap>
      </section>

      {/* 8 Interface */}
      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Product interface preview" title="An interface concept you can explore.">Interactive and illustrative: every figure is sample data, and nothing here is connected to live financial systems.</SectionHead></Reveal>
          <div className="mt-10 flex flex-wrap items-center gap-3 border border-line bg-graphite p-4">
            <p className="min-w-56 flex-1 text-[0.875rem] leading-relaxed text-ink2">
              <span className="text-ink">Want to see it working?</span> The live demo workspace runs the {p.name} pipeline on three downloadable sample documents and produces a PDF report.
            </p>
            <ButtonLink href={`/demo/${p.slug}`}>Open the live demo</ButtonLink>
          </div>
          <div className="mt-8"><ProductPreview slug={p.slug} /></div>
        </Wrap>
      </section>

      {/* 7 Outputs */}
      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Example outputs" title="The kind of work it could help produce." /></Reveal>
          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {p.outputs.map((o) => (
              <article key={o.title} className="panel flex flex-col p-6">
                <p className="num text-[0.6875rem] uppercase tracking-wider text-amber">{o.label}</p>
                <h3 className="mt-3 text-lg font-medium text-ink">{o.title}</h3>
                <ul className="num mt-4 space-y-2.5 border-t border-line pt-4 text-[0.8125rem] leading-relaxed text-ink2">
                  {o.lines.map((l) => <li key={l}>{l}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </Wrap>
      </section>

      {/* 8–9 Users & industries */}
      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <div className="grid gap-16 lg:grid-cols-2">
            <div>
              <Reveal><SectionHead eyebrow="Target users" title="Who works with it." className="max-w-xl" /></Reveal>
              <dl className="mt-8 divide-y divide-line border-y border-line">
                {p.userRoles.map((u) => (
                  <div key={u.role} className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                    <dt className="font-medium text-ink">{u.role}</dt>
                    <dd className="text-[0.9375rem] text-ink2">{u.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <Reveal><SectionHead eyebrow="Industry applications" title="Where it fits in the ecosystem." className="max-w-xl" /></Reveal>
              <ul className="mt-8 divide-y divide-line border-y border-line">
                {p.industries.map((x) => {
                  const ind = INDUSTRIES.find((i) => i.slug === x.slug);
                  return (
                    <li key={x.slug}>
                      <Link href={`/solutions/${x.slug}`} className="group flex items-center justify-between gap-4 py-4">
                        <span>
                          <span className="block font-medium text-ink group-hover:text-amber">{ind?.name ?? x.slug}</span>
                          <span className="text-[0.9rem] text-ink2">{x.text}</span>
                        </span>
                        <ArrowRight size={16} aria-hidden className="shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-amber" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </Wrap>
      </section>

      {/* 10 Connections */}
      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Platform connections" title={`How ${p.name} may connect with the other engines.`}>Proposed workflow connections in the intended platform design — not live integrations. Each engine remains usable on its own.</SectionHead></Reveal>
          <ul className="mt-12 grid gap-4 md:grid-cols-2">
            {p.connections.map((c) => {
              const o = PRODUCT_MAP[c.slug];
              return (
                <li key={c.slug}>
                  <Link href={`/products/${c.slug}`} className="hover-lift flex h-full gap-4 border border-line bg-graphite p-5">
                    <span style={{ color: o.accent }} className="mt-1 shrink-0"><ProductIcon slug={c.slug} size={22} /></span>
                    <span>
                      <span className="font-medium text-ink">{p.name} <span className="text-amber">↔</span> {o.name}</span>
                      <span className="mt-1.5 block text-[0.9375rem] leading-relaxed text-ink2">{c.why}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Wrap>
      </section>

      {/* 11 Data */}
      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Data & integration requirements" title="What it needs — and what is not claimed." /></Reveal>
          <div className="mt-12 grid gap-px border border-line bg-line md:grid-cols-2 lg:grid-cols-5">
            {([
              ["Uploaded data", p.data.uploaded],
              ["Licensed data", p.data.licensed],
              ["Approved external data", p.data.external],
              ["Potential integrations", p.data.integrations],
              ["Dependencies", p.data.dependencies],
            ] as const).map(([t, items]) => (
              <div key={t} className="bg-graphite p-5">
                <h3 className="num mb-3 text-[0.6875rem] uppercase tracking-wider text-amber">{t}</h3>
                <ul className="space-y-2.5 text-[0.875rem] leading-relaxed text-ink2">{items.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[0.8125rem] text-muted">No connector is described as available unless it has been implemented and tested.</p>
        </Wrap>
      </section>

      {/* 12 Governance */}
      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal><SectionHead eyebrow="Governance & human oversight" title="Reviewable by design." /></Reveal>
          <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
            <div className="border-l-2 border-amber pl-6">
              <h3 className="num text-[0.75rem] uppercase tracking-wider text-amber">Why source traceability matters</h3>
              <p className="mt-3 text-lg leading-relaxed text-ink">{p.governance.traceability}</p>
            </div>
            <div className="grid gap-8 sm:grid-cols-3">
              {([["How outputs are reviewed", p.governance.review, "amber"], ["Where approval is needed", p.governance.approvals, "amber"], ["What it should not decide", p.governance.notDecide, "neg"]] as const).map(([t, items, tone]) => (
                <div key={t}>
                  <h3 className="num mb-3 text-[0.6875rem] uppercase tracking-wider text-ink">{t}</h3>
                  <BulletList items={items as unknown as string[]} tone={tone} />
                </div>
              ))}
            </div>
          </div>
          <p className="mt-10 max-w-3xl text-[0.875rem] leading-relaxed text-muted">AI-generated summaries can contain errors. Outputs depend on input data and assumptions and require professional review. Human professionals remain responsible for important financial and institutional decisions.</p>
        </Wrap>
      </section>

      {/* 13 FAQ */}
      <section className="border-t border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
            <SectionHead eyebrow="FAQ" title={`Questions about ${p.name}.`} />
            <Faq items={p.faqs} />
          </div>
        </Wrap>
      </section>

      {/* 14 CTA */}
      <CtaBand
        title={`Discuss ${p.name} for your institution.`}
        text={`Tell us about your workflow and the data you work with. Your enquiry will arrive with ${p.name} pre-selected.`}
        primary={{ href: enquire, label: `Enquire about ${p.name}` }}
        secondary={{ href: "/#configurator", label: "Build a configuration" }}
      />
    </>
  );
}
