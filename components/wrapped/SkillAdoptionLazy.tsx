"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Check, Copy } from "lucide-react";
import { WrappedSection } from "./components/WrappedSection";
import { SectionHeading } from "./components/SectionHeading";
import { Button } from "@/components/ui/button";

const SkillAdoptionBody = dynamic(
  () => import("./SkillAdoption").then((m) => ({ default: m.SkillAdoption })),
  { ssr: false },
);

export function SkillAdoption() {
  const [copied, setCopied] = useState(false);
  const installCommand = "npx skills add langfuse/skills";

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(installCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <WrappedSection>
      <SectionHeading
        id="agents-and-humans"
        title="For agents and their humans"
        subtitle="Teams stopped wiring up observability and evals by hand. Coding agents became first-class Langfuse users in 2026 (0 in 2025), installing skills, fetching markdown docs, calling Docs MCP, and onboarding projects alongside their humans."
      >
        <div className="flex items-center gap-2">
          <code className="rounded-[2px] border border-line-structure bg-surface-1 px-2.5 py-1 text-[12px] text-text-primary">
            {installCommand}
          </code>
          <Button
            variant="secondary"
            size="small"
            wrapperClassName="w-auto"
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy
              </>
            )}
          </Button>
        </div>
      </SectionHeading>
      <SkillAdoptionBody />
    </WrappedSection>
  );
}
