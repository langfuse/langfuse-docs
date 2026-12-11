import { Box, HorizontalArrow, VerticalArrow } from "./diagram-primitives";
import styles from "./diagram-fit.module.css";

type Step = { title: string; detail: string };

type Stage = { name: string; steps: Step[] };

const stages: Stage[] = [
  {
    name: "Readiness",
    steps: [
      { title: "Ingestion", detail: "Records trace bounds and matched rules" },
      { title: "Redis", detail: "Holds each trace until it goes idle" },
      { title: "Dispatcher", detail: "Collects ready traces every minute" },
    ],
  },
  {
    name: "Read",
    steps: [
      { title: "Read job", detail: "Reads a batch of traces from ClickHouse" },
      {
        title: "Trace messages",
        detail: "Normalized, replayed history removed",
      },
      { title: "Blob storage", detail: "One object per trace" },
    ],
  },
  {
    name: "Evaluate",
    steps: [
      {
        title: "Evaluation job",
        detail: "One per trace and evaluator, retried on its own",
      },
      {
        title: "Evaluator",
        detail: "LLM-as-a-Judge, decision model, or code",
      },
      { title: "Score", detail: "Written to the trace" },
    ],
  },
];

const handoffs = ["Batches of ready traces", "One job per evaluator"];

function StepBox({ title, detail }: Step) {
  return (
    <Box>
      <div>
        {title}
        <span className="mt-1 block text-[11px] font-normal text-text-tertiary">
          {detail}
        </span>
      </div>
    </Box>
  );
}

function StagePanel({ name, steps }: Stage) {
  return (
    <div className="flex h-full flex-col border border-dashed border-line-divider-dash p-2">
      <div className="mb-2 font-medium text-text-tertiary">{name}</div>
      {steps.map((step, index) => (
        <div key={step.title}>
          {index > 0 && (
            <div className="flex h-5 justify-center">
              <VerticalArrow />
            </div>
          )}
          <StepBox {...step} />
        </div>
      ))}
    </div>
  );
}

export function TraceEvalArchitectureDiagram() {
  return (
    <figure
      aria-label="Trace evaluation pipeline in three stages: readiness tracking at ingestion, reading and storing trace messages, and one evaluation job per trace and evaluator"
      className={`not-prose my-8 ${styles.figure} ${styles.wide}`}
    >
      <div
        className={`${styles.desktop} grid grid-cols-[1fr_4.5rem_1fr_4.5rem_1fr] text-xs leading-snug text-text-secondary`}
      >
        {stages.map((stage, index) => (
          <div key={stage.name} className="contents">
            {index > 0 && (
              <div className="flex flex-col justify-center gap-1.5 px-1">
                <div className="text-center">{handoffs[index - 1]}</div>
                <HorizontalArrow />
              </div>
            )}
            <StagePanel {...stage} />
          </div>
        ))}
      </div>
      <div
        className={`${styles.mobile} text-xs leading-snug text-text-secondary`}
      >
        <div className={styles.stack}>
          {stages.map((stage, index) => (
            <div key={stage.name}>
              {index > 0 && (
                <div className="flex flex-col items-center gap-1 py-1.5">
                  <div className="px-1 text-center">{handoffs[index - 1]}</div>
                  <div className="h-5">
                    <VerticalArrow />
                  </div>
                </div>
              )}
              <StagePanel {...stage} />
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
