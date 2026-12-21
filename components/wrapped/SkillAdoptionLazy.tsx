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

export function SkillAdoption({ inStory = false }: { inStory?: boolean }) {
  const [copied, setCopied] = useState(false);
  const installCommand = "npx skills add langfuse/skills";

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(installCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const inner = (
    <>
      <SectionHeading
        id="agents-and-humans"
        title="Langfuse for agents and their humans"
        subtitle="Agents installed skills, fetched docs, and called the MCP server alongside their humans."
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
    </>
  );

  if (inStory) return <div>{inner}</div>;

  return <WrappedSection>{inner}</WrappedSection>;
}
