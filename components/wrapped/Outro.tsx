"use client";

import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { WrappedSection } from "./components/WrappedSection";

export function Outro() {
  return (
    <WrappedSection className="text-center pb-20 lg:pb-28 pt-20 lg:pt-28">
      <div className="flex flex-col items-center">
        <Heading
          as="h2"
          id="thank-you"
          size="large"
          className="text-balance max-w-3xl text-center"
        >
          Thank you for building with us in 2026
        </Heading>
        <Text className="mt-4 max-w-xl">
          To every engineer, and every coding agent, who traced an app, ran an
          eval, installed the skill, or shipped a PR in 2026: thank you. Here is
          to building even faster in 2027.
        </Text>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="primary"
            size="default"
            href="https://github.com/langfuse/langfuse"
            target="_blank"
            rel="noopener noreferrer"
            wrapperClassName="w-auto"
          >
            Star Langfuse on GitHub
          </Button>
          <Button
            variant="secondary"
            size="default"
            href="/docs/api-and-data-platform/features/agent-skill"
            wrapperClassName="w-auto"
          >
            Install the Langfuse skill
          </Button>
        </div>
        <Text size="s" className="mt-10 text-text-tertiary">
          2026 figures reflect year-to-date data (December ongoing), compared
          against full-year 2025.
        </Text>
      </div>
    </WrappedSection>
  );
}
