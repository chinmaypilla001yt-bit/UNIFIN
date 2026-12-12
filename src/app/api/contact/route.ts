import { PRODUCT_SLUGS } from "@/data/products";

export const dynamic = "force-dynamic";

const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 5;

const ORG_TYPES = [
  "Investment bank", "Quantitative / systematic firm", "Hedge fund", "Private equity", "Venture capital",
  "Asset manager", "Wealth manager", "Bank", "NBFC", "Financial research team", "Family office", "Other",
];

function clean(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

async function saveToDatabase(record: Record<string, unknown>): Promise<boolean> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return false;
  try {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 });
    try {
      await pool.query(
        "CREATE TABLE IF NOT EXISTS enquiries (id serial PRIMARY KEY, full_name text NOT NULL, email text NOT NULL, organisation text NOT NULL, job_title text NOT NULL, organisation_type text NOT NULL, region text NOT NULL, team text, deployment text, products jsonb NOT NULL DEFAULT '[]'::jsonb, payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())",
      );
      await pool.query(
        "INSERT INTO enquiries (full_name, email, organisation, job_title, organisation_type, region, team, deployment, products, payload) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
        [
          record.fullName,
          record.email,
          record.organisation,
          record.jobTitle,
          record.organisationType,
          record.region,
          record.team || null,
          record.deployment || null,
          JSON.stringify(record.products),
          JSON.stringify(record),
        ],
      );
      return true;
    } finally {
      await pool.end();
    }
  } catch {
    return false;
  }
}

export async function GET() {
  return Response.json({ configured: Boolean(process.env.CONTACT_WEBHOOK_URL || process.env.DATABASE_URL) });
}

export async function POST(req: Request) {
  const url = process.env.CONTACT_WEBHOOK_URL;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "invalid_json", message: "The request could not be read." }, { status: 400 });
  }

  // Abuse protection: honeypot, minimum fill time, per-IP rate limit.
  if (clean(body.website, 200)) {
    return Response.json({ error: "rejected", message: "Submission rejected." }, { status: 400 });
  }
  const started = Number(body.startedAt);
  if (!Number.isFinite(started) || Date.now() - started < 3000) {
    return Response.json({ error: "too_fast", message: "Please take a moment to complete the form, then submit again." }, { status: 400 });
  }
  const ip = (req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    return Response.json({ error: "rate_limited", message: "Too many submissions. Please try again later." }, { status: 429 });
  }

  const data = {
    fullName: clean(body.fullName, 120),
    email: clean(body.email, 200),
    organisation: clean(body.organisation, 160),
    jobTitle: clean(body.jobTitle, 120),
    organisationType: clean(body.organisationType, 80),
    region: clean(body.region, 120),
    team: clean(body.team, 120),
    deployment: clean(body.deployment, 120),
    products: Array.isArray(body.products) ? body.products.filter((p): p is string => typeof p === "string" && PRODUCT_SLUGS.includes(p as never)) : [],
    consent: body.consent === true,
  };

  const errors: Record<string, string> = {};
  if (!data.fullName) errors.fullName = "Enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.email = "Enter a valid work email address.";
  if (!data.organisation) errors.organisation = "Enter your organisation.";
  if (!data.jobTitle) errors.jobTitle = "Enter your job title.";
  if (!ORG_TYPES.includes(data.organisationType)) errors.organisationType = "Select an organisation type.";
  if (!data.region) errors.region = "Enter your country or region.";
  if (!data.consent) errors.consent = "Consent to be contacted is required.";
  if (Object.keys(errors).length) {
    return Response.json({ error: "validation", errors, message: "Please correct the highlighted fields." }, { status: 422 });
  }

  hits.set(ip, [...recent, now]);

  const record = { ...data, productsCount: data.products.length, source: "unifin-website", receivedAt: new Date().toISOString() };

  // Preferred persistence: the project's configured database.
  if (process.env.DATABASE_URL) {
    if (await saveToDatabase(record)) {
      return Response.json({ ok: true, persisted: "database" });
    }
    return Response.json({ error: "storage", message: "The enquiry could not be saved. Please try again later." }, { status: 502 });
  }

  // Fallback: forward to a configured webhook/form service.
  if (!url) {
    return Response.json(
      { error: "not_configured", message: "Enquiry submission is unavailable right now. Your message was not sent — please try again later." },
      { status: 503 },
    );
  }

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
    if (process.env.CONTACT_WEBHOOK_TOKEN) headers.Authorization = `Bearer ${process.env.CONTACT_WEBHOOK_TOKEN}`;
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(record),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      return Response.json({ error: "upstream", message: "The enquiry service did not accept the submission. Please try again later." }, { status: 502 });
    }
    return Response.json({ ok: true, persisted: "webhook" });
  } catch {
    return Response.json({ error: "upstream", message: "The enquiry service could not be reached. Please try again later." }, { status: 502 });
  }
}
