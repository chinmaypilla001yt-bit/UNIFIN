import type { ProductSlug } from "@/data/types";
import { DealMindPreview } from "./previews/DealMindPreview";
import { QuantPilotPreview } from "./previews/QuantPilotPreview";
import { DiligencePreview } from "./previews/DiligencePreview";
import { SignalForgePreview } from "./previews/SignalForgePreview";
import { AuditTrailPreview } from "./previews/AuditTrailPreview";
import { PortfolioPreview } from "./previews/PortfolioPreview";

export function ProductPreview({ slug }: { slug: ProductSlug }) {
  switch (slug) {
    case "dealmind": return <DealMindPreview />;
    case "quantpilot": return <QuantPilotPreview />;
    case "diligence": return <DiligencePreview />;
    case "signalforge": return <SignalForgePreview />;
    case "audittrail": return <AuditTrailPreview />;
    case "portfolio": return <PortfolioPreview />;
  }
}
