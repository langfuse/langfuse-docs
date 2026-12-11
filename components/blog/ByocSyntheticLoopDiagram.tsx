import { HorizontalArrow, VerticalArrow } from "./diagram-primitives";
import styles from "./diagram-fit.module.css";

export function ByocSyntheticLoopDiagram() {
  return (
    <figure
      aria-label="Recreating a BYOC production failure with synthetic data: raw customer traces stay in the customer VPC while only the failure pattern crosses into your Langfuse project, where 5 to 10 synthetic dataset cases test the fix side by side with the same evaluators before an automated rollout."
      className={`not-prose my-8 ${styles.figure} ${styles.wide}`}
    >
      {/* Desktop / tablet layout */}
      <div className={`${styles.desktop} text-xs text-text-secondary`}>
        <div className="grid grid-cols-[1fr_auto_2fr] items-stretch gap-3">
          {/* Customer VPC source */}
          <div className="flex flex-col justify-between border border-dashed border-line-divider-dash bg-surface-1/50 p-3.5">
            <div>
              <div className="font-semibold text-text-primary">
                Customer VPC
              </div>
              <div className="mt-2 border border-line-structure bg-surface-bg p-2.5">
                <div className="font-mono text-[11px] font-medium text-text-primary">
                  verify_before_refund = false
                </div>
                <div className="mt-1 text-[11px] leading-snug text-text-secondary">
                  Spikes when a user quotes an old return policy and asks to
                  rush it
                </div>
              </div>
            </div>
            <div className="mt-2.5 border border-dashed border-line-structure bg-surface-bg/70 px-2.5 py-1.5 text-[11px] text-text-tertiary">
              Raw medical or financial trace never copied to datasets
            </div>
          </div>

          {/* Boundary connector */}
          <div className="flex w-24 flex-col justify-center gap-1.5 px-1">
            <div className="text-center text-[11px] font-medium text-text-primary">
              Failure pattern only
            </div>
            <HorizontalArrow />
            <div className="text-center text-[10.5px] text-text-tertiary">
              Reviewer note or masked trace
            </div>
          </div>

          {/* Your cloud 3-step pipeline */}
          <div className="flex flex-col justify-between border border-dashed border-line-divider-dash bg-surface-1/25 p-3.5">
            <div className="font-semibold text-text-primary">
              Your Langfuse project + BYOC release channel
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              <div className="border border-line-structure bg-surface-bg p-2.5">
                <div className="font-medium text-text-primary">
                  1. Synthetic dataset
                </div>
                <div className="mt-1 text-[11px] leading-snug">
                  5–10 fake cases matching the prompt pattern and tools
                </div>
              </div>
              <div className="border border-line-structure bg-surface-bg p-2.5">
                <div className="font-medium text-text-primary">
                  2. CI experiment
                </div>
                <div className="mt-1 text-[11px] leading-snug">
                  Compare old vs.{" "}
                  <span className="font-mono text-text-primary">v1.9.0</span>{" "}
                  with the same evaluators
                </div>
              </div>
              <div className="border border-line-structure bg-surface-bg p-2.5">
                <div className="w-fit bg-surface-cta-primary px-1.5 py-0.5 font-medium text-text-primary">
                  3. Headless sync
                </div>
                <div className="mt-1 text-[11px] leading-snug">
                  Headless init, API/CLI sync &amp;{" "}
                  <span className="font-mono text-text-primary">v1.9.0</span>{" "}
                  rollout
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile stacked layout */}
      <div className={`${styles.mobile} text-xs text-text-secondary`}>
        <div className={styles.stack}>
          <div className="border border-dashed border-line-divider-dash bg-surface-1/50 p-3">
            <div className="font-semibold text-text-primary">Customer VPC</div>
            <div className="mt-1.5 border border-line-structure bg-surface-bg p-2.5">
              <div className="font-mono text-[11px] font-medium text-text-primary">
                verify_before_refund = false
              </div>
              <div className="mt-1 text-[11px]">
                Raw customer trace stays in VPC; only the failure pattern
                (reviewer summary or masked trace) informs your test cases.
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 py-1.5">
            <span className="text-[11px] font-medium text-text-primary">
              Failure pattern only
            </span>
            <div className="h-5">
              <VerticalArrow />
            </div>
          </div>

          <div className="space-y-2 border border-dashed border-line-divider-dash bg-surface-1/25 p-3">
            <div className="font-semibold text-text-primary">
              Your Langfuse project + BYOC release channel
            </div>
            <div className="border border-line-structure bg-surface-bg p-2.5">
              <div className="font-medium text-text-primary">
                1. Synthetic dataset (5–10 fake cases)
              </div>
              <div className="mt-0.5 text-[11px]">
                Match the prompt pattern and tool setup with made-up users and
                products.
              </div>
            </div>
            <div className="border border-line-structure bg-surface-bg p-2.5">
              <div className="font-medium text-text-primary">
                2. CI experiment
              </div>
              <div className="mt-0.5 text-[11px]">
                Run updated agent against a copy of the same VPC evaluators and
                compare side by side.
              </div>
            </div>
            <div className="border border-line-structure bg-surface-bg p-2.5">
              <span className="bg-surface-cta-primary px-1.5 py-0.5 font-medium text-text-primary">
                3. Headless sync
              </span>
              <div className="mt-1 text-[11px]">
                Provision with{" "}
                <code className="font-mono">LANGFUSE_INIT_*</code>, sync prompts
                and evaluators via API/CLI, and roll out{" "}
                <code className="font-mono">LANGFUSE_RELEASE=v1.9.0</code>.
              </div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
