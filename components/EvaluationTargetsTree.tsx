import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Keep in sync with renderEvaluationTargetsTree in
// lib/markdown-component-renderers.js.
const BRANCHES = [
  {
    title: "Live production data",
    description: "Score real traffic as it arrives",
    targets: [
      {
        name: "Observations",
        description:
          "One operation, such as an LLM call, retrieval, or tool call",
      },
      {
        name: "Traces",
        description: "A whole conversation or agent run, read as messages",
      },
    ],
  },
  {
    title: "Offline experiment data",
    description: "Test changes before you ship",
    targets: [
      {
        name: "Experiments",
        description: "Your application run on a dataset",
      },
    ],
  },
];

export function EvaluationTargetsTree() {
  return (
    <figure
      className="not-prose flex flex-col items-center gap-6 py-8 my-6"
      aria-label="Evaluation targets: live production data is evaluated as observations or traces, offline experiment data as experiments"
    >
      <Card className="border-2 border-primary">
        <CardContent className="p-4 text-center font-semibold">
          Which data do you want to evaluate?
        </CardContent>
      </Card>

      <div className="text-2xl text-primary" aria-hidden>
        ↓
      </div>

      <div className="flex flex-col md:flex-row gap-12 w-full justify-center">
        {BRANCHES.map((branch) => (
          <div
            key={branch.title}
            className="flex flex-col items-center gap-4 flex-1 min-w-0"
          >
            <Card className="border-2 border-primary w-full">
              <CardHeader className="p-4">
                <CardTitle className="text-base text-center">
                  {branch.title}
                </CardTitle>
                <CardDescription className="text-center text-xs">
                  {branch.description}
                </CardDescription>
              </CardHeader>
            </Card>

            <div className="text-xl text-primary" aria-hidden>
              ↓
            </div>

            <div className="flex flex-col gap-3 w-full">
              {branch.targets.map((target) => (
                <Card key={target.name} className="border-2 border-primary">
                  <CardContent className="p-3">
                    <div className="font-semibold text-sm">{target.name}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {target.description}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}
