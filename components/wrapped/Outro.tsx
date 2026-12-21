"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WrappedSection } from "./components/WrappedSection";
import { SectionHeading } from "./components/SectionHeading";
import { CustomerLogosWall } from "./Customers";

export function Outro({
  inStory = false,
  onReplay,
}: {
  inStory?: boolean;
  onReplay?: () => void;
}) {
  const inner = (
    <div className="flex flex-col items-start text-left">
      <SectionHeading
        id="thank-you"
        title="Thank you, on to more in 2027"
        subtitle="To every engineer, and every coding agent, who traced an app, ran an eval, or shipped a PR: thank you."
        className="mb-4"
      />
      <div className="flex flex-wrap items-center justify-start gap-2.5">
        <Button
          variant="primary"
          size="small"
          href="https://github.com/langfuse/langfuse"
          target="_blank"
          rel="noopener noreferrer"
          wrapperClassName="w-auto"
        >
          Star Langfuse on GitHub
        </Button>
        <Button
          variant="secondary"
          size="small"
          href="/docs/api-and-data-platform/features/agent-skill"
          wrapperClassName="w-auto"
        >
          Install the Langfuse skill
        </Button>
        {onReplay && (
          <Button
            variant="secondary"
            size="small"
            onClick={onReplay}
            wrapperClassName="w-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Replay trace
          </Button>
        )}
      </div>

      <div className="mt-8 w-full">
        <div className="mb-2.5 text-left text-[12px] text-text-tertiary">
          Trusted by teams shipping AI agents to production
        </div>
        <CustomerLogosWall />
      </div>
    </div>
  );

  if (inStory) return <div>{inner}</div>;

  return (
    <WrappedSection className="pb-8 lg:pb-10 pt-10 lg:pt-12">
      {inner}
    </WrappedSection>
  );
}
