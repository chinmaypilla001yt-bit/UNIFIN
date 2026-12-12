import type { ProductSlug } from "./types";

export const SITE = {
  name: "UNIFIN",
  tagline: "Unified Financial Intelligence OS",
  statement:
    "One financial intelligence infrastructure. Six specialised engines. Configured around the way your institution works.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://unifin.example",
};

export const ILLUSTRATIVE_NOTE =
  "Illustrative interface · Sample data. Fictional entities and hypothetical figures; not connected to live financial systems.";

export const LAYERS = {
  inputs: [
    "Uploaded spreadsheets",
    "Financial statements",
    "Corporate documents",
    "Contracts",
    "Filings",
    "Approved datasets",
    "Licensed feeds (where implemented)",
    "Approved external APIs (where implemented)",
  ],
  evidence: [
    "Document understanding",
    "Data extraction",
    "Data organisation",
    "Source provenance",
    "Validation workflows",
    "Data-quality awareness",
    "Contextual retrieval",
  ],
  services: [
    "Shared platform services",
    "AI orchestration",
    "Permission-aware access",
    "Governed workflows",
    "Auditability",
    "Human-review mechanisms",
    "Common data & knowledge services (where enabled)",
  ],
  outputs: [
    "Research",
    "Analysis",
    "Valuation support",
    "Strategy validation",
    "Diligence findings",
    "Alternative-data insights",
    "Governance records",
    "Portfolio intelligence",
    "Decision-support material",
  ],
};

export const LAYER_META = [
  { key: "inputs", n: "01", title: "Institutional data sources", text: "What the institution brings: documents, spreadsheets, approved datasets and — where implemented — licensed feeds and approved APIs." },
  { key: "evidence", n: "02", title: "Data & evidence intelligence", text: "Understanding, extraction, organisation and provenance, so every downstream output can be traced to its source." },
  { key: "services", n: "03", title: "Shared intelligence infrastructure", text: "Permission-aware access, AI orchestration, governed workflows, auditability and human-review mechanisms shared by every engine." },
  { key: "engines", n: "04", title: "Six specialist engines", text: "DealMind AI, QuantPilot AI, DiligenceOS, SignalForge, AuditTrail AI and PortfolioOS — each adoptable on its own." },
  { key: "outputs", n: "05", title: "Financial intelligence outputs", text: "Structured material returned to professionals for review, challenge and decision." },
] as const;

/** Pairwise connection descriptions — proposed workflow connections, not live integrations. */
export const PAIRS: Record<string, string> = {
  "dealmind|quantpilot": "Valuation assumptions and market-implied relationships from DealMind AI can frame hypotheses that QuantPilot AI tests with reproducible methods.",
  "dealmind|diligence": "Evidence-linked financial findings from DiligenceOS can feed company analysis and valuation preparation in DealMind AI.",
  "dealmind|signalforge": "SignalForge sector research and sourced context can inform company profiles and comparable-company work in DealMind AI.",
  "dealmind|audittrail": "AuditTrail AI can record which analyses informed a transaction view, who reviewed them and what was approved.",
  "dealmind|portfolio": "Deal-stage company analysis can be compared with holdings-level exposure and concentration in PortfolioOS.",
  "quantpilot|diligence": "Quantitative teams can examine document-derived fundamentals from DiligenceOS as an input to strategy hypotheses, where relevant.",
  "quantpilot|signalforge": "Approved, provenance-tagged datasets from SignalForge can become candidate inputs for strategy research in QuantPilot AI.",
  "quantpilot|audittrail": "Research documentation, validation outcomes and approvals from QuantPilot AI can be registered and reviewed in AuditTrail AI.",
  "quantpilot|portfolio": "Validated strategy characteristics can be examined alongside portfolio-level risk and exposure in PortfolioOS.",
  "diligence|signalforge": "External context from SignalForge can be set beside document-derived facts to highlight open diligence questions.",
  "diligence|audittrail": "Review status, evidence references and sign-offs in DiligenceOS can be recorded as governance evidence in AuditTrail AI.",
  "diligence|portfolio": "Diligence findings on a holding or target can inform risk and exposure views for the wider portfolio.",
  "signalforge|audittrail": "Dataset approvals, licensing notes and provenance records can be retained as governance evidence.",
  "signalforge|portfolio": "Sector and market context from SignalForge can inform exposure review and scenario design in PortfolioOS.",
  "audittrail|portfolio": "PortfolioOS analyses and reports can be registered, reviewed and approved with a retained history in AuditTrail AI.",
};

export function pairKey(a: ProductSlug, b: ProductSlug) {
  const order: ProductSlug[] = ["dealmind", "quantpilot", "diligence", "signalforge", "audittrail", "portfolio"];
  return order.indexOf(a) < order.indexOf(b) ? `${a}|${b}` : `${b}|${a}`;
}

export const PRESETS: { name: string; products: ProductSlug[] }[] = [
  { name: "Boutique investment bank", products: ["dealmind", "diligence"] },
  { name: "Quantitative hedge fund", products: ["quantpilot", "signalforge", "audittrail"] },
  { name: "Asset manager", products: ["portfolio", "signalforge", "audittrail"] },
  { name: "Private equity firm", products: ["diligence", "dealmind", "portfolio"] },
];

export const WORKFLOWS = [
  {
    id: "ib",
    name: "Investment banking & transaction research",
    steps: [
      { product: "signalforge", purpose: "Investigate the sector and target using approved information sources.", enters: "Approved datasets, licensed news (where available), public company information", leaves: "Sourced sector context and candidate research questions", human: "Researcher confirms sources are appropriate and relevant." },
      { product: "diligence", purpose: "Organise and examine the target's documents and records.", enters: "Financial statements, contracts, corporate records", leaves: "Evidence-linked findings, discrepancies and open items", human: "Reviewer confirms, dismisses or escalates each finding." },
      { product: "dealmind", purpose: "Prepare company analysis, comparables and valuation support from structured information.", enters: "Structured financials, sourced context, reviewed findings", leaves: "Company profile, comparable set, valuation workings for review", human: "Analyst and deal lead validate assumptions and models." },
      { product: "audittrail", purpose: "Record the activities, evidence and approvals behind the work.", enters: "Event records, review decisions, evidence references", leaves: "Governance record and approval history", human: "Compliance or risk oversight inspects and approves records." },
    ],
  },
  {
    id: "quant",
    name: "Quantitative research",
    steps: [
      { product: "signalforge", purpose: "Identify and document approved datasets with known provenance and limitations.", enters: "Licensed or approved datasets, metadata", leaves: "Catalogued datasets with coverage, timing and licensing notes", human: "Researcher approves datasets for research use." },
      { product: "quantpilot", purpose: "Specify the hypothesis and strategy, then validate with deterministic, reproducible methods.", enters: "Approved datasets, hypothesis, strategy logic and cost assumptions", leaves: "Backtest results, robustness and bias diagnostics, research documentation", human: "Researcher reviews methodology, results and limitations." },
      { product: "audittrail", purpose: "Register the research workflow, validation outcome and approvals.", enters: "Validation reports, dataset and parameter versions", leaves: "Model registry entry, review history, governance evidence", human: "Model-risk or oversight reviewer approves for the intended use." },
    ],
  },
  {
    id: "portfolio",
    name: "Portfolio intelligence",
    steps: [
      { product: "signalforge", purpose: "Provide sector and market context from approved sources.", enters: "Approved datasets, news and sector indicators", leaves: "Sourced context for exposure and scenario design", human: "Analyst selects relevant context and checks provenance." },
      { product: "portfolio", purpose: "Examine allocation, exposure, performance, concentration and hypothetical scenarios.", enters: "Approved holdings and performance data, benchmark data, scenario definitions", leaves: "Allocation and risk views, attribution support, scenario outputs", human: "Portfolio manager and risk reviewer interpret results and assumptions." },
      { product: "audittrail", purpose: "Retain the review and approval history for reports and analyses.", enters: "Reports, scenario definitions, review records", leaves: "Governance record linking outputs, reviewers and approvals", human: "Oversight function inspects and signs off." },
    ],
  },
] as const;

export const WHY = [
  { t: "Specialist workflows, not a generic chat box", b: "Each engine is designed around a defined professional workflow — valuation preparation, strategy validation, evidence review — with structured inputs, structured outputs and review states. Language models assist inside those workflows; they are not the interface to finance." },
  { t: "Modular adoption", b: "An institution can start with one engine and add others as workflows evolve. No engine depends on adopting the full platform to deliver value." },
  { t: "Shared infrastructure, not isolated point solutions", b: "Permission-aware access, provenance, review mechanisms and audit logging are designed once and shared, so adding a second or third engine extends an existing foundation rather than creating another silo." },
  { t: "Deterministic quantitative computation", b: "Backtests, statistics, risk metrics and valuation arithmetic are intended to run in deterministic, validated code. Language models may explain and document results; they must not invent them." },
  { t: "Evidence-linked outputs", b: "Findings and figures are designed to carry references to the source document, dataset and timestamp, so a reviewer can check the evidence instead of trusting an assertion." },
  { t: "Human oversight by design", b: "Review and approval states are first-class concepts. Professionals remain responsible for conclusions, models and decisions." },
  { t: "Governance and auditability", b: "AuditTrail AI is intended to make AI-assisted workflows observable: what was used, what was produced, who reviewed it and what was approved." },
  { t: "Flexible institutional configuration", b: "Different institutions combine engines differently. The platform is designed around configuration, not a single fixed bundle." },
];

export const SECURITY_SECTIONS = [
  { id: "isolation", t: "Data isolation", intended: "Tenant-level separation of data, indexes and configuration, so one institution's information is logically separate from another's.", status: "Intended architecture principle", more: "Isolation boundaries, including how storage, retrieval indexes and model context are partitioned, would be documented and independently reviewed before being described as verified." },
  { id: "encryption", t: "Encryption", intended: "Encryption in transit using modern TLS and encryption at rest for stored data and documents, with key-management arrangements appropriate to the deployment model.", status: "Intended architecture principle", more: "Key custody options, such as customer-managed keys, are a deployment consideration and are not offered unless implemented and verified." },
  { id: "identity", t: "Identity & access", intended: "Strong authentication and access-management controls, designed to integrate with institutional identity providers, with session controls and administrative separation.", status: "Intended architecture principle", more: "Specific identity-provider integrations are not claimed until implemented and tested." },
  { id: "permissions", t: "Permissions & roles", intended: "Role-based access control with permission-aware retrieval, so users and AI-assisted workflows only access information they are entitled to see.", status: "Intended architecture principle", more: "Fine-grained permissions would apply to documents, datasets, workspaces and outputs." },
  { id: "audit", t: "Audit logging", intended: "Records of significant activity — access, generation, review and approval — retained to support oversight and investigation.", status: "Intended architecture principle", more: "AuditTrail AI is designed to surface this information for governance review." },
  { id: "ai", t: "AI-provider processing", intended: "Controlled processing of institutional content by AI providers, with provider selection, data-handling terms, regional considerations and logging governed explicitly.", status: "To be defined per deployment", more: "We do not state that customer data is never used for model training. That statement can only be made once the relevant provider contracts and technical configuration have been verified for a given deployment." },
  { id: "retention", t: "Data retention", intended: "Documented retention and deletion policies, configurable to institutional requirements and legal obligations.", status: "Intended architecture principle", more: "Retention periods would be agreed as part of institutional onboarding, not assumed." },
  { id: "sourcing", t: "Data sourcing & licensing", intended: "Only approved, lawfully obtained and appropriately licensed datasets are intended to be used, with licensing and permitted-use notes retained alongside the data.", status: "Intended architecture principle", more: "Not every data category is integrated, and licensing terms may restrict how data can be used or shared." },
  { id: "oversight", t: "Human oversight", intended: "Review and approval states for AI-assisted outputs, with accountable reviewers recorded. Professionals remain responsible for decisions.", status: "Core design principle", more: "No UNIFIN engine is intended to make autonomous financial, credit, trading or compliance decisions." },
  { id: "governance", t: "Governance & model risk", intended: "Registry, change history, documentation and control mapping to help institutions oversee AI-assisted and analytical workflows.", status: "Intended architecture principle", more: "These capabilities support, and do not replace, an institution's legal, compliance and model-risk functions. They do not by themselves make an institution compliant with any law or framework." },
  { id: "deployment", t: "Deployment considerations", intended: "Proposed options: shared multi-tenant SaaS, dedicated environment, private cloud, and customer-controlled infrastructure where technically supported.", status: "Proposed — not currently offered", more: "Deployment models are discussed during requirements conversations and are not presented as available offerings until implemented." },
];

export const DEPLOYMENTS = [
  { t: "Shared multi-tenant SaaS", b: "Logical tenant separation on shared infrastructure. The most direct route to starting with a single engine." },
  { t: "Dedicated environment", b: "Single-tenant infrastructure for institutions with stricter isolation requirements." },
  { t: "Private cloud", b: "Deployment inside an institution's own cloud account, under its network and key-management policies." },
  { t: "Customer-controlled infrastructure", b: "Where technically supported, running within infrastructure the institution fully controls." },
];

export const PRINCIPLES = [
  { t: "Specialist modules", b: "Six engines, each built around a distinct professional workflow." },
  { t: "Common platform principles", b: "Shared access control, provenance, review and audit foundations." },
  { t: "Modular adoption", b: "Start with one engine. Add others as workflows evolve." },
  { t: "Evidence & provenance", b: "Outputs designed to point back to their sources." },
  { t: "Human oversight", b: "Review and approval stay with accountable professionals." },
  { t: "Cross-product workflows", b: "Connected where it helps — never required." },
];

export const NAV_SOLUTION_THEMES = [
  { id: "research", t: "Research & signal discovery", p: "SignalForge" },
  { id: "deals", t: "Deal execution", p: "DealMind AI" },
  { id: "diligence", t: "Due diligence", p: "DiligenceOS" },
  { id: "validation", t: "Strategy validation", p: "QuantPilot AI" },
  { id: "portfolio", t: "Portfolio intelligence", p: "PortfolioOS" },
  { id: "governance", t: "AI governance", p: "AuditTrail AI" },
];
