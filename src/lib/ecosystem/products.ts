import type { ProductSlug } from "@/data/types";

export interface EcoNode {
  slug: ProductSlug;
  role: string;
  description: string;
  inputs: string[];
  outputs: string[];
  connections: { to: ProductSlug; carries: string }[];
}

/** Only functional integrations are described — these are not live
 *  connectors, they are the data handoffs the integrated demos perform. */
export const ECO_NODES: EcoNode[] = [
  {
    slug: "signalforge",
    role: "Market and alternative-data intelligence",
    description:
      "Reads supplied industry volumes, indicators and announcements to produce a market signal set: growth, segment mix, input-cost context and competitor behaviour.",
    inputs: ["Industry volume series", "Alternative indicators", "News and announcements", "Competitor metrics"],
    outputs: ["Industry context", "Volume growth", "Leading segment", "Input-cost pressure", "Peer growth benchmark"],
    connections: [
      { to: "diligence", carries: "Company and industry context for document review" },
      { to: "dealmind", carries: "Industry growth and margin context for the financial profile" },
      { to: "quantpilot", carries: "Candidate signals for the research hypothesis" },
      { to: "portfolio", carries: "Market intelligence for allocation review" },
      { to: "audittrail", carries: "Research activity records" },
    ],
  },
  {
    slug: "quantpilot",
    role: "Quantitative research and strategy validation",
    description:
      "Turns a written hypothesis into a historical simulation, applies costs and reports performance, risk and validation metrics. It also reports statistics on supplied model-performance observations.",
    inputs: ["Investment hypothesis", "Historical price data", "Backtest configuration", "Model-performance observations"],
    outputs: ["Backtest results", "Risk metrics", "Out-of-sample behaviour", "Model-performance observations"],
    connections: [
      { to: "portfolio", carries: "Strategy return and risk metrics for exposure analysis" },
      { to: "audittrail", carries: "Research and model-use activity records" },
    ],
  },
  {
    slug: "audittrail",
    role: "AI governance and monitoring",
    description:
      "Maintains the AI system inventory, evaluates activity against policy rules and records what each product did in the workflow, including its high-severity findings.",
    inputs: ["AI system registry", "Activity log", "Governance policy", "Workflow activity records"],
    outputs: ["Policy exceptions", "System inventory", "Workflow audit record", "Governance summary"],
    connections: [],
  },
  {
    slug: "diligence",
    role: "Document and financial due diligence",
    description:
      "Classifies supplied documents, extracts financial figures, reviews contractual terms, checks the data-room index and flags inconsistencies and missing evidence.",
    inputs: ["Financial statements", "Contractual documents", "Data-room register", "Governance documentation"],
    outputs: ["Verified financials", "Documentation gaps", "Contract findings", "Consistency checks"],
    connections: [
      { to: "dealmind", carries: "Verified revenue, EBITDA and diligence findings" },
      { to: "portfolio", carries: "Risk flags relevant to a potential exposure" },
      { to: "audittrail", carries: "Document-review activity records" },
    ],
  },
  {
    slug: "dealmind",
    role: "Financial analysis and valuation",
    description:
      "Builds the financial profile, computes ratios and leverage, benchmarks peers, and derives a valuation range with comparable companies and a discounted cash-flow model.",
    inputs: ["Verified financial statements", "Company profile", "Peer benchmarking data", "Diligence findings"],
    outputs: ["Financial ratios", "Enterprise value range", "Equity value", "Acquisition considerations"],
    connections: [
      { to: "portfolio", carries: "Valuation and acquisition assumptions for impact analysis" },
      { to: "audittrail", carries: "Analysis activity records and model-use evidence" },
    ],
  },
  {
    slug: "portfolio",
    role: "Portfolio impact, risk and allocation",
    description:
      "Values the portfolio, measures allocation, performance, volatility and drawdown, checks concentration limits and runs equity, credit and sector stress scenarios.",
    inputs: ["Holdings", "Historical returns", "Risk configuration", "Valuation from DealMind AI"],
    outputs: ["Allocation and exposure", "Risk metrics", "Stress results", "Pro-forma concentration"],
    connections: [{ to: "audittrail", carries: "Portfolio-analysis activity records" }],
  },
];

export const ECO_NODE_MAP: Record<ProductSlug, EcoNode> = ECO_NODES.reduce(
  (acc, n) => ({ ...acc, [n.slug]: n }),
  {} as Record<ProductSlug, EcoNode>,
);
