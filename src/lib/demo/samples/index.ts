import type { ProductSlug } from "@/data/types";
import type { SampleDoc } from "../models";
import { DEALMIND_DOCS } from "./dealmind";
import { QUANTPILOT_DOCS } from "./quantpilot";
import { DILIGENCE_DOCS } from "./diligence";
import { SIGNALFORGE_DOCS } from "./signalforge";
import { AUDITTRAIL_DOCS } from "./audittrail";
import { PORTFOLIO_DOCS } from "./portfolio";

export const SAMPLE_DOCS: Record<ProductSlug, SampleDoc[]> = {
  dealmind: DEALMIND_DOCS,
  quantpilot: QUANTPILOT_DOCS,
  diligence: DILIGENCE_DOCS,
  signalforge: SIGNALFORGE_DOCS,
  audittrail: AUDITTRAIL_DOCS,
  portfolio: PORTFOLIO_DOCS,
};
