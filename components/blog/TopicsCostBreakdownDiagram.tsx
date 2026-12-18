import { cn } from "@/lib/utils";
import styles from "./diagram-fit.module.css";

// Keep labels and numbers in sync with renderTopicsCostBreakdownDiagram in
// lib/markdown-component-renderers.js.
const AXIS_MAX = 6;
const at = (dollars: number) => `${(dollars / AXIS_MAX) * 100}%`;

const ariaLabel =
  "Two panels. Post-launch cost per 1,000 traces on gpt-6-luna, used on 89% of 2.6 million traces: large projects range from $0.25 to $5.60, the median trace costs $0.40 to $0.55 ($0.42 across the top five projects), and the volume-weighted average is $1.05, because long multi-step traces pull the mean above twice the median. Why one bundled, cached call stays cheap: each request is a fixed instruction prefix of about 2,800 tokens, read from cache on roughly nine in ten calls after explicit Bedrock cache breakpoints, plus a median transcript of about 700 tokens. Four separate facet calls cost about 155% to 165% of one bundled call; bundling cut input tokens by 73% and calls from 146 to 37 on a test set.";

export function TopicsCostBreakdownDiagram() {
  return (
    <figure
      className={`not-prose my-8 leading-snug ${styles.figure}`}
      aria-label={ariaLabel}
    >
      <div
        className="grid gap-3 border border-line-structure bg-surface-1 p-4 text-left @min-[640px]:grid-cols-2"
        aria-hidden="true"
      >
        <Panel
          title="Post-launch cost per 1,000 traces"
          subtitle="gpt-6-luna, used on 89% of 2.6M traces"
        >
          {/* Above the axis */}
          <div className="relative h-8 text-[10px]">
            <span
              className="absolute bottom-1 border-l border-line-cta pl-1 leading-tight text-text-primary"
              style={{ left: at(1.05) }}
            >
              <span className="font-medium">$1.05</span>
              <span className="block text-text-tertiary">
                Volume-weighted average
              </span>
            </span>
          </div>

          {/* Plot */}
          <div className="relative h-6">
            <div
              className="absolute top-1/2 h-2 -translate-y-1/2 border border-line-structure bg-surface-2"
              style={{ left: at(0.25), right: `calc(100% - ${at(5.6)})` }}
            />
            <div
              className="absolute top-1/2 h-4 -translate-y-1/2 border border-line-cta bg-surface-cta-primary"
              style={{ left: at(0.4), width: `calc(${at(0.15)} + 2px)` }}
            />
            <div
              className="absolute inset-y-0 border-l-2 border-line-cta"
              style={{ left: at(1.05) }}
            />
          </div>

          {/* Below the axis */}
          <div className="relative h-10 text-[10px]">
            <span
              className="absolute top-1 border-l border-line-cta pl-1 leading-tight text-text-primary"
              style={{ left: at(0.4) }}
            >
              <span className="font-medium">$0.40 to $0.55</span>{" "}
              <span className="text-text-tertiary">median trace</span>
              <span className="block text-text-tertiary">
                Top 5 projects: $0.42
              </span>
            </span>
            <span
              className="absolute top-1 -translate-x-full whitespace-nowrap border-r border-line-structure pr-1 text-right leading-tight text-text-tertiary"
              style={{ left: at(5.6) }}
            >
              <span className="font-medium text-text-primary">
                $0.25 to $5.60
              </span>
              <span className="block">Large-project range</span>
            </span>
          </div>

          {/* Ticks */}
          <div className="relative mt-1 h-4 border-t border-line-structure font-mono text-[10px] text-text-tertiary">
            {Array.from({ length: AXIS_MAX + 1 }, (_, d) => (
              <span
                key={d}
                className={cn(
                  "absolute top-0.5",
                  d === 0
                    ? ""
                    : d === AXIS_MAX
                      ? "-translate-x-full"
                      : "-translate-x-1/2",
                )}
                style={{ left: at(d) }}
              >
                ${d}
              </span>
            ))}
          </div>

          <p className="mt-3 text-[11px] leading-snug text-text-secondary">
            Long multi-step traces pull the mean above 2x the median.
          </p>
        </Panel>

        <Panel
          title="Why one bundled, cached call stays cheap"
          subtitle="Tokens and calls per trace"
        >
          <div className="mb-1 text-[10px] font-medium text-text-secondary">
            Prompt per trace
          </div>
          <div className="flex h-7 text-[10px]">
            <div
              className="flex items-center overflow-hidden whitespace-nowrap border border-line-cta bg-surface-cta-primary px-1.5 text-text-primary"
              style={{ width: "80%" }}
            >
              ~2,800 instruction prefix, cached
            </div>
            <div className="-ml-px flex flex-1 items-center overflow-hidden whitespace-nowrap border border-line-structure bg-surface-2 px-1.5 text-text-secondary">
              ~700
            </div>
          </div>
          <p className="mt-1 text-[10px] leading-snug text-text-tertiary">
            Median transcript ~700 tokens. With explicit cache breakpoints on
            Bedrock, roughly 9 in 10 calls read the prefix from cache.
          </p>

          <div className="mb-1 mt-4 text-[10px] font-medium text-text-secondary">
            Four facets, relative to one call
          </div>
          <div className="space-y-1.5 text-[10px]">
            <div className="text-text-tertiary">4 separate calls</div>
            <div className="flex items-center gap-1.5">
              <div
                className="flex h-4"
                style={{ width: "calc(100% - 6.5rem)" }}
              >
                <div
                  className="border border-line-structure bg-surface-2"
                  style={{ width: `${(155 / 165) * 100}%` }}
                />
                <div className="-ml-px flex-1 border border-dashed border-line-structure" />
              </div>
              <span className="whitespace-nowrap font-mono text-text-secondary">
                155% to 165%
              </span>
            </div>
            <div className="text-text-tertiary">1 bundled call</div>
            <div className="flex items-center gap-1.5">
              <div
                className="h-4 border border-line-cta bg-surface-cta-primary"
                style={{ width: `calc((100% - 6.5rem) * ${100 / 165})` }}
              />
              <span className="whitespace-nowrap font-mono text-text-secondary">
                100%
              </span>
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-snug text-text-secondary">
            Bundling cut input tokens by 73% and calls from 146 to 37 on a test
            set.
          </p>
        </Panel>
      </div>
    </figure>
  );
}

function Panel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 border border-line-structure bg-surface-bg p-3">
      <div className="text-[11px] font-medium text-text-primary">{title}</div>
      <div className="mb-3 text-[10px] text-text-tertiary">{subtitle}</div>
      {children}
    </div>
  );
}
