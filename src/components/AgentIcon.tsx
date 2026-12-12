import {
  Activity,
  BookOpen,
  Building2,
  ClipboardCheck,
  Database,
  FileSignature,
  FileText,
  FlaskConical,
  Gauge,
  GitCompare,
  Layers,
  LineChart,
  ListChecks,
  Network,
  PieChart,
  Radar,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCog,
  type LucideProps,
} from "lucide-react";
import type { AgentIcon as AgentIconKey } from "@/data/types";

const MAP = {
  building: Building2,
  chart: LineChart,
  scale: Scale,
  network: Network,
  document: FileText,
  search: Search,
  database: Database,
  flask: FlaskConical,
  shield: ShieldCheck,
  gauge: Gauge,
  trend: TrendingUp,
  pie: PieChart,
  activity: Activity,
  layers: Layers,
  clipboard: ClipboardCheck,
  signature: FileSignature,
  compare: GitCompare,
  list: ListChecks,
  radar: Radar,
  user: UserCog,
  book: BookOpen,
  sparkles: Sparkles,
};

export function AgentIcon({ icon, ...props }: { icon: AgentIconKey } & LucideProps) {
  const Icon = MAP[icon];
  return <Icon aria-hidden strokeWidth={1.5} {...props} />;
}
