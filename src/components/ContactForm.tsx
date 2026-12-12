"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2, Play } from "lucide-react";
import { PRODUCTS } from "@/data/products";
import type { ProductSlug } from "@/data/types";

const ORG_TYPES = [
  "Investment bank", "Quantitative / systematic firm", "Hedge fund", "Private equity", "Venture capital",
  "Asset manager", "Wealth manager", "Bank", "NBFC", "Financial research team", "Family office", "Other",
];
const DEPLOY = ["Not decided yet", "Shared multi-tenant SaaS", "Dedicated environment", "Private cloud", "Customer-controlled infrastructure", "Other"];

type Errors = Record<string, string>;
type Status = "idle" | "submitting" | "success";

const emptyValues = {
  fullName: "", email: "", organisation: "", jobTitle: "", organisationType: "",
  region: "", team: "", deployment: "Not decided yet", consent: false,
};

export function ContactForm({ initialProducts }: { initialProducts: ProductSlug[] }) {
  const [products, setProducts] = useState<ProductSlug[]>(initialProducts);
  const [v, setV] = useState(emptyValues);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const submittingRef = useRef(false);

  const set = (k: keyof typeof v, val: string | boolean) => setV((p) => ({ ...p, [k]: val }));
  const toggle = (s: ProductSlug) => setProducts((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]));

  const validate = () => {
    const e: Errors = {};
    if (!v.fullName.trim()) e.fullName = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = "Enter a valid work email address.";
    if (!v.organisation.trim()) e.organisation = "Enter your organisation.";
    if (!v.jobTitle.trim()) e.jobTitle = "Enter your job title.";
    if (!v.organisationType) e.organisationType = "Select an organisation type.";
    if (!v.region.trim()) e.region = "Enter your country or region.";
    if (!v.consent) e.consent = "Consent to be contacted is required.";
    return e;
  };

  const focusFirst = (e: Errors) => {
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`f-${first}`)?.focus();
  };

  const onSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (submittingRef.current || status === "submitting") return;
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => focusFirst(e));
      return;
    }
    submittingRef.current = true;
    setStatus("submitting");
    // Frontend-only demonstration: no network request is made.
    window.setTimeout(() => {
      setStatus("success");
      submittingRef.current = false;
    }, 550);
  };

  const reset = () => {
    setV(emptyValues);
    setProducts(initialProducts);
    setErrors({});
    setStatus("idle");
  };

  const field = "w-full border border-line bg-obsidian px-3.5 min-h-12 text-[0.9375rem] text-ink placeholder:text-muted transition-colors focus:border-amber focus:outline-none";
  const label = "mb-1.5 block text-[0.8125rem] font-medium text-ink";
  const err = (k: string) => (errors[k] ? <p id={`e-${k}`} className="mt-1.5 flex items-start gap-1.5 text-[0.8125rem] text-neg"><AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden />{errors[k]}</p> : null);
  const aria = (k: string) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `e-${k}` : undefined }) as const;

  if (status === "success") {
    return (
      <div role="status" aria-live="polite" className="border border-pos/50 bg-graphite p-8 sm:p-10">
        <p className="flex items-center gap-3 text-xl text-ink sm:text-2xl">
          <CheckCircle2 className="text-pos" size={24} aria-hidden />
          Your enquiry has been submitted successfully!
        </p>
        <p className="mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-ink2">
          Thank you for your interest in UNIFIN. Our team appreciates you taking the time to explore our financial intelligence solutions.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={reset} className="btn btn-ghost">
            Submit Another Enquiry
          </button>
          <Link href="/#live-demos" className="btn btn-primary">
            <Play size={15} aria-hidden /> Explore Live Demos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form id="enquiry" onSubmit={onSubmit} noValidate className="panel scroll-mt-24 p-6 sm:p-8" aria-labelledby="enq-title">
      <h2 id="enq-title" className="text-2xl font-medium text-ink">Institutional enquiry</h2>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div><label className={label} htmlFor="f-fullName">Full name</label><input id="f-fullName" className={field} autoComplete="name" value={v.fullName} onChange={(e) => set("fullName", e.target.value)} {...aria("fullName")} />{err("fullName")}</div>
        <div><label className={label} htmlFor="f-email">Work email</label><input id="f-email" type="email" className={field} autoComplete="email" value={v.email} onChange={(e) => set("email", e.target.value)} {...aria("email")} />{err("email")}</div>
        <div><label className={label} htmlFor="f-organisation">Organisation</label><input id="f-organisation" className={field} autoComplete="organization" value={v.organisation} onChange={(e) => set("organisation", e.target.value)} {...aria("organisation")} />{err("organisation")}</div>
        <div><label className={label} htmlFor="f-jobTitle">Job title</label><input id="f-jobTitle" className={field} autoComplete="organization-title" value={v.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} {...aria("jobTitle")} />{err("jobTitle")}</div>
        <div>
          <label className={label} htmlFor="f-organisationType">Organisation type</label>
          <select id="f-organisationType" className={field} value={v.organisationType} onChange={(e) => set("organisationType", e.target.value)} {...aria("organisationType")}>
            <option value="">Select…</option>
            {ORG_TYPES.map((o) => <option key={o}>{o}</option>)}
          </select>
          {err("organisationType")}
        </div>
        <div><label className={label} htmlFor="f-region">Country or region</label><input id="f-region" className={field} autoComplete="country-name" value={v.region} onChange={(e) => set("region", e.target.value)} {...aria("region")} />{err("region")}</div>
        <div><label className={label} htmlFor="f-team">Team or department <span className="font-normal text-muted">(optional)</span></label><input id="f-team" className={field} value={v.team} onChange={(e) => set("team", e.target.value)} /></div>
        <div>
          <label className={label} htmlFor="f-deployment">Deployment requirements <span className="font-normal text-muted">(optional)</span></label>
          <select id="f-deployment" className={field} value={v.deployment} onChange={(e) => set("deployment", e.target.value)}>
            {DEPLOY.map((o) => <option key={o}>{o}</option>)}
          </select>
          <p className="mt-1.5 text-[0.75rem] text-muted">Deployment options are proposed and discussed in conversation; none is presented as currently available.</p>
        </div>
      </div>

      <fieldset className="mt-7">
        <legend className={label}>Products of interest <span className="font-normal text-muted">— select any number</span></legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PRODUCTS.map((p) => {
            const on = products.includes(p.slug);
            return (
              <label key={p.slug} className={`flex min-h-12 cursor-pointer items-center gap-3 border px-3.5 py-2 text-[0.9375rem] transition-colors ${on ? "border-amber bg-[rgba(210,166,83,0.08)] text-ink" : "border-line text-ink2 hover:border-[#4a4f58]"}`}>
                <input type="checkbox" className="h-4 w-4 accent-[#D2A653]" checked={on} onChange={() => toggle(p.slug)} />
                {p.name}
              </label>
            );
          })}
        </div>
        <p className="num mt-2 text-[0.75rem] text-muted" aria-live="polite">Number of products selected: {products.length}</p>
      </fieldset>

      <div className="mt-6">
        <label className="flex cursor-pointer items-start gap-3 text-[0.875rem] leading-relaxed text-ink2">
          <input id="f-consent" type="checkbox" className="mt-1 h-4 w-4 accent-[#D2A653]" checked={v.consent} onChange={(e) => set("consent", e.target.checked)} {...aria("consent")} />
          I consent to being contacted about this enquiry.
        </label>
        {err("consent")}
      </div>

      {Object.keys(errors).length > 0 && (
        <p role="alert" className="mt-5 text-[0.875rem] text-neg">Please correct the highlighted fields.</p>
      )}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="submit"
          disabled={status === "submitting"}
          aria-busy={status === "submitting"}
          className="btn btn-primary"
        >
          {status === "submitting" ? (<><Loader2 size={16} className="animate-spin" aria-hidden /> Submitting…</>) : "Submit Enquiry"}
        </button>
        <Link href="/#live-demos" className="btn btn-ghost">
          <Play size={15} aria-hidden /> Live Demo
        </Link>
      </div>
    </form>
  );
}
