import type { Agent } from "@/data/types";
import { Reveal } from "./Reveal";
import { AgentIcon } from "./AgentIcon";
import { SectionHead, Wrap } from "./ui";

export function AgentsBehindPlatform({
  agents,
  accent,
  productName,
}: {
  agents: Agent[];
  accent: string;
  productName: string;
}) {
  return (
    <section id="agents" className="border-y border-line bg-surface py-20 sm:py-28">
      <Wrap>
        <Reveal>
          <SectionHead eyebrow="Agents behind the platform" title={`The systems that carry the ${productName} workflow.`}>
            Each agent or engine below owns a defined part of the workflow. They are presented as the product&rsquo;s
            conceptual capabilities — none is described as a live, independently deployed service.
          </SectionHead>
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((a, i) => (
            <article key={a.name} className="group relative flex flex-col border border-line bg-graphite p-6 transition-colors duration-200 hover:bg-panel/60">
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
                style={{ background: accent }}
              />
              <div className="flex items-start justify-between gap-4">
                <span
                  className="flex h-10 w-10 items-center justify-center border border-line bg-obsidian/60 transition-transform duration-200 group-hover:-translate-y-0.5"
                  style={{ color: accent }}
                >
                  <AgentIcon icon={a.icon} size={19} />
                </span>
                <span className="num text-[0.6875rem] text-muted">{String(i + 1).padStart(2, "0")}</span>
              </div>

              <h3 className="mt-5 text-[1.0625rem] font-medium leading-snug text-ink">{a.name}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink2">{a.responsibility}</p>

              <dl className="mt-5 space-y-3 border-t border-line pt-4">
                <div>
                  <dt className="num text-[0.625rem] uppercase tracking-[0.12em] text-muted">Analyses</dt>
                  <dd className="mt-1 text-[0.875rem] leading-relaxed text-ink2">{a.analyses}</dd>
                </div>
                <div>
                  <dt className="num text-[0.625rem] uppercase tracking-[0.12em] text-muted">In the workflow</dt>
                  <dd className="mt-1 text-[0.875rem] leading-relaxed text-ink2">{a.role}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>

        <p className="mt-6 max-w-3xl text-[0.8125rem] leading-relaxed text-muted">
          Agent names describe functional responsibilities within {productName}. Outputs remain subject to professional
          review, and no agent is presented as making financial, legal or compliance decisions on its own.
        </p>
      </Wrap>
    </section>
  );
}
