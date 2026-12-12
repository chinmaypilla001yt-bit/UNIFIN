"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Check,
  CircleDashed,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Upload,
  X,
} from "lucide-react";
import type { ProductSlug } from "@/data/types";
import { PRODUCT_MAP } from "@/data/products";
import type { EcoSlug, StepOutput } from "@/lib/ecosystem/types";
import { ECO_DEMOS } from "@/lib/ecosystem/demos";
import { DATASETS } from "@/lib/ecosystem/datasets";
import { buildEcoReport } from "@/lib/ecosystem/report";
import { ProductIcon } from "@/components/ProductIcon";
import type { LoadedFile, SampleDoc } from "@/lib/demo/models";
import { DemoInputError } from "@/lib/demo/models";
import { ACCEPTED, downloadBlob, formatBytes, readUserFile } from "@/lib/demo/files";
import { extractPdfText } from "@/lib/demo/pdfread";

type Status = "waiting" | "processing" | "completed" | "warning" | "failed";

const EXECUTION_PHASES = [
  "Agent initialized",
  "Input received",
  "Data validation",
  "Analysis in progress",
  "Results generated",
  "Output passed to next agent",
];

/** Integrated packages contain one file per product input, so they exceed the
 *  six-file limit of an individual product workspace. */
const MAX_PACKAGE_FILES = 24;

function StatusChip({ status }: { status: Status }) {
  const map: Record<Status, { label: string; cls: string; icon: React.ReactNode }> = {
    waiting: { label: "Waiting for input", cls: "border-line text-muted", icon: <CircleDashed size={11} aria-hidden /> },
    processing: { label: "Processing", cls: "border-amber/60 text-amber", icon: <Loader2 size={11} className="animate-spin" aria-hidden /> },
    completed: { label: "Completed", cls: "border-pos/60 text-pos", icon: <Check size={11} aria-hidden /> },
    warning: { label: "Completed with warnings", cls: "border-amber/60 text-amber", icon: <AlertTriangle size={11} aria-hidden /> },
    failed: { label: "Failed", cls: "border-neg/60 text-neg", icon: <X size={11} aria-hidden /> },
  };
  const s = map[status];
  return (
    <span className={`num inline-flex items-center gap-1 border px-1.5 py-0.5 text-[0.5625rem] uppercase tracking-[0.1em] ${s.cls}`}>
      {s.icon}
      {s.label}
    </span>
  );
}

function DataTable({ table }: { table: NonNullable<StepOutput["table"]> }) {
  return (
    <div className="overflow-x-auto scroll-thin border border-line">
      <table className="w-full min-w-[420px] border-collapse">
        <caption className="num border-b border-line bg-obsidian/40 px-2 py-1.5 text-left text-[0.5625rem] uppercase tracking-wider text-muted">
          {table.title ?? "Output data"}
        </caption>
        <thead>
          <tr className="bg-obsidian/40">
            {table.columns.map((c, i) => (
              <th key={`${c}-${i}`} scope="col" className={`num px-2 py-1.5 text-[0.5625rem] font-normal uppercase tracking-wider text-muted ${table.align?.[i] === "r" ? "text-right" : "text-left"}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, ri) => (
            <tr key={ri} className="border-t border-line/60">
              {row.map((cell, ci) => (
                <td key={ci} className={`px-2 py-1.5 text-[0.75rem] ${ci === 0 ? "text-ink2" : "num text-ink"} ${table.align?.[ci] === "r" ? "text-right" : ""}`}>
                  {cell === "" ? "—" : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {table.foot && <p className="border-t border-line px-2 py-1.5 text-[0.6875rem] leading-snug text-muted">{table.foot}</p>}
    </div>
  );
}

export function IntegratedWorkspace({ slug }: { slug: EcoSlug }) {
  const demo = ECO_DEMOS[slug];
  const ds = DATASETS[slug];

  const [files, setFiles] = useState<LoadedFile[]>([]);
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [outputs, setOutputs] = useState<Record<string, StepOutput>>({});
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [active, setActive] = useState<string | null>(null);
  const [activePhase, setActivePhase] = useState(0);
  const [selected, setSelected] = useState<string>(demo.steps[0].id);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const outputsRef = useRef<Record<string, StepOutput>>({});
  const runId = useRef(0);
  const timers = useRef<number[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      runId.current += 1;
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, []);

  const stopTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const reset = () => {
    runId.current += 1;
    stopTimers();
    setFiles([]);
    setStatuses({});
    setOutputs({});
    outputsRef.current = {};
    setPhase("idle");
    setActive(null);
    setActivePhase(0);
    setSelected(demo.steps[0].id);
    setErrors([]);
    if (inputRef.current) inputRef.current.value = "";
  };

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    const incoming = Array.from(list);
    const next: LoadedFile[] = [];
    const problems: string[] = [];
    for (const file of incoming) {
      if (files.length + next.length >= MAX_PACKAGE_FILES) {
        problems.push(`${file.name} was not added: this workspace accepts up to ${MAX_PACKAGE_FILES} files. Remove one and try again.`);
        continue;
      }
      try {
        next.push(await readUserFile(file));
      } catch (err) {
        problems.push(err instanceof DemoInputError ? err.message : `${file.name} could not be read.`);
      }
    }
    if (next.length) setFiles((prev) => [...prev, ...next]);
    setErrors(problems);
    if (inputRef.current) inputRef.current.value = "";
  };

  const loadPackage = async () => {
    setBusy("Preparing the sample package");
    const next: LoadedFile[] = [];
    const problems: string[] = [];
    for (const doc of demo.docs) {
      try {
        const data = doc.build();
        if (typeof data === "string") {
          next.push({ id: `${doc.id}-${Date.now()}`, name: doc.filename, size: data.length, kind: "csv", text: data, sample: true });
        } else {
          const text = await extractPdfText(data);
          if (text.trim().length < 40) throw new Error("empty");
          next.push({ id: `${doc.id}-${Date.now()}`, name: doc.filename, size: data.byteLength, kind: "pdf", text, sample: true });
        }
      } catch {
        problems.push(`${doc.title} could not be generated in this browser. Download it and upload it separately.`);
      }
    }
    if (next.length) setFiles(next.slice(0, MAX_PACKAGE_FILES));
    setErrors(problems);
    setBusy(null);
  };

  const downloadDoc = (doc: SampleDoc) => {
    try {
      const data = doc.build();
      downloadBlob(doc.filename, data, doc.format === "pdf" ? "application/pdf" : "text/csv");
    } catch {
      setErrors([`${doc.title} could not be generated in this browser.`]);
    }
  };

  const activity = (outs: Record<string, StepOutput>) =>
    demo.steps
      .filter((s) => outs[s.id])
      .map((s) => ({
        step: s.title,
        product: PRODUCT_MAP[s.product].name,
        action: outs[s.id].headline,
        records: outs[s.id].payload.length + outs[s.id].metrics.length,
      }));

  const runFrom = (index: number, outs: Record<string, StepOutput>) => {
    const id = runId.current;
    const stageDelay = Math.max(700, Math.round(8000 / demo.steps.length));
    if (index >= demo.steps.length) {
      setActive(null);
      setActivePhase(EXECUTION_PHASES.length - 1);
      setPhase("done");
      return;
    }
    const step = demo.steps[index];
    setActive(step.id);
    setSelected(step.id);
    setActivePhase(0);
    setStatuses((p) => ({ ...p, [step.id]: "processing" }));

    let phase = 0;
    const tick = () => {
      phase += 1;
      if (phase < EXECUTION_PHASES.length && id === runId.current) {
        setActivePhase(phase);
        const phaseTimer = window.setTimeout(tick, stageDelay / EXECUTION_PHASES.length);
        timers.current.push(phaseTimer);
      }
    };
    timers.current.push(window.setTimeout(tick, stageDelay / EXECUTION_PHASES.length));

    const timer = window.setTimeout(() => {
      if (id !== runId.current) return;
      try {
        const out = step.run({ ds, files, upstream: outs, activity: activity(outs) });
        const next = { ...outs, [step.id]: out };
        outputsRef.current = next;
        setOutputs(next);
        setStatuses((p) => ({ ...p, [step.id]: out.status === "warning" ? "warning" : "completed" }));
        runFrom(index + 1, next);
      } catch {
        setStatuses((p) => ({ ...p, [step.id]: "failed" }));
        setErrors([`${PRODUCT_MAP[step.product].name} could not complete "${step.title}" in this browser. The workflow stopped at this stage; retry it or reset the demonstration.`]);
      }
    }, stageDelay);
    timers.current.push(timer);
  };

  const start = () => {
    runId.current += 1;
    stopTimers();
    outputsRef.current = {};
    setOutputs({});
    setErrors([]);
    setStatuses({});
    setPhase("running");
    runFrom(0, {});
  };

  const retry = (index: number) => {
    if (phase === "running") return;
    runId.current += 1;
    stopTimers();
    const outs = { ...outputsRef.current };
    for (let i = index; i < demo.steps.length; i++) {
      delete outs[demo.steps[i].id];
      setStatuses((p) => {
        const c = { ...p };
        delete c[demo.steps[i].id];
        return c;
      });
    }
    // Keep upstream results; recompute the failed step and everything after it.
    outputsRef.current = outs;
    setOutputs(outs);
    setErrors([]);
    setPhase("running");
    runFrom(index, outs);
  };

  const downloadReport = () => {
    try {
      const labels: Record<string, string> = {};
      demo.steps.forEach((s) => {
        const st = statuses[s.id];
        labels[s.id] = st === "warning" ? "Completed with warnings" : st === "completed" ? "Completed" : st ? "Not completed" : "Not run";
      });
      const pdf = buildEcoReport(demo, outputs, files, labels);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(`${demo.slug}-integrated-report-${stamp}.pdf`, pdf, "application/pdf");
    } catch {
      setErrors(["The consolidated report could not be generated in this browser. Run the demonstration again and retry."]);
    }
  };

  const completed = demo.steps.filter((s) => outputs[s.id]);
  const activeIndex = active ? demo.steps.findIndex((s) => s.id === active) : -1;
  const selectedStep = demo.steps.find((s) => s.id === selected) ?? demo.steps[0];
  const selectedOutput = outputs[selectedStep.id];
  const upstreamStep = demo.steps.find((s) => s.downstream === selectedStep.id);
  const upstreamOutput = upstreamStep ? outputs[upstreamStep.id] : undefined;
  const downstreamStep = demo.steps.find((s) => s.id === selectedStep.downstream);
  const statusOf = (id: string): Status => statuses[id] ?? "waiting";
  const done = phase === "done";
  const progress =
    phase === "done"
      ? 100
      : phase === "running" && activeIndex >= 0
        ? Math.min(99, Math.round(((activeIndex + (activePhase + 1) / EXECUTION_PHASES.length) / demo.steps.length) * 100))
        : completed.length > 0
          ? Math.min(99, Math.round((completed.length / demo.steps.length) * 100))
          : 0;
  const executionLabel =
    phase === "done"
      ? "Workflow completed"
      : phase === "running" && activeIndex >= 0
        ? `Step ${activeIndex + 1} of ${demo.steps.length}: ${demo.steps[activeIndex].title} — ${EXECUTION_PHASES[activePhase]}`
        : completed.length > 0
          ? `${completed.length} of ${demo.steps.length} stages complete`
          : "Ready to run";

  return (
    <div className="space-y-10">
      {/* Environment header */}
      <div className="border border-line bg-graphite p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.625rem] uppercase tracking-[0.12em]">
              <span className="flex items-center gap-1.5 text-amber"><ShieldAlert size={13} aria-hidden /> Demo environment</span>
              <span className="text-ink2">{demo.industry}</span>
              <span className="text-muted">Fictional data · runs in your browser</span>
            </p>
            <h2 className="mt-2 text-xl text-ink sm:text-2xl">{demo.scenario}</h2>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-ink2">{demo.problem}</p>
            <p className="num mt-2 text-[0.625rem] uppercase tracking-wider text-muted">
              Calculations run on the bundled fictional scenario dataset; uploaded files are parsed and inventoried in this browser but do not replace those scenario figures
            </p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {Array.from(new Set(demo.products)).map((slug) => (
                <li key={slug} className="flex items-center gap-1.5 border border-line px-2 py-1">
                  <span style={{ color: PRODUCT_MAP[slug].accent }}><ProductIcon slug={slug} size={13} /></span>
                  <span className="num text-[0.625rem] uppercase tracking-wider text-ink2">{PRODUCT_MAP[slug].name}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col items-stretch gap-2">
            <button type="button" onClick={start} disabled={phase === "running"} className="btn btn-primary">
              {phase === "running" ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Play size={15} aria-hidden />}
              {phase === "running" ? "Running workflow…" : done ? "Run integrated demo again" : "Start Integrated Demo"}
            </button>
            <button type="button" onClick={reset} className="btn btn-ghost">
              <RotateCcw size={15} aria-hidden /> Reset demonstration
            </button>
          </div>
        </div>
      </div>

      {errors.length > 0 && (
        <div role="alert" className="border border-neg/50 bg-[rgba(216,108,104,0.06)] p-4">
          <p className="num flex items-center gap-2 text-[0.625rem] uppercase tracking-wider text-neg"><AlertTriangle size={13} aria-hidden /> Could not continue</p>
          <ul className="mt-2 space-y-1.5">
            {errors.map((e) => <li key={e} className="text-[0.875rem] leading-relaxed text-ink2">{e}</li>)}
          </ul>
        </div>
      )}

      {/* Sample package and upload */}
      <section aria-labelledby="eco-input">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="eco-input" className="num text-[0.6875rem] uppercase tracking-[0.14em] text-amber">1 · Sample package and input</h2>
          <p className="num text-[0.625rem] uppercase tracking-wider text-muted">{demo.docs.length} files · {files.length} loaded</p>
        </div>
        <div className="mt-3 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); void addFiles(e.dataTransfer.files); }}
              className={`border border-dashed p-5 transition-colors ${dragging ? "border-amber bg-[rgba(210,166,83,0.06)]" : "border-line bg-graphite"}`}
            >
              <p className="flex items-center gap-2 font-medium text-ink"><Upload size={16} aria-hidden /> Upload the package or your own documents</p>
              <p className="mt-1.5 text-[0.875rem] leading-relaxed text-ink2">
                PDF, CSV and TXT up to 10 MB each; {MAX_PACKAGE_FILES} files per workflow. The workflow parses uploaded text in this browser and never sends a file anywhere.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <label className="btn btn-primary cursor-pointer">
                  Choose files
                  <input ref={inputRef} type="file" accept={ACCEPTED} multiple className="sr-only" onChange={(e) => void addFiles(e.target.files)} />
                </label>
                <button type="button" onClick={() => void loadPackage()} disabled={Boolean(busy)} className="btn btn-ghost">
                  {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Download size={15} aria-hidden />}
                  Load sample package
                </button>
              </div>
              <p className="num mt-3 text-[0.625rem] uppercase tracking-wider text-muted">
                {busy ?? "The package is generated in this browser, then read exactly as an upload would be"}
              </p>
            </div>

            <ul className="mt-3 divide-y divide-line border border-line bg-graphite">
              {files.length === 0 && <li className="px-4 py-5 text-center text-[0.875rem] text-muted">No files loaded. Load the sample package or upload documents.</li>}
              {files.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="text-ink2" aria-hidden>{f.kind === "csv" ? <FileSpreadsheet size={15} /> : <FileText size={15} />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.875rem] text-ink">{f.name}</span>
                    <span className="num block text-[0.625rem] uppercase tracking-wider text-muted">{f.kind} · {formatBytes(f.size)} · parsed{f.sample ? " · sample" : ""}</span>
                  </span>
                  <button type="button" onClick={() => setFiles((prev) => prev.filter((x) => x.id !== f.id))} aria-label={`Remove ${f.name}`} className="border border-line p-1.5 text-ink2 transition-colors hover:border-neg hover:text-neg">
                    <X size={12} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-line bg-graphite">
            <ul className="max-h-[26rem] divide-y divide-line overflow-y-auto scroll-thin">
              {demo.docs.map((doc) => (
                <li key={doc.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[0.875rem] text-ink">{doc.title}</p>
                    <p className="mt-0.5 text-[0.75rem] leading-snug text-muted">{doc.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadDoc(doc)}
                    className="num flex shrink-0 items-center gap-1 border border-line px-2 py-1 text-[0.5625rem] uppercase tracking-wider text-ink2 transition-colors hover:border-amber hover:text-ink"
                    aria-label={`Download ${doc.title}`}
                  >
                    <Download size={10} aria-hidden /> {doc.format.toUpperCase()}
                  </button>
                </li>
              ))}
            </ul>
            <p className="border-t border-line px-3 py-2 text-[0.75rem] leading-snug text-muted">
              All files are fictional. Download one, upload it again, and the workflow parses it in this browser.
            </p>
          </div>
        </div>
      </section>

      {/* Execution progress */}
      <div className="border border-line bg-graphite p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="num text-[0.625rem] uppercase tracking-[0.12em] text-ink2">Execution progress</p>
          <p className="num text-[0.75rem] text-amber">{progress}%</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden bg-obsidian/60" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Integrated workflow execution progress">
          <div className="h-full transition-[width] duration-300 ease-out bg-amber" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-[0.8125rem] text-ink2">{executionLabel}</p>
        <p className="num mt-1 text-[0.625rem] uppercase tracking-wider text-muted">Simulated in-browser execution of the connected product pipeline; calculations use the bundled scenario data.</p>
      </div>

      {/* Pipeline + execution panel */}
      <section aria-labelledby="eco-pipeline" className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="eco-pipeline" className="num text-[0.6875rem] uppercase tracking-[0.14em] text-amber">2 · Connected product pipeline</h2>
            <p className="num text-[0.625rem] uppercase tracking-wider text-muted">{completed.length}/{demo.steps.length} complete</p>
          </div>
          <ol className="mt-3">
            {demo.steps.map((s, i) => {
              const st = statusOf(s.id);
              const out = outputs[s.id];
              const isActive = active === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(s.id)}
                    aria-pressed={selected === s.id}
                    className={`w-full border p-3 text-left transition-colors ${selected === s.id ? "border-amber bg-panel/50" : isActive ? "border-amber/60 bg-graphite" : "border-line bg-graphite hover:border-[#4a4f58]"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="num flex items-center gap-2 text-[0.625rem] uppercase tracking-wider text-muted">
                        <span style={{ color: PRODUCT_MAP[s.product].accent }}><ProductIcon slug={s.product} size={14} /></span>
                        {String(i + 1).padStart(2, "0")} · {PRODUCT_MAP[s.product].name}
                      </span>
                      <StatusChip status={st} />
                    </div>
                    <p className="mt-1.5 text-[0.875rem] text-ink">{s.title}</p>
                    {out && <p className="mt-1 line-clamp-2 text-[0.75rem] leading-snug text-muted">{out.headline}</p>}
                  </button>
                  {i < demo.steps.length - 1 && (
                    <div className="flex items-center gap-2 py-1 pl-4">
                      <ArrowDown size={12} className="text-muted" aria-hidden />
                      <span className="num text-[0.5625rem] uppercase tracking-wider text-muted">
                        {s.handoff?.length ? `handoff · ${s.handoff.length} fields` : "workflow activity"}
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        <div className="border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="num flex items-center gap-2 text-[0.625rem] uppercase tracking-[0.14em]" style={{ color: PRODUCT_MAP[selectedStep.product].accent }}>
                <ProductIcon slug={selectedStep.product} size={14} />
                {PRODUCT_MAP[selectedStep.product].name}
              </p>
              <h3 className="mt-2 text-xl text-ink">{selectedStep.title}</h3>
            </div>
            <StatusChip status={statusOf(selectedStep.id)} />
          </div>
          <p className="mt-2 text-[0.9rem] leading-relaxed text-ink2">{selectedStep.responsibility}</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="num text-[0.625rem] uppercase tracking-wider text-muted">Input received</p>
              <ul className="mt-2 space-y-1.5">
                {selectedStep.receives.map((r) => <li key={r} className="flex gap-2 text-[0.8125rem] text-ink2"><span aria-hidden className="mt-[0.6em] h-1 w-1 shrink-0 bg-amber" />{r}</li>)}
              </ul>
              {upstreamOutput && upstreamStep?.handoff?.length && (
                <div className="mt-3 border border-line bg-graphite p-3">
                  <p className="num text-[0.5625rem] uppercase tracking-wider text-amber">Structured input from {PRODUCT_MAP[upstreamStep.product].name}</p>
                  <dl className="mt-2 space-y-1">
                    {upstreamStep.handoff.map((field) => (
                      <div key={field} className="flex justify-between gap-3 border-b border-line/50 pb-1">
                        <dt className="text-[0.75rem] text-muted">{field}</dt>
                        <dd className="num text-right text-[0.75rem] text-ink2">{upstreamOutput.payload.find((p) => p.field === field)?.value ?? "—"}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
            <div>
              <p className="num text-[0.625rem] uppercase tracking-wider text-muted">Agents activated</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {selectedStep.agents.map((a) => <li key={a} className="border border-line px-2 py-0.5 text-[0.6875rem] text-ink2">{a}</li>)}
              </ul>
              <p className="num mt-4 text-[0.625rem] uppercase tracking-wider text-muted">Downstream receiving its output</p>
              {downstreamStep ? (
                <p className="mt-1.5 flex items-center gap-2 text-[0.8125rem] text-ink2">
                  <ArrowRight size={12} className="text-amber" aria-hidden />
                  {PRODUCT_MAP[downstreamStep.product].name} · {downstreamStep.title}
                </p>
              ) : (
                <p className="mt-1.5 text-[0.8125rem] text-muted">Final stage — its output feeds the consolidated report.</p>
              )}
            </div>
          </div>

          <div className="mt-5">
            <p className="num text-[0.625rem] uppercase tracking-wider text-muted">Processing activities</p>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {selectedStep.activities.map((a) => (
                <li key={a} className="flex items-start gap-2 text-[0.8125rem] text-ink2">
                  {statusOf(selectedStep.id) === "processing" ? <Loader2 size={11} className="mt-1 shrink-0 animate-spin text-amber" aria-hidden /> : <Check size={11} className={`mt-1 shrink-0 ${selectedOutput ? "text-pos" : "text-muted"}`} aria-hidden />}
                  {a}
                </li>
              ))}
            </ul>
            {statusOf(selectedStep.id) === "processing" && selected === active && (
              <ol className="mt-4 grid gap-1 sm:grid-cols-2" aria-label="Step execution stages">
                {EXECUTION_PHASES.map((phaseName, i) => (
                  <li key={phaseName} className={`flex items-center gap-2 text-[0.75rem] ${i <= activePhase ? "text-amber" : "text-muted"}`}>
                    {i < activePhase ? <Check size={11} aria-hidden /> : i === activePhase ? <Loader2 size={11} className="animate-spin" aria-hidden /> : <CircleDashed size={11} aria-hidden />}
                    {phaseName}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {selectedOutput ? (
            <div className="mt-5 border-t border-line pt-4">
              <p className="num text-[0.625rem] uppercase tracking-wider text-amber">Outputs generated</p>
              <p className="mt-2 text-[0.9375rem] text-ink">{selectedOutput.headline}</p>
              <ul className="mt-2 space-y-1">
                {selectedOutput.lines.map((l) => <li key={l} className="flex gap-2 text-[0.8125rem] leading-snug text-ink2"><span aria-hidden className="mt-[0.55em] h-1 w-1 shrink-0 bg-amber" />{l}</li>)}
              </ul>
              <dl className="mt-3 grid gap-x-5 gap-y-1 sm:grid-cols-2">
                {selectedOutput.metrics.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-line/60 pb-1">
                    <dt className="text-[0.75rem] text-muted">{k}</dt>
                    <dd className="num text-right text-[0.75rem] text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              {selectedOutput.table && <div className="mt-4"><DataTable table={selectedOutput.table} /></div>}
              {selectedOutput.findings.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {selectedOutput.findings.map((f) => (
                    <li key={f.title} className={`border-l-2 bg-graphite p-3 ${f.tone === "high" ? "border-neg" : f.tone === "warn" ? "border-amber" : f.tone === "pos" ? "border-pos" : "border-line"}`}>
                      <p className="text-[0.8125rem] font-medium text-ink">{f.title}</p>
                      <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink2">{f.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="mt-5">
              <p className="border border-dashed border-line bg-graphite/60 p-4 text-[0.8125rem] text-ink2">
                {statusOf(selectedStep.id) === "processing"
                  ? "This product is processing the supplied data."
                  : statusOf(selectedStep.id) === "failed"
                    ? "This stage did not complete. Its upstream results are intact, so it can be retried without rerunning the whole workflow."
                    : "Start the integrated demo to execute this stage. Its output appears here when complete."}
              </p>
              {statusOf(selectedStep.id) === "failed" && (
                <button type="button" onClick={() => retry(demo.steps.findIndex((s) => s.id === selectedStep.id))} className="btn btn-ghost mt-3">Retry this stage</button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Consolidated results */}
      <section aria-labelledby="eco-results">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="eco-results" className="num text-[0.6875rem] uppercase tracking-[0.14em] text-amber">3 · Consolidated results</h2>
          {completed.length > 0 && (
            <button type="button" onClick={downloadReport} className="btn btn-ghost"><Download size={15} aria-hidden /> Download integrated report</button>
          )}
        </div>

        {completed.length === 0 ? (
          <div className="mt-3 border border-dashed border-line bg-graphite/60 p-8 text-center text-[0.875rem] text-ink2">
            The consolidated report appears when the workflow completes. Each product&apos;s output is also inspectable in the pipeline above.
          </div>
        ) : (
          <>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {completed.map((s) => {
                const out = outputs[s.id];
                return (
                  <article key={s.id} className="border border-line bg-graphite p-4">
                    <p className="num flex items-center gap-2 text-[0.5625rem] uppercase tracking-wider" style={{ color: PRODUCT_MAP[s.product].accent }}>
                      <ProductIcon slug={s.product} size={12} /> {PRODUCT_MAP[s.product].name}
                    </p>
                    <p className="mt-1.5 text-[0.875rem] text-ink">{s.title}</p>
                    <p className="mt-1 text-[0.75rem] leading-snug text-muted">{out.headline}</p>
                    <dl className="mt-2.5">
                      {out.metrics.slice(0, 3).map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-3 border-b border-line/50 py-0.5">
                          <dt className="text-[0.6875rem] text-muted">{k}</dt>
                          <dd className="num text-right text-[0.6875rem] text-ink">{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <button type="button" onClick={() => { setSelected(s.id); document.getElementById("eco-pipeline")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="num mt-3 text-[0.5625rem] uppercase tracking-wider text-amber hover:text-ink">
                      Inspect product output
                    </button>
                  </article>
                );
              })}
            </div>

            <div className="mt-4 border border-line bg-surface p-4 sm:p-5">
              <p className="num text-[0.625rem] uppercase tracking-wider text-amber">Consolidated findings</p>
              <ul className="mt-2 space-y-2">
                {completed.flatMap((s) => outputs[s.id].findings.map((f) => ({ ...f, product: PRODUCT_MAP[s.product].name }))).slice(0, 10).map((f) => (
                  <li key={`${f.product}-${f.title}`} className={`border-l-2 pl-3 ${f.tone === "high" ? "border-neg" : f.tone === "warn" ? "border-amber" : f.tone === "pos" ? "border-pos" : "border-line"}`}>
                    <p className="text-[0.8125rem] text-ink">{f.product} · {f.title}</p>
                    <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-ink2">{f.body}</p>
                  </li>
                ))}
              </ul>
            </div>

            {done && (
              <div className="mt-4 border border-amber/50 bg-[rgba(210,166,83,0.05)] p-5">
                <p className="num text-[0.625rem] uppercase tracking-[0.14em] text-amber">Workflow complete</p>
                <h3 className="mt-1.5 text-xl text-ink">{demo.reportTitle}</h3>
                <p className="mt-2 max-w-2xl text-[0.875rem] leading-relaxed text-ink2">
                  The report contains the scenario, every product&apos;s execution status, structured outputs, findings, the handoffs between products and the stated limitations. It is generated from this run in your browser.
                </p>
                <button type="button" onClick={downloadReport} className="btn btn-primary mt-3"><Download size={15} aria-hidden /> Download consolidated report (PDF)</button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Commercial CTA */}
      <section className="border border-line bg-surface p-6 sm:p-8">
        <p className="num text-[0.625rem] uppercase tracking-[0.14em] text-amber">Commercial next step</p>
        <h2 className="mt-2 text-2xl text-ink sm:text-3xl">Experience the power of connected financial intelligence.</h2>
        <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-ink2">
          This workflow used {new Set(demo.products).size} UNIFIN products on fictional data. A production deployment would connect your own data rooms, market feeds, portfolio systems and governance controls.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/contact" className="btn btn-primary">Request an Enterprise Demo <ArrowRight size={15} aria-hidden /></Link>
          <Link href="/contact" className="btn btn-ghost">Discuss Your Requirements</Link>
          <Link href="/demo" className="btn btn-ghost">Explore Individual Products</Link>
          <Link href="/contact" className="btn btn-ghost">Contact Sales</Link>
        </div>
      </section>
    </div>
  );
}
