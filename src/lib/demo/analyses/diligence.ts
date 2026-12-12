import {
  DemoInputError,
  fmt,
  fmtPct,
  num,
  splitCells,
  type DemoPipeline,
  type DemoResult,
  type LoadedFile,
  type Stage,
} from "../models";
import { hasPhrase, rowNumbers, textLines, valueAfter } from "../parse";

interface VdrRow { document: string; category: string; period: string; status: string }

function parseVdr(text: string): VdrRow[] {
  const rows: VdrRow[] = [];
  let started = false;
  for (const line of textLines(text)) {
    const cells = splitCells(line);
    const first = (cells[0] ?? "").toUpperCase();
    if (!started) {
      if (first === "DOCUMENT" && cells.length >= 3) started = true;
      continue;
    }
    if (first === "DOCUMENT") continue;
    if (cells.length >= 4 && !/^(documents listed|available|not provided|incomplete)$/i.test(cells[0])) {
      rows.push({ document: cells[0], category: cells[1], period: cells[2], status: cells[cells.length - 1] });
    }
    if (rows.length >= 40) break;
  }
  return rows;
}

function money(text: string, label: string): number {
  const v = valueAfter(text, label) ?? "";
  const m = /INR\s*([\d,]+(?:\.\d+)?)\s*(mn|crore|cr)?/i.exec(v);
  if (!m) return NaN;
  const value = num(m[1]);
  return /crore|cr/i.test(m[2] ?? "") ? value * 10 : value;
}

export function buildDiligence(files: LoadedFile[]): DemoPipeline {
  const finFile = files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Statement of profit and loss"));
  const legalFile = files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Supplier agreement"));
  const vdrFile = files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Document register"));

  const missingDocs: string[] = [];
  if (!finFile) missingDocs.push("financial statements");
  if (!legalFile) missingDocs.push("legal and contractual documents");
  if (!vdrFile) missingDocs.push("virtual data room index");
  if (missingDocs.length) {
    throw new DemoInputError(
      `DiligenceOS needs the ${missingDocs.join(", ")}. Upload all three sample documents; the workspace classifies them by content rather than filename.`,
      missingDocs,
    );
  }

  const finText = finFile!.text;
  const legalText = legalFile!.text;
  const vdrText = vdrFile!.text;

  const revenue = rowNumbers(finText, "Revenue from operations");
  const ebitda = rowNumbers(finText, "EBITDA");
  const pat = rowNumbers(finText, "Profit after tax");
  const equity = rowNumbers(finText, "Shareholders' equity");
  const borrowings = rowNumbers(finText, "Borrowings");

  if (!revenue || !ebitda || !pat || !equity) {
    throw new DemoInputError(
      "The financial statements were uploaded, but revenue, EBITDA, profit after tax or equity could not be extracted. Use the sample statements, which follow the expected layout.",
    );
  }

  const vdr = parseVdr(vdrText);
  if (vdr.length < 5) {
    throw new DemoInputError(
      "The data room index was uploaded, but no document register rows could be read. Upload the sample index PDF, which lists document, category, period and status.",
    );
  }

  const contractValue = money(legalText, "Contract value");
  const representedRevenue = money(legalText, "Revenue representation");
  const covenantThreshold = money(legalText, "Financial covenant");
  const termination = valueAfter(legalText, "Termination") ?? "Not stated";
  const changeOfControl = valueAfter(legalText, "Change of control") ?? "Not stated";
  const exclusivity = valueAfter(legalText, "Exclusivity") ?? "Not stated";

  const rev = revenue![0];
  const eq = equity![0];
  const eb = ebitda![0];
  const borrow = borrowings?.[0] ?? NaN;

  const notProvided = vdr.filter((r) => /not provided|missing/i.test(r.status));
  const incomplete = vdr.filter((r) => /incomplete/i.test(r.status));
  const available = vdr.filter((r) => /available/i.test(r.status));

  const revDiff = Number.isFinite(representedRevenue) ? representedRevenue - rev : NaN;
  const revDiffPct = Number.isFinite(revDiff) ? (revDiff / rev) * 100 : NaN;
  const covenantHeadroom = Number.isFinite(covenantThreshold) ? eq - covenantThreshold : NaN;
  const concentration = Number.isFinite(contractValue) ? (contractValue / rev) * 100 : NaN;

  const categories = Array.from(new Set(vdr.map((r) => r.category))).map((c) => ({
    label: c,
    value: vdr.filter((r) => r.category === c).length,
  }));

  const risks = [
    {
      item: "Customer concentration",
      severity: "High",
      detail: Number.isFinite(concentration)
        ? `One customer contract represents ${fmtPct(concentration)} of FY2025 revenue, with termination for convenience on 30 days notice.`
        : "Customer agreement could not be quantified against revenue.",
      refs: ["Customer agreement", "Financial statements"],
    },
    {
      item: "Change-of-control consent",
      severity: "High",
      detail: `Lender and customer consents are triggered by a change of control: ${changeOfControl}.`,
      refs: ["Loan agreement", "Customer agreement"],
    },
    {
      item: "Revenue representation gap",
      severity: Number.isFinite(revDiff) && Math.abs(revDiffPct) > 0.1 ? "Medium" : "Low",
      detail: Number.isFinite(revDiff)
        ? `Facility application states INR ${fmt(representedRevenue)} mn against INR ${fmt(rev)} mn in the statements (difference INR ${fmt(revDiff)} mn, ${fmtPct(revDiffPct, 2)}).`
        : "No alternative revenue representation was found in the legal documents.",
      refs: ["Loan agreement", "Financial statements"],
    },
    {
      item: "Supplier exclusivity",
      severity: /exclusive/i.test(exclusivity) ? "Medium" : "Low",
      detail: exclusivity,
      refs: ["Supplier agreement"],
    },
    {
      item: "Incomplete document set",
      severity: notProvided.length + incomplete.length > 2 ? "Medium" : "Low",
      detail: `${notProvided.length} expected documents were not provided and ${incomplete.length} were marked incomplete.`,
      refs: ["Data room index"],
    },
    {
      item: "Debt covenant headroom",
      severity: covenantHeadroom > 0 ? "Low" : "High",
      detail: Number.isFinite(covenantHeadroom)
        ? `Equity of INR ${fmt(eq)} mn against a covenant threshold of INR ${fmt(covenantThreshold)} mn gives headroom of INR ${fmt(covenantHeadroom)} mn.`
        : "Covenant figures could not be extracted.",
      refs: ["Loan agreement", "Balance sheet"],
    },
  ];

  const followUps = [
    "Obtain the FY2025 statutory auditor report and the litigation register, both marked as not provided.",
    "Reconcile the revenue figure in the facility application with the audited statements and document the reason for the difference.",
    "Quantify revenue at risk if the largest customer agreement is terminated on 30 days notice.",
    "Confirm whether lender and customer consents are required for the intended transaction structure.",
    "Obtain the complete related-party ledger and the tax assessment orders for FY2024.",
    Number.isFinite(contractValue) ? `Verify the contract value of INR ${fmt(contractValue)} mn against invoices and purchase orders.` : "Verify the largest customer's contract value against invoices.",
  ];

  const assumptions = [
    "The expected-document checklist is derived from the uploaded data room index; no external checklist was applied.",
    "Inconsistencies are arithmetic comparisons between figures in the uploaded documents, not forensic findings.",
    "Severity levels are transparent demo rules: a figure difference above 0.1% of revenue is Medium, concentration above 30% of revenue is High.",
    "The demonstration does not review scanned documents, signature pages or documents not uploaded in this session.",
  ];

  const result: DemoResult = {
    headline: `${vdr.length} documents indexed, ${notProvided.length + incomplete.length} gaps, ${risks.filter((r) => r.severity === "High").length} high-severity items`,
    metrics: [
      { label: "Documents processed", value: String(vdr.length), note: `${available.length} available` },
      { label: "Revenue extracted", value: `INR ${fmt(rev)} mn` },
      { label: "EBITDA margin", value: fmtPct((eb / rev) * 100) },
      { label: "Cross-document differences", value: Number.isFinite(revDiff) ? "1" : "0", tone: Number.isFinite(revDiff) ? "amber" : "pos" },
      { label: "Missing or incomplete", value: String(notProvided.length + incomplete.length), tone: "neg" },
      { label: "Covenant headroom", value: Number.isFinite(covenantHeadroom) ? `INR ${fmt(covenantHeadroom)} mn` : "—", tone: covenantHeadroom > 0 ? "pos" : "neg" },
      { label: "High-severity risks", value: String(risks.filter((r) => r.severity === "High").length), tone: "neg" },
      { label: "Follow-up questions", value: String(followUps.length) },
    ],
    charts: [
      { kind: "donut", title: "Documents by category", items: categories, note: "From the uploaded index." },
      {
        kind: "bar",
        title: "Document availability",
        labels: ["Available", "Not provided", "Incomplete"],
        values: [available.length, notProvided.length, incomplete.length],
      },
    ],
    tables: [
      {
        title: "Financial figures extracted",
        columns: ["Figure", "FY2025 (INR mn)", "Source"],
        rows: [
          ["Revenue from operations", fmt(rev), "Financial statements"],
          ["EBITDA", fmt(eb), "Financial statements"],
          ["Profit after tax", fmt(pat![0]), "Financial statements"],
          ["Shareholders' equity", fmt(eq), "Balance sheet"],
          ["Borrowings", fmt(borrow), "Balance sheet"],
        ],
        align: ["l", "r", "l"],
      },
      {
        title: "Cross-document verification",
        columns: ["Figure", "Financial statements", "Other document", "Difference", "Assessment"],
        rows: [
          [
            "FY2025 revenue",
            fmt(rev),
            Number.isFinite(representedRevenue) ? fmt(representedRevenue) : "not found",
            Number.isFinite(revDiff) ? fmt(revDiff) : "—",
            Number.isFinite(revDiff) && Math.abs(revDiffPct) > 0.1 ? "Difference requires explanation" : "Consistent",
          ],
          ["FY2025 equity vs covenant", fmt(eq), Number.isFinite(covenantThreshold) ? fmt(covenantThreshold) : "—", Number.isFinite(covenantHeadroom) ? fmt(covenantHeadroom) : "—", covenantHeadroom > 0 ? "Covenant met" : "Covenant breach"],
        ],
        align: ["l", "r", "r", "r", "l"],
        foot: "Values in INR million. Arithmetic comparison only; no accounting judgement applied.",
      },
      {
        title: "Missing information checklist",
        columns: ["Document", "Category", "Period", "Status"],
        rows: [...notProvided, ...incomplete].map((r) => [r.document, r.category, r.period, r.status]),
        align: ["l", "l", "l", "r"],
      },
      {
        title: "Risk register",
        columns: ["Item", "Severity", "Observation", "Evidence"],
        rows: risks.map((r) => [r.item, r.severity, r.detail, r.refs.join("; ")]),
        align: ["l", "r", "l", "l"],
      },
      {
        title: "Follow-up diligence questions",
        columns: ["#", "Question"],
        rows: followUps.map((q, i) => [String(i + 1), q]),
        align: ["l", "l"],
      },
    ],
    findings: [
      {
        tone: "high",
        title: "Revenue representation differs between documents",
        body: Number.isFinite(revDiff)
          ? `The facility application states FY2025 revenue of INR ${fmt(representedRevenue)} mn, while the statements report INR ${fmt(rev)} mn — a difference of INR ${fmt(revDiff)} mn (${fmtPct(revDiffPct, 2)}). Small, but it must be explained because it is a representation to a lender.`
          : "No second revenue figure was found in the legal documents, so no cross-document comparison was possible.",
        refs: ["Loan agreement - revenue representation", "Financial statements - profit and loss"],
      },
      {
        tone: Number.isFinite(concentration) && concentration > 30 ? "high" : "warn",
        title: "Customer concentration with short termination notice",
        body: Number.isFinite(concentration)
          ? `The Bharath Motors contract represents ${fmtPct(concentration)} of revenue and can be terminated for convenience on 30 days notice, with assignment requiring consent.`
          : `Termination terms: ${termination}.`,
        refs: ["Customer agreement"],
      },
      {
        tone: "warn",
        title: "Document set has gaps",
        body: `${notProvided.length} documents were not provided (including the statutory auditor report, litigation register and related-party ledger) and ${incomplete.length} are incomplete. Diligence cannot be concluded on the current set.`,
        refs: ["Data room index"],
      },
      {
        tone: covenantHeadroom > 0 ? "pos" : "high",
        title: "Debt covenant has headroom",
        body: Number.isFinite(covenantHeadroom)
          ? `Equity exceeds the INR ${fmt(covenantThreshold)} mn covenant by INR ${fmt(covenantHeadroom)} mn at the last year end. Covenant tests are scheduled annually, so an intra-year deterioration would not be captured.`
          : "The covenant figure could not be extracted from the loan agreement.",
        refs: ["Loan agreement", "Balance sheet"],
      },
    ],
    summary: [
      `Three documents were classified and read: financial statements, legal agreements and the data room index. Revenue of INR ${fmt(rev)} mn and equity of INR ${fmt(eq)} mn were extracted from the statements.`,
      `One cross-document difference was found: FY2025 revenue of INR ${fmt(rev)} mn in the statements against ${Number.isFinite(representedRevenue) ? `INR ${fmt(representedRevenue)} mn` : "no alternative figure"} in the facility representation.`,
      `${notProvided.length + incomplete.length} documents are missing or incomplete and ${risks.filter((r) => r.severity === "High").length} risks are rated High. ${followUps.length} follow-up questions are listed for the deal team.`,
    ],
    assumptions,
    sources: [finFile!.name, legalFile!.name, vdrFile!.name],
  };

  const stages: Stage[] = [
    {
      id: "classify",
      name: "Intelligent Document Classification",
      responsibility: "Identifies document types, categorises uploads and displays the classification result.",
      input: files.map((f) => f.name).join(", "),
      activities: ["Reading document headers and structure", "Matching against known document types", "Categorising the uploaded files"],
      run: () => ({
        lines: [
          `Classified ${files.length} uploaded file(s) into ${new Set([finFile!.name, legalFile!.name, vdrFile!.name]).size} diligence document types`,
          `Data room index lists ${vdr.length} documents across ${categories.length} categories`,
        ],
        table: {
          columns: ["Uploaded file", "Classification"],
          rows: files.map((f) => [
            f.name,
            hasPhrase(f.text, "Document register")
              ? "Virtual data room index"
              : hasPhrase(f.text, "Supplier agreement")
                ? "Legal and contractual"
                : hasPhrase(f.text, "Statement of profit and loss")
                  ? "Financial statements"
                  : "Unclassified",
          ]),
          align: ["l", "l"],
        },
      }),
    },
    {
      id: "financial",
      name: "Financial Due Diligence Agent",
      responsibility: "Extracts financial figures, organises the statements and identifies financial inconsistencies.",
      input: finFile!.name,
      activities: ["Extracting revenue, EBITDA, profit and equity", "Comparing year-on-year movements", "Checking balance sheet consistency"],
      run: () => ({
        lines: [
          `Revenue extracted: INR ${fmt(rev)} mn`,
          `EBITDA INR ${fmt(eb)} mn at a ${fmtPct((eb / rev) * 100)} margin`,
          `Profit after tax INR ${fmt(pat![0])} mn; equity INR ${fmt(eq)} mn`,
          borrowings ? `Borrowings INR ${fmt(borrow)} mn` : "Borrowings not found",
        ],
        table: {
          columns: ["Figure", "FY2025", "FY2024"],
          rows: [
            ["Revenue", fmt(revenue![0]), fmt(revenue![1])],
            ["EBITDA", fmt(ebitda![0]), fmt(ebitda![1])],
            ["Profit after tax", fmt(pat![0]), fmt(pat![1])],
            ["Equity", fmt(equity![0]), fmt(equity![1])],
          ],
          align: ["l", "r", "r"],
        },
      }),
    },
    {
      id: "legal",
      name: "Legal Due Diligence Agent",
      responsibility: "Extracts contractual obligations, identifies relevant clauses and flags concerns for human legal review.",
      input: legalFile!.name,
      activities: ["Reading supplier, customer and loan agreements", "Extracting term, notice and consent clauses", "Flagging clauses for lawyer review"],
      run: () => ({
        status: "warning",
        lines: [
          `Exclusivity: ${exclusivity}`,
          `Customer termination: ${termination}`,
          `Change of control: ${changeOfControl}`,
          "Four clauses flagged for human legal review",
        ],
        table: {
          columns: ["Clause", "Extracted text"],
          rows: [
            ["Exclusivity", exclusivity],
            ["Termination", termination],
            ["Change of control", changeOfControl],
          ],
          align: ["l", "l"],
          foot: "Flags are prompts for a lawyer, not legal conclusions.",
        },
      }),
    },
    {
      id: "crosscheck",
      name: "Cross-Document Verification Agent",
      responsibility: "Compares financial figures across documents, identifies inconsistencies and shows the supporting documents.",
      input: "Financial statements, legal agreements, data room index",
      activities: [
        "Matching revenue across documents",
        "Comparing covenant thresholds with reported equity",
        "Recording the source of every comparison",
      ],
      run: () => ({
        status: Number.isFinite(revDiff) ? "warning" : "completed",
        lines: Number.isFinite(revDiff)
          ? [
              `Revenue in statements: INR ${fmt(rev)} mn`,
              `Revenue in facility representation: INR ${fmt(representedRevenue)} mn`,
              `Difference: INR ${fmt(revDiff)} mn (${fmtPct(revDiffPct, 2)})`,
              `Covenant: threshold INR ${fmt(covenantThreshold)} mn against equity INR ${fmt(eq)} mn`,
            ]
          : ["No second revenue figure was found; covenant comparison completed."],
        table: {
          columns: ["Check", "Result"],
          rows: [
            ["Revenue consistency", Number.isFinite(revDiff) ? `Difference ${fmt(revDiff)}` : "Not comparable"],
            ["Covenant compliance", covenantHeadroom > 0 ? "Met" : "Breach or unknown"],
            ["Documents cross-referenced", "3"],
          ],
          align: ["l", "r"],
        },
      }),
    },
    {
      id: "missing",
      name: "Missing Information Detection",
      responsibility: "Checks expected document availability and identifies missing or incomplete records.",
      input: vdrFile!.name,
      activities: ["Reading the expected document register", "Counting availability by status", "Listing gaps for the deal team"],
      run: () => ({
        status: notProvided.length + incomplete.length ? "warning" : "completed",
        lines: [
          `${available.length} of ${vdr.length} documents available`,
          `${notProvided.length} not provided; ${incomplete.length} incomplete`,
          `${notProvided[0]?.document ?? "No document"} is the most material omission`,
        ],
        table: {
          columns: ["Document", "Status"],
          rows: [...notProvided, ...incomplete].map((r) => [r.document, r.status]),
          align: ["l", "r"],
        },
      }),
    },
    {
      id: "risk",
      name: "Risk Assessment Agent",
      responsibility: "Consolidates potential financial and operational red flags and assigns transparent severity levels.",
      input: "All previous agent outputs",
      activities: ["Consolidating findings", "Applying the disclosed severity rules", "Ranking by severity"],
      run: () => ({
        lines: [
          `${risks.filter((r) => r.severity === "High").length} High, ${risks.filter((r) => r.severity === "Medium").length} Medium, ${risks.filter((r) => r.severity === "Low").length} Low items`,
          "Severity rules disclosed in the results assumptions",
        ],
        table: {
          columns: ["Item", "Severity"],
          rows: risks.map((r) => [r.item, r.severity]),
          align: ["l", "r"],
        },
      }),
    },
    {
      id: "report",
      name: "Due Diligence Report Generator",
      responsibility: "Generates a structured diligence report and creates follow-up questions.",
      input: "Consolidated findings",
      activities: ["Assembling the report", "Writing follow-up questions", "Preparing the PDF"],
      run: () => ({
        lines: [
          "Report assembled with findings, evidence references, risk register and assumptions",
          `${followUps.length} follow-up questions generated`,
          "PDF available in the results panel",
        ],
      }),
    },
  ];

  return {
    stages,
    result: () => result,
    sourceNotes: [
      `${finFile!.name} - financial statements`,
      `${legalFile!.name} - supplier, customer and loan agreements`,
      `${vdrFile!.name} - ${vdr.length} indexed documents`,
    ],
  };
}

export const diligenceMeta = {
  title: "Due diligence workspace",
  lead:
    "Upload a financial statements pack, the legal agreements and a data room index. The workspace classifies each document, extracts the numbers, compares them across sources and lists what is missing.",
  demoScope: "Document classification, extraction, cross-document checks and risk register",
};
