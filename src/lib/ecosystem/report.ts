import { createPdf, type Block } from "@/lib/demo/pdfwrite";
import { formatBytes } from "@/lib/demo/files";
import type { LoadedFile } from "@/lib/demo/models";
import { PRODUCT_MAP } from "@/data/products";
import type { EcoDemo, StepOutput } from "./types";

export function buildEcoReport(
  demo: EcoDemo,
  outputs: Record<string, StepOutput>,
  files: LoadedFile[],
  statuses: Record<string, string>,
): Uint8Array {
  const completed = demo.steps.filter((s) => outputs[s.id]);
  const blocks: Block[] = [];

  blocks.push({ t: "h2", text: "Scenario and business problem" });
  blocks.push({ t: "p", text: demo.scenario });
  blocks.push({ t: "p", text: demo.problem });

  blocks.push({ t: "h2", text: "Products in this workflow" });
  blocks.push({
    t: "kv",
    rows: demo.steps.map((s) => [`${PRODUCT_MAP[s.product].name} — ${s.title}`, statuses[s.id] ?? "Not run"]),
  });

  blocks.push({ t: "h2", text: "Input documents" });
  if (files.length) {
    blocks.push({ t: "kv", rows: files.map((f) => [f.name, `${f.kind.toUpperCase()} · ${formatBytes(f.size)}`]) });
  } else {
    blocks.push({ t: "p", text: "No documents were loaded in the session; the workflow ran on the bundled fictional sample package." });
  }

  blocks.push({ t: "h2", text: "Executive summary" });
  for (const p of demo.summary) blocks.push({ t: "p", text: p });

  blocks.push({ t: "h2", text: "Consolidated results" });
  blocks.push({
    t: "table",
    head: ["Product", "Stage", "Outcome"],
    rows: completed.map((s) => [PRODUCT_MAP[s.product].name, s.title, outputs[s.id].headline]),
    align: ["l", "l", "l"],
    weights: [1.5, 1.6, 4.2],
  });

  blocks.push({ t: "h2", text: "Product outputs" });
  for (const s of completed) {
    const out = outputs[s.id];
    blocks.push({ t: "h3", text: `${PRODUCT_MAP[s.product].name} — ${s.title}` });
    blocks.push({ t: "p", text: s.responsibility });
    blocks.push({ t: "kv", rows: out.metrics });
    if (out.table) {
      blocks.push({ t: "h3", text: out.table.title ?? "Detailed output" });
      blocks.push({ t: "table", head: out.table.columns, rows: out.table.rows, align: out.table.align });
    }
  }

  blocks.push({ t: "h2", text: "Findings" });
  for (const s of completed) {
    for (const f of outputs[s.id].findings) {
      blocks.push({ t: "h3", text: `${f.tone === "high" ? "High" : f.tone === "warn" ? "Medium" : "Observation"} — ${PRODUCT_MAP[s.product].name}: ${f.title}` });
      blocks.push({ t: "p", text: f.body });
    }
  }

  blocks.push({ t: "h2", text: "Data handoffs between products" });
  blocks.push({
    t: "table",
    head: ["From", "To", "Structured fields passed"],
    rows: completed
      .filter((s) => s.downstream && s.handoff?.length)
      .map((s) => {
        const next = demo.steps.find((x) => x.id === s.downstream);
        return [PRODUCT_MAP[s.product].name, next ? PRODUCT_MAP[next.product].name : "—", (s.handoff ?? []).join(", ")];
      }),
    align: ["l", "l", "l"],
    weights: [1.4, 1.4, 4.4],
  });

  blocks.push({ t: "h2", text: "Assumptions and limitations" });
  for (const l of demo.limitations) blocks.push({ t: "p", text: l });
  blocks.push({ t: "p", text: "All processing ran in the browser against fictional sample documents. No external production AI agent, market feed or enterprise integration was involved." });
  blocks.push({ t: "p", text: "Results are illustrative, derive only from the supplied data and disclosed calculations, and require professional review before any decision." });

  blocks.push({ t: "h2", text: "Workflow record" });
  blocks.push({
    t: "table",
    head: ["Order", "Product", "Stage", "Status", "Fields produced"],
    rows: demo.steps.map((s, i) => [String(i + 1), PRODUCT_MAP[s.product].name, s.title, statuses[s.id] ?? "Not run", String(outputs[s.id]?.payload.length ?? 0)]),
    align: ["r", "l", "l", "l", "r"],
  });

  return createPdf({
    title: `${demo.reportTitle} — demonstration report`,
    subtitle: "UNIFIN integrated ecosystem — demo report",
    meta: [
      ["Industry", demo.industry],
      ["Products involved", String(demo.steps.length)],
      ["Generated", new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })],
      ["Environment", "Demo — fictional data, client-side processing"],
    ],
    blocks,
  });
}
