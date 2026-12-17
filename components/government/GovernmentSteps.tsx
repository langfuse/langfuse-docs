import Link from "next/link";
import type { ReactNode } from "react";
import { CornerBox } from "@/components/ui/corner-box";
import { cn } from "@/lib/utils";
import {
  configureVars,
  deployRows,
  mirrorRows,
  steps,
  type StepRow,
} from "./content";

// Three steps to the Government edition, in the /gateway steps layout.
// Keep the copy in sync with md-override/government.md.

function Visual({ file, children }: { file: string; children: ReactNode }) {
  return (
    <div className="mt-2 overflow-hidden rounded-[2px] border border-line-structure bg-card text-[12.5px] @2xl:mt-0 @3xl:mt-2 @3xl:flex @3xl:flex-1 @3xl:flex-col">
      <div className="border-b border-line-structure bg-surface-1 px-3 py-2 font-mono text-[11px] text-text-tertiary">
        {file}
      </div>
      <div className="py-1.5 @3xl:flex @3xl:flex-1 @3xl:flex-col @3xl:justify-center">
        {children}
      </div>
    </div>
  );
}

function Rows({ rows }: { rows: StepRow[] }) {
  return (
    <ul className="flex flex-col">
      {rows.map((row) => (
        <li
          key={row.label}
          className="flex items-center justify-between gap-3 px-3 py-1"
        >
          <span className="flex min-w-0 items-center gap-2 text-text-primary">
            <span
              aria-hidden
              className="size-1.5 shrink-0 rounded-full bg-muted-green"
            />
            <span className="truncate">{row.label}</span>
          </span>
          <span className="whitespace-nowrap font-mono text-[11.5px] text-text-tertiary">
            {row.value}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Environment variables as added lines, the name above its value. */
function EnvVars({ vars }: { vars: StepRow[] }) {
  return (
    <ul className="flex flex-col gap-1.5 font-mono text-[12px] leading-[1.6]">
      {vars.map((v) => (
        <li
          key={v.label}
          className="flex gap-2.5 bg-muted-green/15 px-3 py-1 text-text-primary"
        >
          <span aria-hidden className="w-2 shrink-0 text-muted-green">
            +
          </span>
          <span className="min-w-0">
            <span className="block truncate">{v.label}=</span>
            <span className="block text-text-secondary">{v.value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const stepLink =
  "whitespace-nowrap text-[13px] text-text-secondary underline decoration-line-structure underline-offset-4 hover:text-text-primary";

function Step({
  number,
  step,
  children,
}: {
  number: string;
  step: {
    title: string;
    body: string;
    href: string;
    cta?: { text: string; href: string };
  };
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 items-start gap-x-8 gap-y-2.5 bg-surface-bg px-5 pb-7 pt-6 @2xl:grid-cols-2 @3xl:row-span-2 @3xl:grid-cols-1 @3xl:grid-rows-subgrid">
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className="font-mono text-[11px] text-text-tertiary">{number}</div>
        <h3 className="font-analog text-[22px] leading-[1.2] text-text-primary">
          {step.title}
        </h3>
        <p className="text-[14px] leading-[1.5] text-text-secondary">
          {step.body}
        </p>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
          {step.cta && (
            <Link href={step.cta.href} className={stepLink}>
              {step.cta.text}
            </Link>
          )}
          <Link href={step.href} className={stepLink}>
            Read the docs →
          </Link>
        </div>
      </div>
      <div
        aria-hidden
        className="min-w-0 @3xl:flex @3xl:flex-col @3xl:self-stretch"
      >
        {children}
      </div>
    </div>
  );
}

export function GovernmentSteps() {
  return (
    <CornerBox className="grid gap-px bg-line-structure @3xl:grid-cols-3">
      <Step number="01" step={steps.mirror}>
        <Visual file="registry.internal">
          <Rows rows={mirrorRows} />
        </Visual>
      </Step>
      <Step number="02" step={steps.deploy}>
        <Visual file="your network">
          <Rows rows={deployRows} />
        </Visual>
      </Step>
      <Step number="03" step={steps.configure}>
        <Visual file="web and worker">
          <EnvVars vars={configureVars} />
        </Visual>
      </Step>
    </CornerBox>
  );
}
