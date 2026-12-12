import { Briefcase, ChartPie, FileSearch, Radar, ScrollText, Sigma, type LucideProps } from "lucide-react";
import type { ProductSlug } from "@/data/types";

const MAP = {
  dealmind: Briefcase,
  quantpilot: Sigma,
  diligence: FileSearch,
  signalforge: Radar,
  audittrail: ScrollText,
  portfolio: ChartPie,
};

export function ProductIcon({ slug, ...props }: { slug: ProductSlug } & LucideProps) {
  const Icon = MAP[slug];
  return <Icon aria-hidden strokeWidth={1.5} {...props} />;
}
