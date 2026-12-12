"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CircleDashed,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Upload,
  X,
} from "lucide-react";
import type { ProductSlug } from "@/data/types";
import type { AgentOutput, DemoDefinition, DemoPipeline, DemoResult, LoadedFile, SampleDoc, Stage } from "@/lib/demo/models";
import { DEMOS } from "@/lib/demo";
import { ACCEPTED, MAX_FILES, downloadBlob, formatBytes, readUserFile } from "@/lib/demo/files";
import { extractPdfText } from "@/lib/demo/pdfread";
import { buildReport } from "@/lib/demo/report";
import { DemoInputError } from "@/lib/demo/models";
import { ResultPanel } from "./ResultPanel";

type Phase = "idle" | "running" | "done" | "error";
type StageState = { status: "processing" | "done" | "failed"; output?: AgentOutput };

const EXECUTION_PHASES = [
  "Agent initialized",
  "Input received",
  "Data validation",
  "Analysis in progress",
  "Results generated",
  "Output passed to next agent",
];

function StatusChip({ status }: { status: "waiting" | "processing" | "completed" | "warning" | "failed" }) {
  const map = {
    waiting: { label: "Waiting", cls: "border-line text-muted", icon: <CircleDashed size={12} aria-hidden /> },
    processing: { label: "Processing", cls: "border-amber/60 text-amber", icon: <Loader2 size={12} className="animate-spin" aria-hidden /> },
    completed: { label: "Completed", cls: "border-pos/60 text-pos", icon: <Check size={12} aria-hidden /> },
    warning: { label: "Completed with warnings", cls: "border-amber/60 text-amber", icon: <AlertTriangle size={12} aria-hidden /> },
    failed: { label: "Failed", cls: "border-neg/60 text-neg", icon: <X size={12} aria-hidden /> },
  }[status];
  return (
    <span className={`num inline-flex items-center gap-1.5 border px-1.5 py-0.5 text-[0.5625rem] uppercase tracking-[0.1em] ${map.cls}`}>
      {map.icon}
      {map.label}
    </span>
  );
}

function AgentCard({ stage, index, state, accent, activePhase }: { stage: Stage; index: number; state?: StageState; accent: string; activePhase?: number }) {
  const status = !state ? "waiting" : state.status === "processing" ? "processing" : state.output?.status === "warning" ? "warning" : state.status === "failed" ? "failed" : "completed";
  return (
    <li className="relative pl-8 sm:pl-10">
      <span aria-hidden className="absolute left-0 top-1 flex h-6 w-6 items-center justify-center border border-line bg-graphite num text-[0.625rem]" style={{ color: accent }}>
        {String(index + 1).padStart(2, "0")}
      </span>
      <span aria-hidden className="absolute bottom-0 left-[11px] top-8 w-px bg-line" />
      <div className="border border-line bg-graphite p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-medium text-ink">{stage.name}</h3>
            <p className="mt-1 max-w-2xl text-[0.875rem] leading-relaxed text-ink2">{stage.responsibility}</p>
          </div>
          <StatusChip status={status} />
        </div>

        <dl className="mt-3 space-y-1.5 border-t border-line pt-3">
          <div className="flex flex-wrap gap-x-2">
            <dt className="num text-[0.5625rem] uppercase tracking-[0.1em] text-muted">Input</dt>
            <dd className="num text-[0.6875rem] text-ink2">{stage.input}</dd>
          </div>
        </dl>

        {status === "processing" && (
          <ul className="mt-3 space-y-1.5">
            {stage.activities.map((a, i) => (
              <li key={a} className="flex items-center gap-2 text-[0.75rem] text-ink2">
                <Loader2 size={11} className="animate-spin text-amber" style={{ animationDelay: `${i * 120}ms` }} aria-hidden />
                {a}
              </li>
            ))}
          </ul>
        )}

        {status === "processing" && activePhase !== undefined && (
          <ol className="mt-3 grid gap-1 sm:grid-cols-2" aria-label="Agent execution stages">
            {EXECUTION_PHASES.map((phase, i) => (
              <li key={phase} className={`flex items-center gap-2 text-[0.75rem] ${i <= activePhase ? "text-amber" : "text-muted"}`}>
                {i < activePhase ? (
                  <Check size={11} aria-hidden />
                ) : i === activePhase ? (
                  <Loader2 size={11} className="animate-spin" aria-hidden />
                ) : (
                  <CircleDashed size={11} aria-hidden />
                )}
                {phase}
              </li>
            ))}
          </ol>
        )}

        {state?.output && (
          <div className="mt-3 space-y-3 border-t border-line pt-3" style={status === "warning" ? { borderColor: "rgba(210,166,83,0.5)" } : undefined}>
            <div>
              <p className="num text-[0.5625rem] uppercase tracking-[0.1em] text-muted">Processing performed</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {stage.activities.map((a) => (
                  <li key={a} className="border border-line px-1.5 py-0.5 text-[0.6875rem] text-muted">{a}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="num text-[0.5625rem] uppercase tracking-[0.1em] text-muted">Output</p>
              <ul className="mt-1.5 space-y-1">
                {state.output.lines.map((line) => (
                  <li key={line} className="flex gap-2 text-[0.8125rem] leading-snug text-ink">
                    <span aria-hidden className="mt-[0.55em] h-1 w-1 shrink-0" style={{ background: accent }} />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
            {state.output.pairs && (
              <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                {state.output.pairs.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-line/60 pb-1">
                    <dt className="text-[0.75rem] text-muted">{k}</dt>
                    <dd className="num text-right text-[0.75rem] text-ink2">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {state.output.table && (
              <div className="overflow-x-auto scroll-thin border border-line">
                <table className="w-full min-w-[380px] border-collapse">
                  <thead>
                    <tr className="bg-obsidian/40">
                      {state.output.table.columns.map((c, i) => (
                        <th key={`${c}-${i}`} scope="col" className={`num px-2 py-1.5 text-[0.5625rem] font-normal uppercase tracking-wider text-muted ${state.output?.table?.align?.[i] === "r" ? "text-right" : "text-left"}`}>
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {state.output.table.rows.slice(0, 12).map((row, ri) => (
                      <tr key={ri} className="border-t border-line/60">
                        {row.map((cell, ci) => (
                          <td key={ci} className={`px-2 py-1.5 text-[0.75rem] ${ci === 0 ? "text-ink2" : "num text-ink"} ${state.output?.table?.align?.[ci] === "r" ? "text-right" : ""}`}>
                            {cell === "" ? "—" : cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {state.output.note && <p className="text-[0.75rem] leading-snug text-muted">{state.output.note}</p>}
          </div>
        )}
      </div>
    </li>
  );
}

export function DemoWorkspace({ slug }: { slug: ProductSlug }) {
  const demo: DemoDefinition = DEMOS[slug];
  const [files, setFiles] = useState<LoadedFile[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pipeline, setPipeline] = useState<DemoPipeline | null>(null);
  const [stages, setStages] = useState<Record<string, StageState>>({});
  const [activeStage, setActiveStage] = useState(-1);
  const [activePhase, setActivePhase] = useState(0);
  const [result, setResult] = useState<DemoResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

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
    setStages({});
    setPipeline(null);
    setResult(null);
    setPhase("idle");
    setErrors([]);
    setActiveStage(-1);
    setActivePhase(0);
    if (inputRef.current) inputRef.current.value = "";
  };

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    const incoming = Array.from(list);
    const next: LoadedFile[] = [];
    const problems: string[] = [];
    for (const file of incoming) {
      if (files.length + next.length >= MAX_FILES) {
        problems.push(`${file.name} was not added: this workspace accepts up to ${MAX_FILES} files. Remove one and try again.`);
        continue;
      }
      try {
        next.push(await readUserFile(file));
      } catch (err) {
        problems.push(err instanceof DemoInputError ? err.message : `${file.name} could not be read. Try another file.`);
      }
    }
    if (next.length) {
      setFiles((prev) => [...prev, ...next]);
      setPhase((p) => (p === "done" ? "idle" : p));
    }
    setErrors(problems);
    if (inputRef.current) inputRef.current.value = "";
  };

  const loadSample = async (docs: SampleDoc[]) => {
    setBusy("Loading sample documents");
    const problems: string[] = [];
    const next: LoadedFile[] = [];
    for (const doc of docs) {
      try {
        const data = doc.build();
        if (typeof data === "string") {
          next.push({ id: `${doc.id}-${Date.now()}`, name: doc.filename, size: data.length, kind: "csv", text: data, sample: true });
        } else {
          const text = await extractPdfText(data);
          if (text.trim().length < 40) throw new Error("The generated sample PDF did not yield readable text.");
          next.push({ id: `${doc.id}-${Date.now()}`, name: doc.filename, size: data.byteLength, kind: "pdf", text, sample: true });
        }
      } catch {
        problems.push(`${doc.title} could not be prepared in this browser. Download it and upload it manually instead.`);
      }
    }
    if (next.length) {
      setFiles((prev) => [...prev.filter((f) => !next.some((n) => n.name === f.name)), ...next].slice(0, MAX_FILES));
      setPhase("idle");
    }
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

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    if (phase === "done") setPhase("idle");
  };

  const run = () => {
    setErrors([]);
    let built: DemoPipeline;
    try {
      built = demo.build(files);
    } catch (err) {
      setPhase("error");
      setResult(null);
      setPipeline(null);
      setErrors([err instanceof DemoInputError ? err.message : "The uploaded documents could not be interpreted. Check the files and try again."]);
      return;
    }

    const stageDelay = Math.max(700, Math.round(8000 / built.stages.length));
    runId.current += 1;
    const id = runId.current;
    stopTimers();
    setPipeline(built);
    setStages({});
    setResult(null);
    setPhase("running");
    setActiveStage(0);
    setActivePhase(0);

    let index = 0;
    const step = () => {
      if (id !== runId.current) return;
      if (index >= built.stages.length) {
        setActiveStage(-1);
        setActivePhase(EXECUTION_PHASES.length - 1);
        setResult(built.result());
        setPhase("done");
        return;
      }
      const stage = built.stages[index];
      setActiveStage(index);
      setActivePhase(0);
      setStages((prev) => ({ ...prev, [stage.id]: { status: "processing" } }));

      let phase = 0;
      const tick = () => {
        phase += 1;
        if (phase < EXECUTION_PHASES.length && id === runId.current) {
          setActivePhase(phase);
          const phaseTimer = window.setTimeout(tick, stageDelay / EXECUTION_PHASES.length);
          timers.current.push(phaseTimer);
        }
      };
      const firstPhaseTimer = window.setTimeout(tick, stageDelay / EXECUTION_PHASES.length);
      timers.current.push(firstPhaseTimer);

      const timer = window.setTimeout(() => {
        if (id !== runId.current) return;
        try {
          const output = stage.run();
          setStages((prev) => ({ ...prev, [stage.id]: { status: "done", output } }));
        } catch {
          setStages((prev) => ({ ...prev, [stage.id]: { status: "failed" } }));
        }
        index += 1;
        step();
      }, stageDelay);
      timers.current.push(timer);
    };
    step();
  };

  const downloadReport = () => {
    if (!result || !pipeline) return;
    try {
      const pdf = buildReport(
        demo,
        result,
        files,
        pipeline.stages.map((s) => ({
          name: s.name,
          responsibility: s.responsibility,
          status: stages[s.id]?.status === "done" ? (stages[s.id]?.output?.status === "warning" ? "Completed with warnings" : "Completed") : "Not run",
        })),
      );
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(`${demo.slug}-demo-report-${stamp}.pdf`, pdf, "application/pdf");
    } catch {
      setErrors(["The report could not be generated in this browser. Try running the demonstration again."]);
    }
  };

  const requiredDocs = demo.docs.filter((d) => d.required);
  const canRun = files.length > 0 && phase !== "running";
  const doneCount = Object.values(stages).filter((s) => s.output).length;
  const stageCount = pipeline?.stages.length ?? 0;
  const progress =
    phase === "done"
      ? 100
      : phase === "running" && stageCount > 0
        ? Math.min(99, Math.round(((activeStage + (activePhase + 1) / EXECUTION_PHASES.length) / stageCount) * 100))
        : 0;
  const executionLabel =
    phase === "done"
      ? "Workflow completed"
      : phase === "running"
        ? `Agent ${activeStage + 1} of ${stageCount}: ${pipeline?.stages[activeStage]?.name ?? ""} — ${EXECUTION_PHASES[activePhase]}`
        : phase === "error"
          ? "Execution stopped"
          : "Ready to run";

  return (
    <div className="space-y-10">
      {/* Demo environment header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-graphite px-4 py-3">
        <p className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.625rem] uppercase tracking-[0.12em] text-ink2">
          <span className="flex items-center gap-1.5 text-amber"><ShieldAlert size={13} aria-hidden /> Demo environment</span>
          <span>Fictional data</span>
          <span>Runs in your browser</span>
          <span>No uploads leave this device</span>
        </p>
        <button type="button" onClick={reset} className="num flex items-center gap-1.5 border border-line px-2.5 py-1.5 text-[0.625rem] uppercase tracking-wider text-ink2 transition-colors hover:border-amber hover:text-ink">
          <RotateCcw size={12} aria-hidden /> Reset workspace
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["01", "Upload or use sample data", `${files.length} file(s) in the workspace`],
          ["02", "Run the agent pipeline", `${doneCount}/${pipeline?.stages.length ?? 0} agents complete`],
          ["03", "Review results and report", result ? "Available below" : "Not generated yet"],
        ].map(([n, t, s], i) => (
          <div key={n} className={`border p-3 ${i === 2 && result ? "border-amber/60 bg-[rgba(210,166,83,0.06)]" : "border-line bg-graphite"}`}>
            <p className="num text-[0.625rem]" style={{ color: demo.accent }}>{n}</p>
            <p className="mt-1 text-[0.875rem] text-ink">{t}</p>
            <p className="num mt-0.5 text-[0.625rem] text-muted">{s}</p>
          </div>
        ))}
      </div>

      {errors.length > 0 && (
        <div role="alert" className="border border-neg/50 bg-[rgba(216,108,104,0.06)] p-4">
          <p className="num flex items-center gap-2 text-[0.625rem] uppercase tracking-wider text-neg"><AlertTriangle size={13} aria-hidden /> Could not continue</p>
          <ul className="mt-2 space-y-1.5">
            {errors.map((e) => (
              <li key={e} className="text-[0.875rem] leading-relaxed text-ink2">{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 1 - Input workspace */}
      <section aria-labelledby="demo-input" className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h2 id="demo-input" className="num text-[0.6875rem] uppercase tracking-[0.14em] text-amber">1 · Input workspace</h2>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void addFiles(e.dataTransfer.files);
            }}
            className={`mt-3 border border-dashed p-6 transition-colors ${dragging ? "border-amber bg-[rgba(210,166,83,0.06)]" : "border-line bg-graphite"}`}
          >
            <p className="flex items-center gap-2 font-medium text-ink"><Upload size={16} aria-hidden /> Upload documents</p>
            <p className="mt-1.5 text-[0.875rem] leading-relaxed text-ink2">
              Drag files here or choose them from this device. PDF, CSV and TXT up to 10 MB each, {MAX_FILES} files per run. PDF text is extracted locally; scanned PDFs are rejected because no OCR is included.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <label className="btn btn-primary cursor-pointer">
                Choose files
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPTED}
                  multiple
                  className="sr-only"
                  onChange={(e) => void addFiles(e.target.files)}
                />
              </label>
              <button
                type="button"
                onClick={() => void loadSample(requiredDocs)}
                className="btn btn-ghost"
                disabled={Boolean(busy)}
              >
                {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <FileText size={15} aria-hidden />}
                Use sample documents
              </button>
            </div>
            <p className="num mt-3 text-[0.625rem] uppercase tracking-wider text-muted">
              {busy ?? "Sample files are generated in this browser and loaded exactly as an upload would be"}
            </p>
          </div>

          <ul className="mt-3 divide-y divide-line border border-line bg-graphite">
            {files.length === 0 && (
              <li className="px-4 py-6 text-center text-[0.875rem] text-muted">No files yet. Upload documents or load the sample pack.</li>
            )}
            {files.map((f) => (
              <li key={f.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="text-ink2" aria-hidden>
                  {f.kind === "csv" ? <FileSpreadsheet size={16} /> : <FileText size={16} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.875rem] text-ink">{f.name}</span>
                  <span className="num block text-[0.625rem] uppercase tracking-wider text-muted">
                    {f.kind} · {formatBytes(f.size)} · ready{f.sample ? " · sample" : ""}
                  </span>
                </span>
                <button type="button" onClick={() => removeFile(f.id)} aria-label={`Remove ${f.name}`} className="shrink-0 border border-line p-1.5 text-ink2 transition-colors hover:border-neg hover:text-neg">
                  <X size={13} aria-hidden />
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={run} disabled={!canRun} className="btn btn-primary">
              {phase === "running" ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <ArrowRight size={15} aria-hidden />}
              {phase === "running" ? "Running agents…" : phase === "done" ? "Run again" : "Start analysis"}
            </button>
            {files.length > 0 && (
              <button type="button" onClick={reset} className="btn btn-ghost">Clear workspace</button>
            )}
          </div>
        </div>

        <div>
          <h2 className="num text-[0.6875rem] uppercase tracking-[0.14em] text-amber">Sample pack · {demo.docs.length} files</h2>
          <div className="mt-3 border border-line bg-graphite">
            <ul className="divide-y divide-line">
              {demo.docs.map((doc) => (
                <li key={doc.id} className="px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-[0.875rem] text-ink">
                        {doc.title}
                        <span className={`num border px-1.5 py-0.5 text-[0.5625rem] uppercase tracking-wider ${doc.required ? "border-amber/60 text-amber" : "border-line text-muted"}`}>
                          {doc.required ? "Required" : "Optional"}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[0.75rem] leading-snug text-muted">{doc.description}</p>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => downloadDoc(doc)}
                        className="num flex items-center gap-1 border border-line px-2 py-1 text-[0.5625rem] uppercase tracking-wider text-ink2 transition-colors hover:border-amber hover:text-ink"
                        aria-label={`Download ${doc.title}`}
                      >
                        <Download size={11} aria-hidden /> {doc.format.toUpperCase()}
                      </button>
                      <button
                        type="button"
                        onClick={() => void loadSample([doc])}
                        disabled={Boolean(busy)}
                        className="num border border-line px-2 py-1 text-[0.5625rem] uppercase tracking-wider text-ink2 transition-colors hover:border-amber hover:text-ink"
                      >
                        Use
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <p className="border-t border-line px-3 py-2 text-[0.75rem] leading-snug text-muted">
              Download a PDF, upload it again, and the workspace will parse it — the demonstration never substitutes hardcoded results for the uploaded file.
            </p>
          </div>
        </div>
      </section>

      {/* 2 - Agents */}
      {pipeline && (
        <section aria-labelledby="demo-agents">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="demo-agents" className="num text-[0.6875rem] uppercase tracking-[0.14em] text-amber">2 · Agent execution</h2>
            <p className="num text-[0.625rem] uppercase tracking-wider text-muted">
              {pipeline.stages.length} agents · {activeStage >= 0 ? `running ${activeStage + 1} of ${pipeline.stages.length}` : phase === "done" ? "complete" : "queued"}
            </p>
          </div>
          <p className="mt-2 max-w-3xl text-[0.875rem] leading-relaxed text-ink2">
            Each stage shows the input it received, the observable processing it performed and the output it passed on. Hidden model reasoning is not displayed — only extracted values, calculations and validation results.
          </p>
          <div className="mt-5 border border-line bg-graphite p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="num text-[0.625rem] uppercase tracking-[0.12em] text-ink2">Execution progress</p>
              <p className="num text-[0.75rem]" style={{ color: demo.accent }}>{progress}%</p>
            </div>
            <div className="mt-2 h-2 overflow-hidden bg-obsidian/60" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Demo execution progress">
              <div className="h-full transition-[width] duration-300 ease-out" style={{ width: `${progress}%`, background: demo.accent }} />
            </div>
            <p className="mt-2 text-[0.8125rem] text-ink2">{executionLabel}</p>
            <p className="num mt-1 text-[0.625rem] uppercase tracking-wider text-muted">Simulated in-browser execution of the configured agent pipeline; calculations use the uploaded data.</p>
          </div>

          <ol className="mt-5 space-y-3">
            {pipeline.stages.map((stage, i) => (
              <AgentCard key={stage.id} stage={stage} index={i} state={stages[stage.id]} accent={demo.accent} activePhase={i === activeStage ? activePhase : undefined} />
            ))}
          </ol>
          {pipeline.sourceNotes.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
              {pipeline.sourceNotes.map((n) => (
                <li key={n} className="num text-[0.625rem] uppercase tracking-wider text-muted">{n}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* 3 - Results */}
      <section aria-labelledby="demo-results">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="demo-results" className="num text-[0.6875rem] uppercase tracking-[0.14em] text-amber">3 · Results workspace</h2>
          {result && (
            <button type="button" onClick={downloadReport} className="btn btn-ghost">
              <Download size={15} aria-hidden /> Download PDF report
            </button>
          )}
        </div>

        {result ? (
          <div className="mt-4">
            <ResultPanel result={result} accent={demo.accent} />
            <div className="mt-4 border border-line bg-graphite p-4">
              <p className="text-[0.875rem] text-ink">Report generated from this run</p>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink2">
                The PDF contains the executive summary, input inventory, agent execution summary, key results, every table above, findings, assumptions, source references and chart data. It is produced from these results in this browser.
              </p>
              <button type="button" onClick={downloadReport} className="btn btn-primary mt-3">
                <Download size={15} aria-hidden /> Download demonstration report (PDF)
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 border border-dashed border-line bg-graphite/60 p-8 text-center">
            <p className="text-[0.875rem] text-ink2">
              {phase === "running"
                ? "Agents are working through the uploaded documents. Results appear here when the pipeline completes."
                : "Results appear here after the agent pipeline runs on the uploaded documents."}
            </p>
          </div>
        )}
      </section>

      {/* Commercial CTA */}
      <section className="border border-line bg-surface p-6 sm:p-8">
        <p className="num text-[0.625rem] uppercase tracking-[0.14em] text-amber">Commercial next step</p>
        <h2 className="mt-2 text-2xl text-ink sm:text-3xl">Ready to unlock the complete platform?</h2>
        <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-ink2">
          This demonstration runs on fictional documents inside your browser. The production platform connects to your own data rooms, market feeds and governance systems under your institution&apos;s controls.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={`/contact?products=${demo.slug}#enquiry`} className="btn btn-primary">
            Request a product demo <ArrowRight size={15} aria-hidden />
          </Link>
          <Link href="/contact" className="btn btn-ghost">Contact sales</Link>
          <Link href={`/products/${demo.slug}`} className="btn btn-ghost">Explore full capabilities</Link>
          <button type="button" onClick={downloadReport} disabled={!result} className="btn btn-ghost">
            Download sample report
          </button>
        </div>
      </section>
    </div>
  );
}
