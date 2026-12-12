import type { SampleDoc } from "../models";
import { toCsv } from "../files";
import { AI_LOG_COUNT, AI_SYSTEMS, GOVERNANCE_POLICY, csvSample, pdfSample, seededRandom } from "./data";

export interface LogRow {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  system: string;
  records: number;
  dataClass: string;
  outcome: string;
  approval: string;
}

const USERS: [string, string][] = [
  ["a.mehta", "Analyst"],
  ["r.iyer", "Analyst"],
  ["v.shah", "Analyst"],
  ["s.khan", "Contractor"],
  ["p.rao", "Contractor"],
  ["n.admin", "Administrator"],
];

/** Deterministic activity log: routine events plus a small set of policy breaches. */
export function logRows(): LogRow[] {
  const rand = seededRandom(4451);
  const rows: LogRow[] = [];
  const highRisk = new Set(AI_SYSTEMS.filter((s) => /high/i.test(s[4])).map((s) => s[0]));
  const safeSystems = AI_SYSTEMS.filter((s) => !highRisk.has(s[0])).map((s) => s[0]);
  for (let i = 0; i < AI_LOG_COUNT - 6; i++) {
    const [user, role] = USERS[Math.floor(rand() * USERS.length)];
    // Routine traffic avoids policy breaches; the deliberate breaches are the
    // six crafted rows below, so the flagged set is explainable.
    const pick = AI_SYSTEMS[Math.floor(rand() * AI_SYSTEMS.length)][0];
    const system = role === "Contractor" && highRisk.has(pick) ? safeSystems[Math.floor(rand() * safeSystems.length)] : pick;
    const day = 1 + Math.floor(rand() * 20);
    const hour = 7 + Math.floor(rand() * 12);
    const minute = Math.floor(rand() * 60);
    rows.push({
      id: `REQ-${String(i + 1).padStart(4, "0")}`,
      timestamp: `2026-03-${String(day).padStart(2, "0")} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      user,
      role,
      system,
      records: 1 + Math.floor(rand() * 900),
      dataClass: rand() > 0.85 ? "Confidential" : "Internal",
      outcome: rand() > 0.94 ? "Denied" : "Completed",
      approval: rand() > 0.7 ? `APR-2026-${String(100 + Math.floor(rand() * 60))}` : "none",
    });
  }
  const crafted: LogRow[] = [
    { id: "REQ-0037", timestamp: "2026-03-24 22:41", user: "p.rao", role: "Contractor", system: "SYS-002", records: 120, dataClass: "Internal", outcome: "Completed", approval: "none" },
    { id: "REQ-0038", timestamp: "2026-03-25 10:12", user: "a.mehta", role: "Analyst", system: "SYS-099", records: 45, dataClass: "Internal", outcome: "Completed", approval: "none" },
    { id: "REQ-0039", timestamp: "2026-03-26 11:05", user: "r.iyer", role: "Analyst", system: "SYS-003", records: 12, dataClass: "Restricted-PII", outcome: "Completed", approval: "none" },
    { id: "REQ-0040", timestamp: "2026-03-27 19:58", user: "s.khan", role: "Contractor", system: "SYS-001", records: 8, dataClass: "Confidential", outcome: "Completed", approval: "none" },
    { id: "REQ-0041", timestamp: "2026-03-28 09:20", user: "v.shah", role: "Analyst", system: "SYS-004", records: 12400, dataClass: "Internal", outcome: "Completed", approval: "none" },
    { id: "REQ-0042", timestamp: "2026-03-30 23:12", user: "s.khan", role: "Contractor", system: "SYS-006", records: 5, dataClass: "Internal", outcome: "Denied", approval: "none" },
  ];
  return [...rows, ...crafted];
}

function registry(): SampleDoc {
  return pdfSample({
    id: "at-registry",
    title: "AI System Registry",
    filename: "ai-system-registry.pdf",
    description: "Six fictional AI systems with owners, models, risk classes and status.",
    subtitle: "Demo document - AI system registry",
    meta: [
      ["Systems", String(AI_SYSTEMS.length)],
      ["As at", "31 March 2026"],
      ["Environment", "Fictional governance demonstration"],
    ],
    blocks: () => [
      { t: "p", text: "Register of AI systems permitted to process institutional data in this fictional organisation. Any system identifier in the activity logs that does not appear here is treated by the demonstration as unregistered." },
      { t: "h2", text: "Registered systems" },
      { t: "p", text: "One system per line. Fields in order: system id | system | business owner | model | risk class | status." },
      {
        t: "pre",
        lines: AI_SYSTEMS.map(([id, name, owner, model, risk, status]) => `${id} | ${name} | ${owner} | ${model} | ${risk} | ${status}`),
      },
      { t: "note", text: "Fictional registry. Risk classes are illustrative and were assigned by the demo, not by a regulator." },
    ],
  });
}

function activityLogs(): SampleDoc {
  return pdfSample({
    id: "at-logs",
    title: "AI Activity and Monitoring Logs",
    filename: "ai-activity-logs.pdf",
    description: `${AI_LOG_COUNT} request events with users, roles, systems, data class and outcomes.`,
    subtitle: "Demo dataset - activity monitoring",
    meta: [
      ["Events", String(AI_LOG_COUNT)],
      ["Period", "March 2026"],
      ["Fields", "Request, timestamp, user, role, system, records, data class, outcome, approval"],
    ],
    blocks: () => [
      { t: "p", text: "Monitoring events captured from the fictional AI gateway. Rows include routine traffic and a small number of policy exceptions; the workspace evaluates every row against the uploaded governance policy." },
      { t: "h2", text: "Request events" },
      { t: "p", text: "One event per line, newest last. Fields in order: request id | timestamp | user | role | system | records | data class | outcome | approval reference." },
      {
        t: "pre",
        lines: logRows().map(
          (r) =>
            `${r.id} | ${r.timestamp} | ${r.user} | ${r.role} | ${r.system} | ${r.records} | ${r.dataClass} | ${r.outcome} | ${r.approval}`,
        ),
      },
      { t: "note", text: "Fictional logs. The demo does not connect to a live monitoring gateway." },
    ],
  });
}

function policy(): SampleDoc {
  return pdfSample({
    id: "at-policy",
    title: "AI Governance and Compliance Policy",
    filename: "ai-governance-policy.pdf",
    description: "Access windows, data handling, approval thresholds and escalation rules.",
    subtitle: "Demo document - governance policy",
    meta: [
      ["Version", "1.4 (fictional)"],
      ["Approved by", "AI Governance Committee"],
      ["Effective", "1 January 2026"],
    ],
    blocks: () => [
      { t: "h2", text: "Policy rules" },
      { t: "kv", rows: GOVERNANCE_POLICY },
      { t: "h2", text: "Detection rules used by this demonstration" },
      { t: "bullets", items: [
        "RULE-01 Unregistered system: a log entry references a system ID that is absent from the registry (severity High).",
        "RULE-02 Restricted data: an entry records the Restricted-PII data class (severity High).",
        "RULE-03 Contractor access: a contractor uses a system classified High risk (severity High).",
        "RULE-04 Out of window: activity before 06:00 or after 21:00 (severity Medium).",
        "RULE-05 Bulk extraction: more than 5,000 records without an approval reference (severity Medium).",
        "RULE-06 Repeated denial: the same user receives more than two denied outcomes (severity Medium).",
      ] },
      { t: "h2", text: "Escalation and review" },
      { t: "p", text: "High-severity events require escalation to the AI Governance Committee within one business day and a recorded administrator review. Medium-severity events require review within five business days. This demonstration allows an administrator to mark events reviewed in the browser session only." },
      { t: "note", text: "Fictional policy text. Nothing here is legal advice or a regulatory certification." },
    ],
  });
}

export const AUDITTRAIL_DOCS: SampleDoc[] = [
  registry(),
  activityLogs(),
  policy(),
  csvSample({
    id: "at-logs-csv",
    title: "Activity logs (CSV)",
    filename: "ai-activity-logs.csv",
    description: "The same monitoring events in CSV form.",
    build: () =>
      toCsv([
        ["Request", "Timestamp", "User", "Role", "System", "Records", "Data class", "Outcome", "Approval"],
        ...logRows().map((r) => [r.id, r.timestamp, r.user, r.role, r.system, r.records, r.dataClass, r.outcome, r.approval]),
      ]),
  }),
  csvSample({
    id: "at-registry-csv",
    title: "AI system registry (CSV)",
    filename: "ai-system-registry.csv",
    description: "Registry entries in CSV form.",
    build: () =>
      toCsv([
        ["System ID", "System", "Business owner", "Model", "Risk class", "Status"],
        ...AI_SYSTEMS.map((r) => [...r]),
      ]),
  }),
];
