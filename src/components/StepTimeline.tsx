"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, UserCheck } from "lucide-react";
import type { Product } from "@/data/types";

export function StepTimeline({ steps, accent }: { steps: Product["steps"]; accent: string }) {
  const [i, setI] = useState(0);
  const current = Math.min(i, steps.length - 1);
  const s = steps[current];
  const last = current === steps.length - 1;
  const listRef = useRef<HTMLOListElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Keep the active step visible in the horizontal selector without moving the page.
  const select = (n: number) => {
    setI(n);
    const list = listRef.current;
    const btn = itemRefs.current[n];
    if (!list || !btn || list.scrollWidth <= list.clientWidth) return;
    const listRect = list.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    list.scrollTo({
      left: list.scrollLeft + (btnRect.left - listRect.left) - (list.clientWidth - btnRect.width) / 2,
      behavior: "smooth",
    });
  };

  return (
    <div className="grid gap-px border border-line bg-line lg:grid-cols-[300px_1fr]">
      <ol ref={listRef} className="scroll-thin flex overflow-x-auto bg-surface lg:block lg:overflow-visible" aria-label="Workflow steps">
        {steps.map((st, n) => (
          <li key={st.title} className="shrink-0 border-r border-line last:border-r-0 lg:border-b lg:border-r-0 lg:last:border-b-0">
            <button
              type="button"
              ref={(el) => {
                itemRefs.current[n] = el;
              }}
              onClick={() => select(n)}
              aria-current={n === current ? "step" : undefined}
              className={`flex min-h-14 w-full items-center gap-3 whitespace-nowrap px-5 py-3.5 text-left transition-colors lg:whitespace-normal ${
                n === current ? "bg-graphite" : "hover:bg-graphite/60"
              }`}
            >
              <span
                className="num flex h-7 w-7 shrink-0 items-center justify-center border text-[0.75rem] transition-colors"
                style={{ borderColor: n <= current ? accent : "#30343B", color: n <= current ? accent : "#858990" }}
              >
                {n + 1}
              </span>
              <span className={n === current ? "text-ink" : "text-ink2"}>{st.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="bg-graphite p-6 sm:p-8" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="num text-[0.75rem] uppercase tracking-wider" style={{ color: accent }}>
            Step {current + 1} of {steps.length}
          </p>
          {s.poweredBy && s.poweredBy.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {s.poweredBy.map((agent) => (
                <li
                  key={agent}
                  className="num border px-2 py-1 text-[0.6875rem] uppercase tracking-[0.08em]"
                  style={{ borderColor: `${accent}59`, color: accent }}
                >
                  {agent}
                </li>
              ))}
            </ul>
          )}
        </div>

        <h3 className="mt-2 text-2xl font-medium text-ink">{s.title}</h3>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink2">{s.body}</p>

        {s.points && s.points.length > 0 && (
          <ul className="mt-6 grid gap-x-6 gap-y-2.5 border-t border-line pt-5 sm:grid-cols-2">
            {s.points.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-[0.9375rem] leading-relaxed text-ink2">
                <Check size={15} aria-hidden className="mt-1 shrink-0" style={{ color: accent }} />
                {point}
              </li>
            ))}
          </ul>
        )}

        {(s.input || s.output) && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {s.input && (
              <div className="border border-line bg-surface p-4">
                <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Enters</p>
                <p className="mt-1.5 text-[0.9rem] text-ink2">{s.input}</p>
              </div>
            )}
            {s.output && (
              <div className="border border-line bg-surface p-4">
                <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Leaves</p>
                <p className="mt-1.5 text-[0.9rem] text-ink2">{s.output}</p>
              </div>
            )}
          </div>
        )}

        {s.human && (
          <p className="mt-4 flex items-start gap-2.5 border-l-2 border-amber pl-3 text-[0.875rem] text-ink2">
            <UserCheck size={16} className="mt-0.5 shrink-0 text-amber" aria-hidden />
            <span><span className="text-ink">Human oversight: </span>{s.human}</span>
          </p>
        )}

        <div className="mt-7 flex items-center justify-between gap-4 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => select(Math.max(0, current - 1))}
            disabled={current === 0}
            className="inline-flex items-center gap-2 text-[0.875rem] text-ink2 transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-40"
          >
            <ArrowLeft size={15} aria-hidden /> Previous
          </button>
          <button
            type="button"
            onClick={() => select(Math.min(steps.length - 1, current + 1))}
            disabled={last}
            className="inline-flex items-center gap-2 text-[0.875rem] text-ink2 transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-40"
          >
            Next <ArrowRight size={15} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
