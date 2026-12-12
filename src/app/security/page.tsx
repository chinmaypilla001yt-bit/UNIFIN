import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { BulletList, ButtonLink, CtaBand, Faq, PageHero, SectionHead, Wrap } from "@/components/ui";
import { SECURITY_SECTIONS } from "@/data/site";

export const metadata: Metadata = {
  title: "Security, privacy & governance",
  description: "UNIFIN's intended security, privacy and governance principles for confidential financial information — stated precisely, with no unverified certifications or guarantees.",
  alternates: { canonical: "/security" },
};

export default function SecurityPage() {
  return (
    <>
      <PageHero eyebrow="Security" title="Trust is earned with precision, not adjectives."
        actions={<><ButtonLink href="/contact">Ask a security question</ButtonLink></>}>
        Financial institutions handle confidential information. This page describes the principles UNIFIN&apos;s architecture is designed around, and is careful to separate intent from verified fact.
      </PageHero>

      <section className="py-16 sm:py-20">
        <Wrap>
          <div className="flex gap-4 border border-amber/50 bg-[rgba(210,166,83,0.06)] p-6">
            <ShieldAlert className="mt-1 shrink-0 text-amber" aria-hidden />
            <div className="space-y-3 text-[0.9375rem] leading-relaxed text-ink2">
              <p className="text-lg text-ink">Current status, stated plainly.</p>
              <p>UNIFIN is presented as a product vision and platform concept. Everything below describes <strong className="text-ink">intended architecture and security principles</strong> unless it is explicitly marked as verified. This public website does not process customer data and has no login or accounts.</p>
              <p>UNIFIN does not claim SOC 2, ISO 27001, regulatory approval, bank-grade certification, or any independent audit. It does not claim absolute security, nor that customer data is never used for model training — that can only be stated after the relevant provider contracts and technical configuration have been verified for a specific deployment.</p>
            </div>
          </div>
        </Wrap>
      </section>

      <section className="pb-20 sm:pb-28">
        <Wrap>
          <div className="grid gap-12 lg:grid-cols-[240px_1fr]">
            <nav aria-label="Security topics" className="hidden lg:block">
              <ul className="sticky top-24 space-y-1 border-l border-line text-[0.875rem]">
                {SECURITY_SECTIONS.map((s) => <li key={s.id}><a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-1.5 pl-4 text-ink2 hover:border-amber hover:text-ink">{s.t}</a></li>)}
                <li><a href="#questions" className="-ml-px block border-l border-transparent py-1.5 pl-4 text-ink2 hover:border-amber hover:text-ink">Questions & contact</a></li>
              </ul>
            </nav>
            <div className="divide-y divide-line border-y border-line">
              {SECURITY_SECTIONS.map((s, i) => (
                <section key={s.id} id={s.id} className="scroll-mt-24 py-10">
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="num text-sm text-amber">{String(i + 1).padStart(2, "0")}</span>
                    <h2 className="text-2xl font-medium text-ink">{s.t}</h2>
                    <span className="num border border-line px-2 py-0.5 text-[0.6875rem] uppercase tracking-wider text-ink2">{s.status}</span>
                  </div>
                  <div className="mt-5 grid gap-6 md:grid-cols-2">
                    <div><p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Intended principle</p><p className="mt-2 leading-relaxed text-ink">{s.intended}</p></div>
                    <div><p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Important qualification</p><p className="mt-2 leading-relaxed text-ink2">{s.more}</p></div>
                  </div>
                </section>
              ))}
            </div>
          </div>
        </Wrap>
      </section>

      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <Wrap>
          <SectionHead eyebrow="What we do not claim" title="Stated explicitly." />
          <div className="mt-10 max-w-3xl">
            <BulletList tone="neg" items={["Any security certification or independent audit", "Regulatory approval, or that using UNIFIN makes an institution compliant with any law or framework", "Absolute or guaranteed security", "That customer data is never used for model training (unverified)", "That any proposed deployment model or integration is currently available", "That AI-assisted outputs are error-free or replace professional judgement"]} />
          </div>
        </Wrap>
      </section>

      <section id="questions" className="scroll-mt-24 py-20 sm:py-28">
        <Wrap>
          <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
            <SectionHead eyebrow="Security questions" title="Questions and contact.">
              We welcome detailed institutional due-diligence questions. Use the enquiry form and describe your requirements.
              <span className="mt-6 block"><ButtonLink href="/contact">Contact us</ButtonLink></span>
            </SectionHead>
            <Faq items={[
              { q: "Is UNIFIN certified or audited?", a: "No certification or independent audit is claimed. If and when any is obtained, it will be stated with its scope and date." },
              { q: "Will you use our data to train models?", a: "We make no claim either way on this site. It depends on provider contracts and technical configuration, which would need to be verified and agreed for your deployment." },
              { q: "Where would our data be hosted?", a: "Hosting and regional arrangements are deployment considerations discussed during requirements conversations; none is stated as available here." },
              { q: "Does UNIFIN make compliance decisions?", a: "No. AuditTrail AI supports governance and oversight records. Legal, compliance and risk determinations remain with professionals." },
            ]} />
          </div>
        </Wrap>
      </section>
      <CtaBand />
    </>
  );
}
