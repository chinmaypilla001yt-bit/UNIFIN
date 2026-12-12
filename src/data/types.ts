export type ProductSlug =
  | "dealmind"
  | "quantpilot"
  | "diligence"
  | "signalforge"
  | "audittrail"
  | "portfolio";

export type AgentIcon =
  | "building"
  | "chart"
  | "scale"
  | "network"
  | "document"
  | "search"
  | "database"
  | "flask"
  | "shield"
  | "gauge"
  | "trend"
  | "pie"
  | "activity"
  | "layers"
  | "clipboard"
  | "signature"
  | "radar"
  | "compare"
  | "list"
  | "user"
  | "book"
  | "sparkles";

/** A workflow step. Only title and body are required; the surrounding
 *  evidence panels render when the corresponding detail is present. */
export interface WorkflowStep {
  title: string;
  body: string;
  /** Sub-tasks shown as a bulleted checklist inside the step detail. */
  points?: string[];
  /** Named agents or engines that carry out this step. */
  poweredBy?: string[];
  input?: string;
  output?: string;
  human?: string;
}

/** An agent or engine presented in the "Agents Behind the Platform" section. */
export interface Agent {
  name: string;
  icon: AgentIcon;
  /** Primary responsibility, in one sentence. */
  responsibility: string;
  /** What it analyses or processes. */
  analyses: string;
  /** Its role in the overall product workflow. */
  role: string;
}

export interface Product {
  slug: ProductSlug;
  name: string;
  category: string;
  positioning: string;
  summary: string;
  shortProblem: string;
  accent: string;
  capabilityGroups: string[];
  userGroups: string[];
  mainCaps: string[];
  hero: { headline: string; intro: string; layout: "split" | "stack" };
  problem: {
    who: string;
    current: string;
    friction: string[];
    why: string;
    consequences: string[];
  };
  role: {
    supports: string[];
    assists: string[];
    review: string[];
    depends: string[];
  };
  capabilities: { title: string; body: string }[];
  businessValue: { title: string; body: string }[];
  steps: WorkflowStep[];
  agents: Agent[];
  outputs: { title: string; label: string; lines: string[] }[];
  signature: {
    eyebrow: string;
    title: string;
    intro: string;
    columns: { heading: string; items: string[] }[];
    footnote?: string;
  };
  userRoles: { role: string; text: string }[];
  industries: { slug: string; text: string }[];
  connections: { slug: ProductSlug; why: string }[];
  data: {
    uploaded: string[];
    licensed: string[];
    external: string[];
    integrations: string[];
    dependencies: string[];
  };
  governance: {
    review: string[];
    traceability: string;
    approvals: string[];
    notDecide: string[];
  };
  faqs: { q: string; a: string }[];
  arch: { inputs: number[]; evidence: number[]; services: number[]; outputs: number[] };
}

export interface Industry {
  slug: string;
  name: string;
  group: "Capital markets & transactions" | "Investment management" | "Banking & research";
  short: string;
  headline: string;
  description: string;
  workflows: string[];
  challenges: string[];
  products: { slug: ProductSlug; role: string }[];
  independent: string;
  together: string;
  exampleConfig: { name: string; products: ProductSlug[]; note: string };
  workflow: { name: string; steps: { product: ProductSlug; text: string }[] };
  benefits: string[];
  caution?: string;
}
