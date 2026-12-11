import Image from "next/image";

const projects = [
  {
    name: "support-nonprod",
    access: "Support developers",
    environments: ["dev", "staging"],
  },
  {
    name: "support-prod",
    access: "Support on-call",
    environments: ["production"],
  },
  {
    name: "search-nonprod",
    access: "Search developers",
    environments: ["dev", "staging"],
  },
  {
    name: "search-prod",
    access: "Search on-call",
    environments: ["production"],
  },
];

export function PlatformProjectBoundariesDiagram() {
  return (
    <figure className="not-prose my-6">
      <div className="border border-dashed border-line-divider-dash bg-surface-1/40 p-4 sm:p-6">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <div className="flex items-center gap-2">
            <Image
              src="/langfuse-icon.svg"
              alt="Langfuse"
              width={20}
              height={20}
              className="size-4 shrink-0"
            />
            <span className="text-sm font-medium text-text-primary">
              Langfuse organization
            </span>
          </div>
          <span className="text-xs text-text-tertiary">
            Shared SSO, SCIM, LLM connections, model prices, and usage billing
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {projects.map((project) => (
            <div
              key={project.name}
              className="flex flex-col gap-2 border border-line-structure bg-surface-bg p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-medium text-text-primary">
                  {project.name}
                </span>
                <span className="text-xs text-text-tertiary">Project</span>
              </div>
              <div className="text-xs text-text-secondary">
                Access: {project.access}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-xs text-text-tertiary">
                  Environments:
                </span>
                {project.environments.map((env) => (
                  <span
                    key={env}
                    className="border border-line-structure bg-surface-1 px-1.5 py-0.5 font-mono text-[11px] text-text-secondary"
                  >
                    {env}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <figcaption className="mt-2.5 text-xs text-text-tertiary">
        One organization holds flat projects. Projects isolate user access and
        retention; environment tags filter traces inside each project.
      </figcaption>
    </figure>
  );
}
