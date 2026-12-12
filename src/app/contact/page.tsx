import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero, Wrap } from "@/components/ui";
import { ContactLoader } from "./loader";

export const metadata: Metadata = {
  title: "Contact — Discuss your requirements",
  description: "Start an institutional conversation about which UNIFIN products and configuration fit your workflows.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageHero eyebrow="Contact" title="Tell us how your team works.">
        This is the start of a business conversation, not a newsletter signup. Describe your workflows, choose the products that interest you — any one, several or all six — and we can discuss configuration.
      </PageHero>
      <section className="py-16 sm:py-24">
        <Wrap>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
            <div className="space-y-8 text-ink2">
              <div>
                <h2 className="eyebrow">A useful enquiry describes</h2>
                <ul className="mt-4 space-y-3">
                  {["The teams and roles involved", "The workflows that matter most", "Where information is fragmented today", "Which data and documents you work with", "Any deployment or security requirements"].map((x) => (
                    <li key={x} className="flex gap-3"><span aria-hidden className="mt-[0.7em] h-px w-4 bg-amber" />{x}</li>
                  ))}
                </ul>
              </div>
              <div className="border border-line bg-graphite p-5 text-[0.875rem] leading-relaxed">
                <p className="font-medium text-ink">Please avoid sending confidential material.</p>
                <p className="mt-2">Do not include confidential client, transaction or personal data in this form. Pricing, licensing and deployment terms are not published on this site and are discussed in conversation.</p>
              </div>
            </div>
            <Suspense fallback={<div className="panel h-96 p-8 text-muted">Loading form…</div>}>
              <ContactLoader />
            </Suspense>
          </div>
        </Wrap>
      </section>
    </>
  );
}
