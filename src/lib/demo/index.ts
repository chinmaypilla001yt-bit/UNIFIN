import type { ProductSlug } from "@/data/types";
import { PRODUCT_MAP } from "@/data/products";
import type { DemoDefinition } from "./models";
import { SAMPLE_DOCS } from "./samples";
import { buildDealmind, dealmindMeta } from "./analyses/dealmind";
import { buildQuantpilot, quantpilotMeta } from "./analyses/quantpilot";
import { buildDiligence, diligenceMeta } from "./analyses/diligence";
import { buildSignalforge, signalforgeMeta } from "./analyses/signalforge";
import { buildAudittrail, audittrailMeta } from "./analyses/audittrail";
import { buildPortfolio, portfolioMeta } from "./analyses/portfolio";

export const DEMOS: Record<ProductSlug, DemoDefinition> = {
  dealmind: { slug: "dealmind", name: PRODUCT_MAP.dealmind.name, category: PRODUCT_MAP.dealmind.category, accent: PRODUCT_MAP.dealmind.accent, docs: SAMPLE_DOCS.dealmind, build: buildDealmind, ...dealmindMeta },
  quantpilot: { slug: "quantpilot", name: PRODUCT_MAP.quantpilot.name, category: PRODUCT_MAP.quantpilot.category, accent: PRODUCT_MAP.quantpilot.accent, docs: SAMPLE_DOCS.quantpilot, build: buildQuantpilot, ...quantpilotMeta },
  diligence: { slug: "diligence", name: PRODUCT_MAP.diligence.name, category: PRODUCT_MAP.diligence.category, accent: PRODUCT_MAP.diligence.accent, docs: SAMPLE_DOCS.diligence, build: buildDiligence, ...diligenceMeta },
  signalforge: { slug: "signalforge", name: PRODUCT_MAP.signalforge.name, category: PRODUCT_MAP.signalforge.category, accent: PRODUCT_MAP.signalforge.accent, docs: SAMPLE_DOCS.signalforge, build: buildSignalforge, ...signalforgeMeta },
  audittrail: { slug: "audittrail", name: PRODUCT_MAP.audittrail.name, category: PRODUCT_MAP.audittrail.category, accent: PRODUCT_MAP.audittrail.accent, docs: SAMPLE_DOCS.audittrail, build: buildAudittrail, ...audittrailMeta },
  portfolio: { slug: "portfolio", name: PRODUCT_MAP.portfolio.name, category: PRODUCT_MAP.portfolio.category, accent: PRODUCT_MAP.portfolio.accent, docs: SAMPLE_DOCS.portfolio, build: buildPortfolio, ...portfolioMeta },
};

export const DEMO_LIST: DemoDefinition[] = Object.values(DEMOS);
