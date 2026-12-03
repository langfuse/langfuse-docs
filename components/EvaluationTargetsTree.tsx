import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  type LucideIcon,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Keep in sync with renderEvaluationTargetsTree in
// lib/markdown-component-renderers.js.
const DATA_SOURCES = [
  {
    title: "Live production data",
    description: "Score real traffic as it arrives",
  },
  {
    title: "Offline experiment data",
    description: "Test changes before you ship",
  },
];

const SCOPES = [
  {
    name: "Trace",
    description: "All LLM calls in a trace, read as trace messages",
  },
  {
    name: "Observation",
    description: "One operation, such as an LLM call, retrieval, or tool call",
  },
];

function QuestionCard({ children }: { children: React.ReactNode }) {
  return (
    <Card className="border-2 border-primary">
      <CardContent className="p-4 text-center font-semibold">
        {children}
      </CardContent>
    </Card>
  );
}

// Pairs stack on small screens, so one arrow replaces the diagonal pair.
function PairArrows({
  left: Left,
  right: Right,
  className,
}: {
  left: LucideIcon;
  right: LucideIcon;
  className: string;
}) {
  return (
    <>
      <ArrowDown className="size-5 text-primary md:hidden" aria-hidden />
      <div
        className={`hidden w-full grid-cols-2 justify-items-center text-primary md:grid ${className}`}
        aria-hidden
      >
        <Left className="size-6" />
        <Right className="size-6" />
      </div>
    </>
  );
}

export function EvaluationTargetsTree() {
  return (
    <figure
      className="not-prose flex flex-col items-center gap-6 py-8 my-6"
      aria-label="Evaluation targets: live production data and offline experiment data are both evaluated at trace or observation scope"
    >
      <QuestionCard>Which data do you want to evaluate?</QuestionCard>

      <ArrowDown className="size-6 text-primary" aria-hidden />

      <div className="grid w-full grid-cols-1 gap-3 md:grid-cols-2 md:gap-12">
        {DATA_SOURCES.map((source) => (
          <Card key={source.title} className="border-2 border-primary">
            <CardHeader className="p-4">
              <CardTitle className="text-base text-center">
                {source.title}
              </CardTitle>
              <CardDescription className="text-center text-xs">
                {source.description}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <PairArrows
        left={ArrowDownRight}
        right={ArrowDownLeft}
        className="gap-12"
      />

      <QuestionCard>Which scope to evaluate?</QuestionCard>

      <PairArrows
        left={ArrowDownLeft}
        right={ArrowDownRight}
        className="max-w-xl gap-6"
      />

      <div className="grid w-full max-w-xl grid-cols-1 gap-3 md:grid-cols-2 md:gap-6">
        {SCOPES.map((scope) => (
          <Card key={scope.name} className="border-2 border-primary">
            <CardContent className="p-3">
              <div className="font-semibold text-sm">{scope.name}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {scope.description}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </figure>
  );
}
