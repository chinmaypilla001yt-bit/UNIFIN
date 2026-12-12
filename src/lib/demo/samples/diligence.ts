import type { SampleDoc } from "../models";
import {
  BALANCE_SHEET,
  DISCLAIMER_META,
  LEGAL_FACTS,
  NPC,
  P_AND_L,
  VDR_INDEX,
  YEARS,
  pdfSample,
} from "./data";

function financials(): SampleDoc {
  return pdfSample({
    id: "dd-financials",
    title: "Sample Company Financial Statements",
    filename: "diligence-financial-statements.pdf",
    description: "Three-year profit and loss and balance sheet for the target company.",
    subtitle: "Data room item 01 - financial statements",
    meta: DISCLAIMER_META,
    blocks: () => [
      { t: "p", text: `Financial statements of ${NPC.name}, supplied in the virtual data room for the fictional diligence exercise.` },
      { t: "h2", text: "Statement of profit and loss" },
      {
        t: "table",
        head: ["Particulars", ...YEARS],
        rows: P_AND_L.map(([l, a, b, c]) => [l, a.toLocaleString("en-US"), b.toLocaleString("en-US"), c.toLocaleString("en-US")]),
        align: ["l", "r", "r", "r"],
        weights: [2.6, 1, 1, 1],
      },
      { t: "h2", text: "Balance sheet (year end)" },
      {
        t: "table",
        head: ["Particulars", ...YEARS],
        rows: BALANCE_SHEET.map(([l, a, b, c]) => [l, a.toLocaleString("en-US"), b.toLocaleString("en-US"), c.toLocaleString("en-US")]),
        align: ["l", "r", "r", "r"],
        weights: [2.6, 1, 1, 1],
      },
      { t: "h2", text: "Notes" },
      { t: "kv", rows: [
        ["Auditor", NPC.auditors],
        ["Unit", "INR million"],
        ["Segment reporting", "Three segments disclosed in the company profile"],
      ] },
      { t: "note", text: "Fictional statements for demonstration. Diligence findings produced by this demo describe only the uploaded sample data." },
    ],
  });
}

function legalDocs(): SampleDoc {
  const s = LEGAL_FACTS.supplier;
  const c = LEGAL_FACTS.customer;
  const l = LEGAL_FACTS.loan;
  return pdfSample({
    id: "dd-legal",
    title: "Sample Legal and Contractual Documents",
    filename: "diligence-legal-agreements.pdf",
    description: "Supplier, customer and loan agreements with the clauses that matter in diligence.",
    subtitle: "Data room item 02 - legal and contractual",
    meta: DISCLAIMER_META,
    blocks: () => [
      { t: "h2", text: "Supplier agreement" },
      { t: "kv", rows: [
        ["Counterparty", s.party],
        ["Term", s.term],
        ["Exclusivity", s.exclusivity],
        ["Notice", s.notice],
        ["Pricing", s.pricing],
      ] },
      { t: "h2", text: "Customer agreement" },
      { t: "kv", rows: [
        ["Counterparty", c.party],
        ["Term", c.term],
        ["Contract value", c.revenue],
        ["Termination", c.termination],
        ["Change of control", c.changeOfControl],
      ] },
      { t: "h2", text: "Loan agreement" },
      { t: "kv", rows: [
        ["Counterparty", l.party],
        ["Facility", l.facility],
        ["Financial covenant", l.covenant],
        ["Change of control", l.changeOfControl],
        ["Security", l.security],
        ["Revenue representation", l.representation],
      ] },
      { t: "h2", text: "Clauses requiring human legal review" },
      { t: "bullets", items: [
        "Supplier exclusivity restricts alternate sourcing for case-hardened steel at the Chakan plant.",
        "The customer agreement allows termination for convenience on 30 days notice with no minimum volume.",
        "Lender consent is triggered by a change of control, which affects transaction structuring.",
        "Contract assignment requires prior written customer consent.",
      ] },
      { t: "note", text: "Fictional agreements. Flags in the demo are prompts for a lawyer to review, not legal conclusions." },
    ],
  });
}

function vdrIndex(): SampleDoc {
  return pdfSample({
    id: "dd-vdr",
    title: "Sample Virtual Data Room Document Index",
    filename: "diligence-vdr-index.pdf",
    description: "Document register with categories, periods and availability status.",
    subtitle: "Data room item 03 - document index",
    meta: DISCLAIMER_META,
    blocks: () => [
      { t: "p", text: "Index of documents expected in the fictional data room. Items marked Not provided or Incomplete are treated by the demonstration as missing information for the diligence report." },
      { t: "h2", text: "Document register" },
      {
        t: "table",
        head: ["Document", "Category", "Period", "Status"],
        rows: VDR_INDEX.map(([d, cat, period, status]) => [d, cat, period, status]),
        align: ["l", "l", "l", "r"],
        weights: [3, 1.2, 1.5, 1.2],
      },
      { t: "h2", text: "Index summary" },
      { t: "kv", rows: [
        ["Documents listed", String(VDR_INDEX.length)],
        ["Available", String(VDR_INDEX.filter((r) => r[3] === "Available").length)],
        ["Not provided", String(VDR_INDEX.filter((r) => r[3] === "Not provided").length)],
        ["Incomplete", String(VDR_INDEX.filter((r) => r[3] === "Incomplete").length)],
      ] },
      { t: "note", text: "Fictional index. The expected-document checklist used by the demo is derived from this register." },
    ],
  });
}

export const DILIGENCE_DOCS: SampleDoc[] = [financials(), legalDocs(), vdrIndex()];
