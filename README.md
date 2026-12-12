# UNIFIN — Unified Financial Intelligence OS

> **Live site:** https://unifin-two.vercel.app/

UNIFIN is a modular institutional financial intelligence platform — a unified operating system for finance teams. It connects **six specialist engines** (DealMind AI, QuantPilot AI, DiligenceOS, SignalForge, AuditTrail AI, PortfolioOS) through one shared foundation of permission-aware access, AI orchestration, governed workflows, source provenance, auditability and human review.

It is an institutional marketing site built with Next.js (App Router), TypeScript and Tailwind CSS v4. All interface data is illustrative; no customers, certifications, integrations or performance figures are claimed.

## Deployed link

The production site is live at **https://unifin-two.vercel.app/**. All internal routes, interactive demos, and industry configurations can be explored there.

## Deploy to Vercel (zero configuration)

1. Upload / import this folder as a Vercel project. The framework is auto-detected (Next.js).
2. No database or secrets are required. Fonts are bundled locally (`@fontsource`), so there are no build-time network calls.
3. Optional environment variables (see `.env.example`):
   - `NEXT_PUBLIC_SITE_URL` — canonical URL used in sitemap / metadata.
   - `CONTACT_WEBHOOK_URL` — enables real enquiry submission (the form forwards validated JSON to it).
   - `CONTACT_WEBHOOK_TOKEN` — optional bearer token for that webhook.

## Enquiry form honesty

If `CONTACT_WEBHOOK_URL` is not set, the contact form displays a clear "submission is not yet configured" notice, never a fake success state, and offers a local "copy enquiry summary" action instead.
Spam protection: honeypot field, minimum-fill-time check, and per-IP rate limiting.

## Structure

- `src/data/` — structured content: six products (`products/`), eleven industries, platform layers, workflows, security principles.
- `src/components/` — navigation, footer, hero visual, configurator, industry explorer, architecture diagram, workflow visualiser, and six distinct product interface previews (`previews/`).
- `src/app/` — routes: `/`, `/platform`, `/products`, `/products/[slug]`, `/solutions`, `/solutions/[slug]`, `/industries`, `/security`, `/company`, `/contact`, `/api/contact`, `/api/health`, sitemap and robots.

## Local development

```bash
npm install
npm run dev
```

All interface data is illustrative; no customers, certifications, integrations or performance figures are claimed.
