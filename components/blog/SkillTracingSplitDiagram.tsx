import { cn } from "@/lib/utils";
import { Box, VerticalArrow } from "./diagram-primitives";
import styles from "./diagram-fit.module.css";

function Subtext({ children }: { children: React.ReactNode }) {
  return (
    <span className="mt-1 block text-[11px] font-normal text-text-tertiary">
      {children}
    </span>
  );
}

function StepLabel({
  step,
  className,
  children,
}: {
  step: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("leading-snug", className)}>
      <span className="mr-1 text-[10px] text-text-tertiary">{step}</span>
      {children}
    </div>
  );
}

function StepStackArrow({
  step,
  dashed,
  children,
}: {
  step: number;
  dashed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-1 py-1.5">
      <StepLabel step={step} className="px-1 text-center">
        {children}
      </StepLabel>
      <div className="h-5">
        <VerticalArrow dashed={dashed} />
      </div>
    </div>
  );
}

export function SkillTracingSplitDiagram() {
  return (
    <figure className={`not-prose my-8 ${styles.figure}`}>
      <div
        className={`${styles.desktop} flex flex-col text-xs text-text-secondary`}
      >
        <div className="grid grid-cols-2 gap-4">
          <Box>
            <div>
              Active: available skill catalog
              <Subtext>
                Reported once via{" "}
                <code className="bg-surface-cta-primary px-1 font-sans text-text-primary">
                  skills_available
                </code>{" "}
                on model and tool spans
              </Subtext>
            </div>
          </Box>
          <Box>
            <div>
              Passive: existing tool spans
              <Subtext>
                <code className="font-sans">Skill</code>,{" "}
                <code className="font-sans">loadSkill</code>,{" "}
                <code className="font-sans">skill_read</code>,{" "}
                <code className="font-sans">Read</code>, Codex{" "}
                <code className="font-sans">cat</code>
              </Subtext>
            </div>
          </Box>
        </div>

        <div className="grid grid-cols-2 gap-4 py-1.5">
          <div className="flex flex-col items-center">
            <StepLabel step={1} className="mb-1 text-center">
              Carries skill names and versions
            </StepLabel>
            <div className="h-5">
              <VerticalArrow />
            </div>
          </div>
          <div className="flex flex-col items-center">
            <StepLabel step={2} className="mb-1 text-center">
              Carries tool name, arguments, output, and error status
            </StepLabel>
            <div className="h-5">
              <VerticalArrow />
            </div>
          </div>
        </div>

        <Box>
          <div>
            Langfuse ingestion pipeline
            <Subtext>
              Checks for non-error, non-null output, allow-lists generic file
              paths against the catalog, and resolves loaded names to skill
              versions
            </Subtext>
          </div>
        </Box>

        <div className="grid grid-cols-2 gap-4 py-1.5">
          <div className="flex flex-col items-center">
            <StepLabel step={3} className="mb-1 text-center">
              Stored on model calls
            </StepLabel>
            <div className="h-5">
              <VerticalArrow />
            </div>
          </div>
          <div className="flex flex-col items-center">
            <StepLabel step={4} className="mb-1 text-center">
              Stored on tool calls (catalog discarded after linking)
            </StepLabel>
            <div className="h-5">
              <VerticalArrow />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Box>
            <div>
              GENERATION observations
              <Subtext>
                Available skills; trace UI splits them into Requested and Not
                requested from tool calls
              </Subtext>
            </div>
          </Box>
          <Box>
            <div>
              TOOL observations
              <Subtext>
                Loaded skill version and file path; feeds filters and
                per-version Usage analytics
              </Subtext>
            </div>
          </Box>
        </div>
      </div>

      <div className={`${styles.mobile} text-xs text-text-secondary`}>
        <div className={styles.stack}>
          <Box>
            <div>
              Active: available skill catalog
              <Subtext>
                Reported once via{" "}
                <code className="bg-surface-cta-primary px-1 font-sans text-text-primary">
                  skills_available
                </code>{" "}
                on model and tool spans
              </Subtext>
            </div>
          </Box>
          <StepStackArrow step={1}>
            Carries skill names and versions
          </StepStackArrow>
          <Box>
            <div>
              Passive: existing tool spans
              <Subtext>Skill, loadSkill, skill_read, Read, Codex cat</Subtext>
            </div>
          </Box>
          <StepStackArrow step={2}>
            Carries tool name, arguments, output, and error status
          </StepStackArrow>
          <Box>
            <div>
              Langfuse ingestion pipeline
              <Subtext>
                Success check, path allow-listing from catalog, and version
                resolution
              </Subtext>
            </div>
          </Box>
          <StepStackArrow step={3}>Stored on model calls</StepStackArrow>
          <Box>
            <div>
              GENERATION observations
              <Subtext>
                Available skills; trace UI splits them into Requested and Not
                requested
              </Subtext>
            </div>
          </Box>
          <StepStackArrow step={4}>
            Stored on tool calls (catalog discarded after linking)
          </StepStackArrow>
          <Box>
            <div>
              TOOL observations
              <Subtext>
                Loaded skill version and file path; feeds Usage analytics
              </Subtext>
            </div>
          </Box>
        </div>
      </div>
    </figure>
  );
}
