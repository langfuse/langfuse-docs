"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { WrappedSection } from "./components/WrappedSection";
import { CustomerLogosWall } from "./Customers";

export function Outro({
  inStory = false,
  onReplay,
}: {
  inStory?: boolean;
  onReplay?: () => void;
}) {
  const inner = (
    <div className="flex flex-col items-center text-center">
      <Heading
        as="h2"
        id="thank-you"
        size="large"
        className="text-balance max-w-3xl text-center scroll-mt-24"
      >
        Thank you for building with us in 2026
      </Heading>
      <Text className="mt-3 max-w-xl">
        To every engineer, and every coding agent, who traced an app, ran an
        eval, or shipped a PR: thank you.
      </Text>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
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
        <div className="mb-2.5 flex items-center justify-between text-[12px] text-text-tertiary">
          <span>Trusted by teams shipping AI agents to production</span>
          <span className="hidden sm:inline font-mono text-[11px]">
            Hover any logo to read their quote
          </span>
        </div>
        <CustomerLogosWall />
      </div>
    </div>
  );

  if (inStory) return <div className="py-2">{inner}</div>;

  return (
    <WrappedSection className="pb-8 lg:pb-10 pt-10 lg:pt-12">
      {inner}
    </WrappedSection>
  );
}
