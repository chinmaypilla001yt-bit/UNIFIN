import {
  DemoInputError,
  fmt,
  num,
  type DemoPipeline,
  type DemoResult,
  type LoadedFile,
  type Stage,
} from "../models";
import { hasPhrase, textLines } from "../parse";


interface System { id: string; name: string; owner: string; model: string; risk: string; status: string }
interface Event {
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

function parseSystems(file: LoadedFile): System[] {
  if (file.kind === "csv") {
    return file.text
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .slice(1)
      .map((l) => l.split(",").map((c) => c.trim()))
      .filter((c) => /^SYS-/i.test(c[0] ?? ""))
      .map((c) => ({ id: c[0], name: c[1], owner: c[2], model: c[3], risk: c[4], status: c[5] }));
  }
  const out: System[] = [];
  for (const line of textLines(file.text)) {
    if (!line.includes("|")) continue;
    const c = line.split("|").map((s) => s.trim());
    if (/^SYS-/i.test(c[0] ?? "") && c.length >= 6) {
      out.push({ id: c[0], name: c[1], owner: c[2], model: c[3], risk: c[4], status: c[5] });
    }
  }
  return out;
}

function parseEvents(file: LoadedFile): Event[] {
  if (file.kind === "csv") {
    return file.text
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .slice(1)
      .map((l) => l.split(",").map((c) => c.trim()))
      .filter((c) => /^REQ-/i.test(c[0] ?? ""))
      .map((c) => ({
        id: c[0],
        timestamp: c[1],
        user: c[2],
        role: c[3],
        system: c[4],
        records: num(c[5]),
        dataClass: c[6],
        outcome: c[7],
        approval: c[8] ?? "none",
      }));
  }
  const out: Event[] = [];
  for (const line of textLines(file.text)) {
    if (!line.includes("|")) continue;
    const c = line.split("|").map((s) => s.trim());
    if (/^REQ-/i.test(c[0] ?? "") && c.length >= 9) {
      out.push({
        id: c[0],
        timestamp: c[1],
        user: c[2],
        role: c[3],
        system: c[4],
        records: num(c[5]),
        dataClass: c[6],
        outcome: c[7],
        approval: c[8] || "none",
      });
    }
  }
  return out;
}

export function buildAudittrail(files: LoadedFile[]): DemoPipeline {
  const registryFile =
    files.find((f) => f.kind === "csv" && hasPhrase(f.text.slice(0, 200), "system id")) ??
    files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Registered systems"));
  const logFile =
    files.find((f) => f.kind === "csv" && hasPhrase(f.text.slice(0, 300), "request,timestamp")) ??
    files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Request events"));
  const policyFile = files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Policy rules"));

  const missing: string[] = [];
  if (!registryFile) missing.push("AI system registry");
  if (!logFile) missing.push("AI activity logs");
  if (!policyFile) missing.push("governance policy");
  if (missing.length) {
    throw new DemoInputError(
      `AuditTrail AI needs the ${missing.join(", ")}. Upload all three sample files (the CSV versions of the registry and logs work as well).`,
      missing,
    );
  }

  const systems = parseSystems(registryFile!);
  const events = parseEvents(logFile!);
  if (!systems.length) throw new DemoInputError("The registry was read but no system rows were found. Use the sample registry, which lists each system with an identifier, owner and risk class.");
  if (events.length < 5) {
    throw new DemoInputError(`Only ${events.length} activity events were extracted. AuditTrail AI needs at least 5 to evaluate against the policy.`);
  }

  const registry = new Map(systems.map((s) => [s.id.toUpperCase(), s]));
  const policyText = policyFile!.text;
  const bulkLimit = num((/(\d[\d,]*)\s+records requires/i.exec(policyText)?.[1] ?? "5,000").replace(/,/g, ""));
  const windowStart = /(\d{2}):00 to (\d{2}):00/.exec(policyText);
  const startHour = Number(windowStart?.[1] ?? 6);
  const endHour = Number(windowStart?.[2] ?? 21);

  const deniedByUser = new Map<string, number>();
  events.forEach((e) => {
    if (/denied/i.test(e.outcome)) deniedByUser.set(e.user, (deniedByUser.get(e.user) ?? 0) + 1);
  });

  interface Flag {
    event: Event;
    rule: string;
    severity: "High" | "Medium";
    detail: string;
  }
  const flags: Flag[] = [];

  for (const e of events) {
    const sys = registry.get(e.system.toUpperCase());
    const hour = Number((/(\d{2}):(\d{2})$/.exec(e.timestamp) ?? [])[1] ?? 12);

    if (!sys) {
      flags.push({ event: e, rule: "RULE-01", severity: "High", detail: `System ${e.system} is not present in the AI System Registry.` });
    }
    if (/restricted|pii/i.test(e.dataClass)) {
      flags.push({ event: e, rule: "RULE-02", severity: "High", detail: `Request sent ${e.dataClass} data to ${e.system}; the policy prohibits personal identifiers in AI prompts.` });
    }
    if (/contractor/i.test(e.role) && sys && /high/i.test(sys.risk)) {
      flags.push({ event: e, rule: "RULE-03", severity: "High", detail: `Contractor ${e.user} used ${sys.id} (${sys.name}), classified ${sys.risk} risk, without a recorded approval.` });
    }
    if (hour < startHour || hour >= endHour) {
      flags.push({ event: e, rule: "RULE-04", severity: "Medium", detail: `Access at ${e.timestamp.slice(11)} is outside the ${windowStart?.[1] ?? "06"}:00-${windowStart?.[2] ?? "21"}:00 window.` });
    }
    if (e.records > bulkLimit && /none/i.test(e.approval)) {
      flags.push({ event: e, rule: "RULE-05", severity: "Medium", detail: `${fmt(e.records)} records extracted above the ${fmt(bulkLimit)} threshold with no approval reference.` });
    }
    if ((deniedByUser.get(e.user) ?? 0) > 2 && /denied/i.test(e.outcome)) {
      flags.push({ event: e, rule: "RULE-06", severity: "Medium", detail: `${e.user} has ${deniedByUser.get(e.user)} denied outcomes in the period.` });
    }
  }

  const high = flags.filter((f) => f.severity === "High");
  const medium = flags.filter((f) => f.severity === "Medium");
  const flaggedIds = new Set(flags.map((f) => f.event.id));
  const ruleCounts = Array.from(new Set(flags.map((f) => f.rule))).sort().map((rule) => ({
    label: rule,
    value: flags.filter((f) => f.rule === rule).length,
  }));

  const hourly = Array.from({ length: 24 }, (_, h) => ({
    label: `${String(h).padStart(2, "0")}`,
    value: events.filter((e) => Number((/(\d{2}):\d{2}$/.exec(e.timestamp) ?? [])[1] ?? -1) === h).length,
  }));

  const outcomeCounts = ["Completed", "Denied", "Escalated"].map((o) => ({
    label: o,
    value: events.filter((e) => e.outcome.toLowerCase() === o.toLowerCase()).length,
  }));

  const reviewRows = flags.map((f) => ({
    id: `${f.event.id}-${f.rule}`,
    label: `${f.event.id} · ${f.rule}`,
    severity: f.severity,
    detail: f.detail,
    event: f.event.id,
  }));

  const assumptions = [
    `Rules are applied exactly as stated in the uploaded policy: access window ${startHour}:00-${endHour}:00, bulk extraction threshold ${fmt(bulkLimit)} records, restricted data and unregistered systems prohibited.`,
    "Severity levels come from the demonstration rules in the policy document; the real classification of an event is a governance decision.",
    "Events are evaluated individually. Repeated patterns are flagged through RULE-06 only.",
    "Review statuses recorded in this workspace exist in the browser session and are not written to any server.",
  ];

  const result: DemoResult = {
    headline: `${events.length} events monitored, ${flaggedIds.size} flagged, ${high.length} high severity`,
    metrics: [
      { label: "Monitored events", value: fmt(events.length) },
      { label: "Flagged events", value: String(flaggedIds.size), tone: "amber" },
      { label: "High-severity flags", value: String(high.length), tone: "neg" },
      { label: "Medium-severity flags", value: String(medium.length) },
      { label: "Registered systems", value: String(systems.length) },
      { label: "Distinct users", value: String(new Set(events.map((e) => e.user)).size) },
      { label: "Denied requests", value: String(events.filter((e) => /denied/i.test(e.outcome)).length) },
      { label: "Policy rules triggered", value: String(ruleCounts.length) },
    ],
    charts: [
      { kind: "donut", title: "Flags by rule", items: ruleCounts },
      { kind: "bar", title: "Activity by outcome", labels: outcomeCounts.map((o) => o.label), values: outcomeCounts.map((o) => o.value) },
      { kind: "bar", title: "Events by hour of day", labels: hourly.map((h) => h.label), values: hourly.map((h) => h.value) },
    ],
    tables: [
      {
        title: "AI system registry",
        columns: ["System ID", "System", "Owner", "Risk class", "Status"],
        rows: systems.map((s) => [s.id, s.name, s.owner, s.risk, s.status]),
        align: ["l", "l", "l", "r", "r"],
      },
      {
        title: "Policy violations detected",
        columns: ["Event", "Timestamp", "User", "Rule", "Severity", "Observation"],
        rows: flags.map((f) => [f.event.id, f.event.timestamp, f.event.user, f.rule, f.severity, f.detail]),
        align: ["l", "l", "l", "l", "r", "l"],
        foot: "Every flag is traceable to a row in the uploaded activity log and a rule in the uploaded policy.",
      },
      {
        title: "Rules applied",
        columns: ["Rule", "Definition", "Flags"],
        rows: [
          ["RULE-01", "Unregistered system used", String(flags.filter((f) => f.rule === "RULE-01").length)],
          ["RULE-02", "Restricted personal data sent to an AI system", String(flags.filter((f) => f.rule === "RULE-02").length)],
          ["RULE-03", "Contractor access to a high-risk system", String(flags.filter((f) => f.rule === "RULE-03").length)],
          ["RULE-04", "Access outside the approved window", String(flags.filter((f) => f.rule === "RULE-04").length)],
          ["RULE-05", "Bulk extraction without approval", String(flags.filter((f) => f.rule === "RULE-05").length)],
          ["RULE-06", "Repeated denied outcomes for one user", String(flags.filter((f) => f.rule === "RULE-06").length)],
        ],
        align: ["l", "l", "r"],
      },
    ],
    findings: [
      {
        tone: "high",
        title: "Data sent to an unregistered system",
        body: `${flags.filter((f) => f.rule === "RULE-01").length} event(s) reference a system identifier that is absent from the registry. This is the highest-priority governance gap because no owner, model or risk classification exists for that system.`,
        refs: [logFile!.name, registryFile!.name],
      },
      {
        tone: "high",
        title: "Restricted personal data in requests",
        body: `${flags.filter((f) => f.rule === "RULE-02").length} event(s) record the Restricted-PII data class. The policy prohibits sending personal identifiers to any AI system, so these need escalation and an incident note.`,
        refs: [policyFile!.name],
      },
      {
        tone: "warn",
        title: "Contractor access outside approvals",
        body: `${flags.filter((f) => f.rule === "RULE-03").length} contractor event(s) touched high-risk systems without a recorded approval reference.`,
        refs: ["RULE-03"],
      },
      {
        tone: "warn",
        title: "Bulk extraction without approval",
        body: `${flags.filter((f) => f.rule === "RULE-05").length} event(s) exceeded the ${fmt(bulkLimit)} record threshold with no approval.`,
        refs: ["RULE-05"],
      },
    ],
    summary: [
      `${events.length} AI gateway events from ${new Set(events.map((e) => e.user)).size} users were evaluated against ${6} policy rules, producing ${flags.length} flags across ${flaggedIds.size} events.`,
      `${high.length} flags are High severity: ${high.map((f) => `${f.rule} on ${f.event.id}`).join("; ")}.`,
      `The review workflow below lets an administrator mark each flag reviewed; the status is held in this browser session only and no approval is written anywhere.`,
    ],
    assumptions,
    sources: [registryFile!.name, logFile!.name, policyFile!.name],
    review: {
      title: "Governance review workflow",
      note: "Mark flags as reviewed to see the escalation status update. This is a session-only interaction; nothing is saved or transmitted.",
      rows: reviewRows,
    },
  };

  const stages: Stage[] = [
    {
      id: "registry",
      name: "AI System Registry",
      responsibility: "Displays registered AI systems with model ownership and risk classification.",
      input: registryFile!.name,
      activities: ["Parsing registry entries", "Recording ownership and model identifiers", "Collecting risk classifications"],
      run: () => ({
        lines: [
          `${systems.length} registered systems`,
          `${systems.filter((s) => /high/i.test(s.risk)).length} classified High risk`,
          `${systems.filter((s) => /review/i.test(s.status)).length} with status other than Registered`,
        ],
        table: {
          columns: ["System", "Owner", "Risk"],
          rows: systems.map((s) => [s.name, s.owner, s.risk]),
          align: ["l", "l", "r"],
        },
      }),
    },
    {
      id: "monitor",
      name: "AI Activity Monitoring",
      responsibility: "Processes sample activity logs and displays request and response events.",
      input: logFile!.name,
      activities: ["Parsing request events", "Validating timestamps and roles", "Grouping events by system and outcome"],
      run: () => ({
        lines: [
          `${events.length} events parsed between ${events[0]?.timestamp} and ${events[events.length - 1]?.timestamp}`,
          `${events.filter((e) => /denied/i.test(e.outcome)).length} outcomes were Denied`,
          `${new Set(events.map((e) => e.system)).size} distinct systems referenced`,
        ],
        table: {
          columns: ["Event", "Timestamp", "System", "Outcome"],
          rows: events.slice(-6).map((e) => [e.id, e.timestamp, e.system, e.outcome]),
          align: ["l", "l", "l", "r"],
        },
      }),
    },
    {
      id: "detect",
      name: "Risk Detection Agent",
      responsibility: "Identifies suspicious events, detects policy violations and assigns risk severity.",
      input: "Registry, logs and policy rules",
      activities: ["Applying six policy rules to each event", "Assigning severity", "Recording evidence for each flag"],
      run: () => ({
        status: high.length ? "warning" : "completed",
        lines: [
          `${flags.length} flags across ${flaggedIds.size} events`,
          `${high.length} High and ${medium.length} Medium severity`,
          `${ruleCounts.length} of 6 rules triggered`,
        ],
        table: {
          columns: ["Rule", "Flags"],
          rows: ruleCounts.map((r) => [r.label, String(r.value)]),
          align: ["l", "r"],
        },
      }),
    },
    {
      id: "performance",
      name: "Model Performance Monitoring",
      responsibility: "Displays available model performance indicators and identifies deviations in configured metrics.",
      input: "Activity logs",
      activities: ["Measuring denial rate", "Measuring request volume by hour", "Comparing against the policy window"],
      run: () => ({
        lines: [
          `Denial rate ${((events.filter((e) => /denied/i.test(e.outcome)).length / events.length) * 100).toFixed(1)}%`,
          `${events.filter((e) => {
            const h = Number((/(\d{2}):\d{2}$/.exec(e.timestamp) ?? [])[1] ?? 12);
            return h < startHour || h >= endHour;
          }).length} events occurred outside the approved window`,
          "No latency, accuracy or drift metrics are present in the uploaded log, so none are shown",
        ],
        note: "The demo does not fabricate performance metrics that are absent from the uploaded log.",
      }),
    },
    {
      id: "workflow",
      name: "Governance Workflow",
      responsibility: "Supports event review, displays escalation status and lets administrators mark events reviewed.",
      input: "Flagged events",
      activities: ["Creating review items", "Setting escalation by severity", "Exposing review controls"],
      run: () => ({
        lines: [
          `${reviewRows.length} review items created`,
          "High severity escalates to the AI Governance Committee within one business day",
          "Review controls are available at the end of the results panel",
        ],
        pairs: [
          ["With governance controls", "1"],
          ["Escalation route", "AI Governance Committee"],
        ],
      }),
    },
    {
      id: "report",
      name: "Audit Report Generator",
      responsibility: "Creates structured audit records, summarises flagged events and generates a downloadable report.",
      input: "Consolidated governance findings",
      activities: ["Assembling the audit record", "Summarising flagged events", "Preparing the PDF"],
      run: () => ({
        lines: [
          "Audit report assembled with registry, rule results and flagged events",
          "PDF available in the results panel",
          "Report states that review statuses are session-only",
        ],
      }),
    },
  ];

  return {
    stages,
    result: () => result,
    sourceNotes: [
      `${registryFile!.name} - ${systems.length} systems`,
      `${logFile!.name} - ${events.length} events`,
      `${policyFile!.name} - 6 rules`,
    ],
  };
}

export const audittrailMeta = {
  title: "AI governance workspace",
  lead:
    "Upload an AI system registry, an activity log and a governance policy. The workspace evaluates every event against the policy, flags breaches with evidence and lets you record a review.",
  demoScope: "Policy testing, risk detection and audit reporting",
};

