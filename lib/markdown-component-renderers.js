const { CATEGORIES, TERMS } = require("./glossary-data.js");
const fs = require("node:fs");
const path = require("node:path");
const assistantMilestones = require("../components/blog/assistant-milestones.json");
const designPrStats = require("../components/blog/design-pr-stats.json");
const designSystemProgress = require("../components/blog/design-system-progress.json");
const skillUniqueCloners = require("../components/blog/skill-unique-cloners.json");
const {
  assistantArchitectureSteps,
} = require("./assistant-architecture-steps.js");
const { parse: parseYaml } = require("yaml");
const {
  V4_CUTOVER_DATE_LONG,
  V4_CUTOVER_DATE_ISO,
  V4_CUTOVER_DATE_SHORT,
} = require("./v4-migration-dates.ts");
const { MCP_SKILL_INSTALL_SNIPPET } = require("./mcp-skill-install-snippet.ts");
const { langfusePartnerProfiles } = require("./partner-profiles.ts");
const { enterpriseLogoCompanies } = require("./enterprise-logo-companies.ts");
const { GITHUB_STARS } = require("../src/github-stars.ts");
const { compareLanding } = require("./compare-landing-data.ts");
const {
  chatAgentQuoteRoutes,
  useCaseQuoteExcerpts,
} = require("./use-case-quotes.ts");
const {
  SELF_SERVE_LINKS,
  TALK_TO_US_BENEFITS,
  WALKTHROUGH_VIDEO,
} = require("../components/watchOrBookDemo/constants.ts");
const {
  DOCKER_PULLS,
  FORTUNE_50_COMPANIES,
  FORTUNE_500_COMPANIES,
  formatCompanyCount,
  formatDockerPulls,
  formatIntegrations,
  formatObservationsPerMonth,
  formatSdkInstallsPerMonth,
} = require("./usage-stats.ts");
const {
  financialServicesDeploymentModes,
  financialServicesEvalColumns,
  financialServicesFeaturedStory,
  financialServicesReasons,
  financialServicesStoryCards,
  financialServicesTrustPoints,
  financialServicesUseCases,
} = require("../components/financial-services/content.ts");
const {
  healthcareDeploymentModes,
  healthcareEvalColumns,
  healthcareFaqs,
  healthcareFeaturedStory,
  healthcareReasons,
  healthcareTrustPoints,
  healthcareUseCases,
} = require("../components/healthcare/content.ts");

const ADOPTERS_TABLE_PATH = path.join(
  process.cwd(),
  "components-mdx",
  "adopters-table.mdx",
);
const CUSTOMERS_DIR = path.join(process.cwd(), "content", "customers");
const CUSTOMERS_META_PATH = path.join(CUSTOMERS_DIR, "meta.json");

const CODING_AGENTS_SPEND_SUMMARY =
  "Engineering spend by task (last 30 days): Implementation $486, Code review $379, Planning $321, Bug fix $178, Documentation $104, Other $72. Total spend $1,540, 4,812 sessions, 28% budget left.";

function renderButton(attrs, children) {
  const href =
    extractAttributeString(attrs, "href") ??
    extractAttributeString(children, "href");
  // Use the iterative tag strip in jsxToPlainText rather than a one-shot
  // /<[^>]+>/g replace, which leaves nested tags like <<script>script> intact.
  const label = jsxToPlainText(children);
  if (!label) return "";
  return href ? `[${label}](${href})` : label;
}

function replaceButtonsWithMarkdown(fileContent) {
  return splitOnCodeFences(fileContent)
    .map((segment, index) =>
      index % 2 === 0
        ? segment.replace(
            /<Button\b([^>]*)>([\s\S]*?)<\/Button>/g,
            (_, attrs, children) => renderButton(attrs, children),
          )
        : segment,
    )
    .join("");
}

function replaceComponentsWithMarkdown(fileContent) {
  const exportedResourceArrays = extractExportedResourceArrays(fileContent);
  return stripResourceArrayExports(
    replaceFaqDetailsWithMarkdown(
      replaceCardGroupsWithMarkdown(
        replaceAcademyComponents(replaceButtonsWithMarkdown(fileContent)),
      ),
    ),
    Object.keys(exportedResourceArrays),
  )
    .replace(/<\/?CinemaModeProvider>/g, "")
    .replace(
      /<McpSkillInstallCode\s*\/>/g,
      () => `\`\`\`bash\n${MCP_SKILL_INSTALL_SNIPPET}\n\`\`\``,
    )
    .replace(/<CompareLanding\s*\/>/g, () => `\n${renderCompareLanding()}\n`)
    .replace(
      /<AssistantArchitectureDiagram\s*\/>/g,
      () => `
Halo high-level architecture:

Run management:
- Browser → Langfuse web: Start run.
- Langfuse web → Browser: SSE.
- Langfuse web → Postgres (run state + events): Save run.
  - Postgres → Langfuse web: New events.
- Langfuse web → BullMQ: Enqueue run ID.
- BullMQ → Langfuse worker (Agent loop): Pick up run.
- Langfuse worker → Postgres: Save progress and results.

Model and tools:
- Langfuse worker → Claude on Bedrock: Model calls.
- Claude on Bedrock → Langfuse worker: Model responses.
- Langfuse worker → Langfuse MCP server (project-scoped access): MCP request.
- Langfuse MCP server → Langfuse worker: Tool results.
- Langfuse worker → Lambda MicroVM (optional, no egress by default): read, write, edit, bash.
- Optional Lambda MicroVM → Langfuse worker: Files and script output.

Example run:
${assistantArchitectureSteps.map((step, index) => `${index + 1}. ${step.title}: ${step.description}`).join("\n")}

Both worker boxes represent the same process.
`,
    )
    .replace(
      /<BackgroundRunDiagram\s*\/>/g,
      () =>
        "\nHow a background run starts:\n\n1. The user sends a message to the app server.\n2. The app server saves the run as queued in Postgres.\n3. The app server enqueues the run ID in BullMQ.\n4. BullMQ delivers the run ID to a worker.\n5. The worker claims the queued run in Postgres.\n6. The worker sends a heartbeat to Postgres every five seconds.\n",
    )
    .replace(
      /<SilentToolCallsDiagram\s*\/>/g,
      () =>
        "\nHow a silent tool call works:\n\n1. Halo makes a tool call with `silent: true` to the MCP tool worker.\n2. Saved calls are written into the sandbox VM as JSON files before the next sandbox operation.\n3. Halo gets a file path instead of the result.\n4. Halo runs grep, head, jq, or Python in the sandbox.\n5. Only the output comes back to Halo.\n",
    )
    .replace(
      /<AssistantAccessDiagram\s*\/>/g,
      () =>
        "\nHalo in the Langfuse UI and external coding agents (Codex, Claude Code, Cursor) reach the Langfuse back-end through the same interfaces: API, MCP, CLI, Docs, and Skill.\n",
    )
    .replace(
      /<ComponentLayoutDiagram\s*\/>/g,
      () =>
        '\nLayout ownership: stacked Avoid and Prefer previews show the same toolbar with a Search datasets input and Filter, Export, and Create dataset buttons. Positions stay identical. In Avoid, orange marks a search input margin, a separate flex spacer element, and an export button margin. In Prefer, blue marks parent-owned gaps, two action groups, and justify-between alignment. Controls have no outer margins; a parent wrapper constrains the input width.\n\n```tsx\n// Avoid: controls hide margin-right internally.\n<div className="flex items-center">\n  <SearchInput />\n  <FilterButton />\n  <div className="flex-1" />\n  <ExportButton />\n  <CreateButton />\n</div>\n```\n\n```tsx\n// Prefer: controls have no outer margins.\n<div className="flex items-center justify-between gap-4">\n  <div className="flex items-center gap-3">\n    <div className="w-52"><Input /></div>\n    <Button text="Filter" />\n  </div>\n  <div className="flex items-center gap-3">\n    <Button text="Export" />\n    <Button text="Create dataset" />\n  </div>\n</div>\n```\n',
    )
    .replace(
      /<ChartAdaptersDiagram\s*\/>/g,
      () =>
        "\nChart adapters: three previews show BarChart with individual bars, GroupedBarChart with side-by-side series, and StackedBarChart with stacked series. Solid blue bounds mark the public components; a dashed orange boundary marks their shared internal BarChartCore. Each public component selects its layout without exposing core configuration flags to callers.\n",
    )
    .replace(
      /<DialogCompositionDiagram\s*\/>/g,
      () =>
        '\nBefore (dataset props omitted):\n\n```tsx\n// Trigger, state, and form are bundled.\n<DatasetActionButton {...datasetProps} />\n```\n\nAfter (dataset props omitted):\n\n```tsx\n// The table renders its own trigger.\n<UpdateDatasetDialogController {...datasetProps}>\n  {({ openDialog }) => (\n    <IconButton icon={Pencil} label="Edit" onClick={openDialog} />\n  )}\n</UpdateDatasetDialogController>\n```\n\nThe operation-specific controller handles state and renders the dialog content.\n' +
        "\nDialog composition (simplified dataset UI):\n\nBoth panels show a dataset table with an Edit action, followed by the open Update dataset dialog with Name and Description fields. Additional form fields are omitted. The UI stays the same; ownership changes. Outline color identifies component ownership, not UI roles.\n\n- Before: the Edit trigger and dialog content share blue outlines because both belong to DatasetActionButton. That component also handles permissions and open/closed state.\n- After: DatasetsTable owns the Edit trigger (blue outline). UpdateDatasetDialogContent and DatasetForm own the dialog content (orange outline). UpdateDatasetDialogController handles permissions and open/closed state, shown as a neutral dashed annotation rather than a visible UI region.\n",
    )
    .replace(
      /<InputControlDiagram\s*\/>/g,
      () =>
        "\nOwnership legend: solid blue bounds mark shared InputControl presentation; dashed orange bounds mark specialized input content. Shared typography and layout still apply within orange bounds. The password reveal button has blue bounds because InputControl renders it; PasswordInput supplies its icon and behavior. Dropdown indicators belong to the specialized inputs.\n" +
        "\nEight public inputs share internal InputControl presentation: Input, PasswordInput, SelectInput, MultiSelectInput, AsyncSelectInput, MultiSelectTagInput, DateRangeInput, and QueryInput. The illustration shows control examples with a shared blue outline, then an annotated control with a prefix, value, and trailing action. InputControl owns background, border, radius, height variants, typography, placeholder styling, padding, content alignment, prefix layout, and trailing action presentation. Focused, error, and disabled examples show shared state styling. Public inputs supply values, input-specific behavior, and custom content.\n",
    )
    .replace(
      /<UserCardStatesDiagram\s*\/>/g,
      () =>
        '\nUserCard states: both previews share the same card boundary, height, padding, and avatar spacing. Loaded composes an Avatar with AM initials and the name Alex Morgan; loading composes circular avatar and text Skeleton placeholders in the same positions.\n\n```tsx\n<UserCard state="loaded" name="Alex Morgan" />\n```\n\n```tsx\n<UserCard state="loading" />\n```\n',
    )
    .replace(
      /<Mermaid\s+chart=\{`([\s\S]*?)`\}\s*\/>/g,
      (_, chart) => `\n\`\`\`mermaid\n${chart.trim()}\n\`\`\`\n`,
    )
    .replace(
      /<DesignSystemProgress\s*\/>/g,
      () =>
        `\nWeekly sampled repository snapshots, May 22–November 30, 2026. Imports count symbols, excluding tests and Storybook stories; design-system component counts exclude internal components. Total frontend components include the design system. Component share measures library size, not adoption.\n\n| Date | Total frontend components | Design-system components | Design-system imports | Legacy UI imports |\n| --- | ---: | ---: | ---: | ---: |\n${designSystemProgress
          .map(
            ({ date, totalComponents, components, imports, legacyImports }) =>
              `| ${date} | ${totalComponents} | ${components} | ${imports} | ${legacyImports} |`,
          )
          .join("\n")}\n`,
    )
    .replace(
      /<SkillStructureDiagram\s*\/>/g,
      () =>
        "\nAgent Skill directory layout (`my-skill/`):\n\n- `SKILL.md` (required): YAML frontmatter (`name`, `description`) exposed at startup for discovery, plus Markdown body loaded when the model invokes the skill.\n- `references/` (optional): Supporting docs opened on demand.\n- `scripts/` (optional): Helper scripts executed for specific steps.\n",
    )
    .replace(
      /<SkillLifecycleDiagram\s*\/>/g,
      () =>
        "\nSkill lifecycle states and Langfuse tracking:\n\n1. Installed or fetched: Skill files sit on disk or are fetched from the registry (Install via [CLI](/docs/skill-management/get-started#cli-install) / [API](https://api.reference.langfuse.com/#tag/skills)).\n2. Available: Skill name and description appear in the system prompt or tool list (Recorded on `GENERATION`).\n3. Requested (intent): Model calls a skill-loading tool in its output (Computed in trace UI).\n4. Loaded: Tool call succeeds and returns non-null output (Recorded on `TOOL`).\n\nOutside coverage:\n\n5. Evicted or compacted: Session compacts context; skill may be dropped or re-attached (Not covered today).\n",
    )
    .replace(
      /<SkillCompactionDiagram\s*\/>/g,
      () =>
        "\nSession timeline across context compaction:\n\n- Turn 1: Session starts.\n- Turn 2: Skill loaded (`TOOL` span recorded); skill stays in context across turns 2 to 5.\n- Between turn 5 and turn 6: Context compaction occurs.\n- Turns 6 and 7: Still in context? Depends on whether the harness drops or re-attaches the skill.\n",
    )
    .replace(
      /<SkillTracingSplitDiagram\s*\/>/g,
      () =>
        "\nHow Langfuse splits active catalog reporting from passive load parsing:\n\n1. Active input: The application reports `skills_available` (names and versions) on model and tool spans.\n2. Passive input: Existing tool spans (`Skill`, `loadSkill`, `skill_read`, `Read`, Codex `cat`) carry tool name, arguments, output, and error status.\n3. Langfuse ingestion checks for non-error, non-null output, allow-lists generic file paths against the catalog, and resolves loaded names to skill versions.\n4. `GENERATION` observations store the available skills; the trace UI splits them into Requested and Not requested from tool calls.\n5. `TOOL` observations store the loaded skill version and file path (discarding the catalog after linking), feeding filters and per-version Usage analytics.\n",
    )
    .replace(
      /<AssistantMilestones\s*\/>/g,
      () =>
        `\nAssistant milestones in 2026\n\n${assistantMilestones
          .map(({ label, description }) => `- ${label}: ${description}`)
          .join("\n")}\n`,
    )
    .replace(/<DesignPrStats\s*\/>/g, () => `\n${renderDesignPrStats()}\n`)
    .replace(
      /<SkillEngineeringLoopDiagram\b([\s\S]*?)\/>/g,
      (_, attributes) => {
        const mode = extractAttributeString(attributes, "mode") ?? "offline";
        if (mode === "closed") {
          return "\nThe closed AI engineering loop for the Langfuse skill:\n\n- **Trace (Online)**\n- **Monitor (Online)**\n- **Build datasets (Offline)**\n- **Experiment (Offline)**\n- **Evaluate (Offline)**\n- **Deploy:** publish to GitHub and Skill Management, closing the loop back into Trace.\n";
        }
        if (mode === "internal") {
          return "\nThe AI engineering loop for an internal skill:\n\n- **Trace (Online)**\n- **Monitor (Online)**\n- **Build datasets (Offline)**\n- **Experiment (Offline)**\n- **Evaluate (Offline)**\n- **Deploy:** publish new skill version, closing the loop back into Trace.\n";
        }
        return "\nThe AI engineering loop for an external skill:\n\n- **Trace (Online, dimmed)**\n- **Monitor (Online, dimmed)**\n- **Build datasets (Offline)**\n- **Experiment (Offline)**\n- **Evaluate (Offline)**\n- **Deploy:** publish new skill version (external usage cannot be observed).\n";
      },
    )
    .replace(
      /<SkillTestingHarnessDiagram\s*\/>/g,
      () =>
        "\nOffline evaluation setup across three components (Langfuse, Harbor on Modal sandboxes, and GitHub repo):\n\n- **Langfuse** holds Skill Management, datasets, traces & scores, and experiment runs.\n- **GitHub repo** holds the Harbor task suites, verifiers, and starter workspaces.\n- **Harbor (on Modal sandboxes)** runs coding agents (Claude Code, Codex, Cursor) with proxy sidecars, a separate verifier container, and the `harbor-langfuse` plugin.\n\nFlow between Langfuse and Harbor:\n\n1. Pull a candidate skill version (`staging` / `vN`) and lockfile from Langfuse Skill Management.\n2. Provision an ephemeral scratch Langfuse project per trial via the `langfuse-proxy` sidecar.\n3. Export trajectories, skill-version links, and verifier scores back into Langfuse as experiment runs.\n",
    )
    .replace(
      /<SkillOperationArchitectureDiagram\s*\/>/g,
      () =>
        "\nHigh-level skill evaluation loop:\n\n- **Core loop:** Tracing → Monitoring → Datasets → Experiment → Evaluate (with an iterate loop from Evaluate back to Experiment).\n- **Skill Management & release:** Candidate versions in **Skill Management** feed into **Experiment**; **Evaluate** ships to GitHub (for **External coding agents**) and syncs `production` into **Skill Management** (which serves **Langfuse Halo** at runtime).\n- **Feedback loops:** Langfuse Halo feeds traces back into **Tracing**; external coding agents send feedback via API/MCP back into **Datasets** and **Experiment**.\n",
    )
    .replace(
      /<SkillUniqueClonersChart\s*\/>/g,
      () => `\n${renderSkillUniqueClonersChart()}\n`,
    )
    .replace(
      /<SkillTraceDiagram\s*\/>/g,
      () =>
        "\nConceptual trace structure for a skill invocation:\n\n- `agent-turn`\n  - `invoke-model` → `getRequestContext`\n  - `invoke-model` → `skill`\n  - `invoke-model` → `skill_read`\n  - `invoke-model` → `langfuse_queryMetrics`\n  - `invoke-model` → `langfuse_listObservations` (Error), `langfuse_listObservations`\n",
    )
    .replace(
      /<SkillDatasetItemDiagram\s*\/>/g,
      () =>
        '\nExample Langfuse dataset item structure:\n\n- **Input:** `"Add Langfuse tracing to this app so every LLM call and tool invocation is captured."`\n- **Expected output:** `{"invoked_reference_file": "references/instrumentation.md"}`\n- **Metadata:** `{"env_folder": "starter-app-python"}`\n',
    )
    .replace(/<SkillBoundaryDiagram\b([\s\S]*?)\/>/g, (_, attributes) => {
      const variant =
        extractAttributeString(attributes, "variant") ?? "own-agent";
      if (variant === "distributed") {
        return "\nDistributed skills boundary: one skill leaves your environment and fans out into multiple separate external harnesses (`skills`, `tools`, `...`), each running its own agent that an individual user interacts with.\n";
      }
      return "\nAgent-owned skill boundary: one skill enters your environment into a single harness (`skills`, `tools`, `...`) and agent that you control, while multiple external users interact with that agent.\n";
    })
    .replace(
      /<SkillContextDisclosureDiagram\s*\/>/g,
      () =>
        "\nAgent context across 7 iterations, comparing a prompt vs. a skill:\n\n- **Prompt:** `prompt` stays in the agent context from iteration 1 through iteration 7.\n- **Skill:**\n  - Iteration 1: only `frontmatter` is in context.\n  - Iteration 3: agent decides to use skill, loading `SKILL.md` into context.\n  - Iteration 6: agent reads skill reference file, loading `references/file-1.md` into context.\n",
    )
    .replace(
      /<SkillRoutingEvalFlowDiagram\s*\/>/g,
      () =>
        "\nRouting evaluation flow:\n\n- **Dataset item:** `input` (prompt), `metadata` (environment config, files, ...), and `expected output` (skill/file that should be used).\n- **Execution:** `input` and `metadata` feed into `run agent`, which produces a `trace`.\n- **Evaluation:** A code-based evaluator checks the `trace` against `expected output`.\n",
    )
    .replace(
      /<SkillCoexistenceRoutingDiagram\s*\/>/g,
      () =>
        "\nSkill routing coexistence diagram: an agent routes prompts across `Skill A` through `Skill H`. When `Skill I` (new) is added alongside them, a prompt that previously routed to `Skill C` is silently pulled away to `Skill I` instead.\n",
    )
    .replace(
      /<FileTree\b[^>]*>([\s\S]*?)<\/FileTree>/g,
      (_, inner) => `\n${renderFileTree(inner)}\n`,
    )
    .replace(
      /<FaqPreview\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderFaqPreview(attributes)}\n`,
    )
    .replace(
      /<SelfHostingArchitecture\s*\/>/g,
      () => `\n${renderSelfHostingArchitecture()}\n`,
    )
    .replace(
      /<AdoptersExplorerWrapper\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderAdoptersExplorer(attributes)}\n`,
    )
    .replace(
      /<AdoptersTickerWrapper\s*\/>/g,
      () => `\n${renderAdoptersTicker()}\n`,
    )
    .replace(
      /<CustomerStoriesHeroWrapper\s*\/>/g,
      () => `\n${renderCustomerStoriesHero()}\n`,
    )
    .replace(
      /<CustomerStatsBar\b[\s\S]*?\/>/g,
      () => `\n${renderCustomerStatsBar()}\n`,
    )
    .replace(
      /<AdoptionStatsBar\b[\s\S]*?\/>/g,
      () => `\n${renderAdoptionStatsBar()}\n`,
    )
    .replace(/<ContainerPullsBadge\s+image="(\w+)"\s*\/>/g, (_, image) =>
      renderContainerPulls(image),
    )
    .replace(
      /<CustomerCarouselWrapper\b[\s\S]*?\/>/g,
      () => `\n${renderCustomerCarousel()}\n`,
    )
    .replace(
      /<CustomerIndexWrapper\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderCustomerIndex(attributes)}\n`,
    )
    .replace(
      /<CustomerStoryCTA\b[\s\S]*?\/>/g,
      (fullMatch) => `\n${renderCustomerStoryCta(fullMatch)}\n`,
    )
    .replace(
      /<CustomerScreenshotCarousel\b[\s\S]*?\/>/g,
      (fullMatch) => `\n${renderCustomerScreenshotCarousel(fullMatch)}\n`,
    )
    .replace(
      /<VideoCarousel\b[\s\S]*?\/>/g,
      (fullMatch) => `\n${renderVideoCarousel(fullMatch)}\n`,
    )
    .replace(
      /<CustomerQuote\b[\s\S]*?\/>/g,
      (fullMatch) => `\n${renderCustomerQuote(fullMatch)}\n`,
    )
    .replace(
      /<ValueInsightsAccordion\b[\s\S]*?\/>/g,
      (fullMatch) => `\n${renderValueInsightsAccordion(fullMatch)}\n`,
    )
    .replace(
      /<CustomerQuoteGrid\b[\s\S]*?\/>/g,
      (fullMatch) => `\n${renderCustomerQuoteGrid(fullMatch)}\n`,
    )
    .replace(/<CustomerStoriesSection\b([^>]*)\/>/g, (_, attrs) => {
      const raw = String(attrs);
      const featured = raw.includes("healthcareFeaturedStory")
        ? healthcareFeaturedStory
        : undefined;
      const cards = raw.includes("healthcareFeaturedStory") ? [] : undefined;
      return `\n${renderFinancialCustomerStories(featured, cards)}\n`;
    })
    .replace(
      /<RelevantIntegrations\b[\s\S]*?\/>/g,
      (fullMatch) => `\n${renderRelevantIntegrations(fullMatch)}\n`,
    )
    .replace(
      /<CodingAgentPathDial\b[\s\S]*?>([\s\S]*?)<\/CodingAgentPathDial>/g,
      (_, inner) => `\n${renderCodingAgentPathDial(inner)}\n`,
    )
    .replace(/<CodingAgentPathSwitcher\b[\s\S]*?\/>/g, () => "")
    .replace(
      /<SpendByTaskMock\s*\/>/g,
      () => `\n${CODING_AGENTS_SPEND_SUMMARY}\n`,
    )
    .replace(
      /<InvoiceIntakeTraceMock\s*\/>/g,
      () => `\n${renderInvoiceIntakeTrace()}\n`,
    )
    .replace(/<DeploymentModeSlider\b([^>]*)\/>/g, (_, attrs) => {
      const modes = String(attrs).includes("healthcareDeploymentModes")
        ? healthcareDeploymentModes
        : financialServicesDeploymentModes;
      return `\n${renderDeploymentModes(modes)}\n`;
    })
    .replace(/<HeroReasons\b([^>]*)\/>/g, (_, attrs) => {
      const reasons = String(attrs).includes("healthcareReasons")
        ? healthcareReasons
        : financialServicesReasons;
      return `\n${renderReasonList(reasons)}\n`;
    })
    .replace(/<TrustPoints\b([^>]*)\/>/g, (_, attrs) => {
      const points = String(attrs).includes("healthcareTrustPoints")
        ? healthcareTrustPoints
        : financialServicesTrustPoints;
      return `\n${renderTrustPointList(points)}\n`;
    })
    .replace(/<EvalCapabilityGrid\b([^>]*)\/>/g, (_, attrs) => {
      const columns = String(attrs).includes("healthcareEvalColumns")
        ? healthcareEvalColumns
        : financialServicesEvalColumns;
      return `\n${renderEvalColumns(columns)}\n`;
    })
    .replace(/<UseCaseGrid\b([^>]*)\/>/g, (_, attrs) => {
      const useCases = String(attrs).includes("healthcareUseCases")
        ? healthcareUseCases
        : financialServicesUseCases;
      return `\n${renderUseCaseGrid(useCases)}\n`;
    })
    .replace(/<FAQAccordion\b([^>]*)\/>/g, (match, attrs) => {
      if (String(attrs).includes("healthcareFaqs")) {
        return `\n${renderFaqItems(healthcareFaqs)}\n`;
      }
      return match;
    })
    .replace(
      /<ContactFormCard\b[\s\S]*?\/>/g,
      () => "\n[Talk to an expert](/talk-to-us) using the form on this page.\n",
    )
    .replace(
      /<EnterpriseLogoGrid\b[\s\S]*?\/>/g,
      () =>
        "\nCustomers in financial services include Trade Republic, SumUp, Ramp, and Merck.\n",
    )
    .replace(/<BlogHeader\b([\s\S]*?)\/>/g, (_, attributes) => {
      const rendered = renderBlogHeader(attributes);
      return rendered ? `\n${rendered}\n` : "";
    })
    .replace(
      /<SentimentClassifierCompare\s*\/>/g,
      () => `\n${renderSentimentClassifierCompare()}\n`,
    )
    .replace(
      /<(ManualGuideCallout(?:Ja)?)\b([\s\S]*?)\/>/g,
      (_, componentName, attributes) =>
        `\n${renderManualGuideCallout(
          attributes,
          componentName === "ManualGuideCalloutJa",
        )}\n`,
    )
    .replace(
      /<ManualGuideList\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderManualGuideList(attributes)}\n`,
    )
    .replace(
      /<ProductUpdateSignup\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderProductUpdateSignup(attributes)}\n`,
    )
    .replace(
      /<SignupCTA\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderSignupCta(attributes)}\n`,
    )
    .replace(
      /<VersionTimeline\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderVersionTimeline(attributes)}\n`,
    )
    .replace(
      /<VersioningDiagram\s*\/>/g,
      () => `\n${renderVersioningDiagram()}\n`,
    )
    .replace(
      /<AvailabilityBanner\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderAvailabilityBanner(attributes)}\n`,
    )
    .replace(/<Glossary\s*\/>/g, () => `\n${renderGlossary()}\n`)
    .replace(
      /<JudgePromptExampleJa\s*\/>/g,
      () => `\n${renderJudgePromptExampleJa()}\n`,
    )
    .replace(
      /<JudgePromptExample\s*\/>/g,
      () => `\n${renderJudgePromptExample()}\n`,
    )
    .replace(/<V4CutoverDate\s*\/>/g, () => renderV4CutoverDate())
    .replace(/\{V4_CUTOVER_DATE_SHORT\}/g, () => V4_CUTOVER_DATE_SHORT)
    .replace(/<CompanyCount\s*\/>/g, () => formatCompanyCount())
    .replace(/<PartnerProfiles\s*\/>/g, () => `\n${renderPartnerProfiles()}\n`)
    .replace(
      /<FurtherReading\b([\s\S]*?)\/>/g,
      (_, attributes) =>
        `\n${renderFurtherReading(attributes, exportedResourceArrays)}\n`,
    )
    .replace(/<Ref\b([\s\S]*?)\/>/g, (_, attributes) =>
      renderRef(attributes, exportedResourceArrays),
    )
    .replace(
      /<CredibilitySentence\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderCredibilitySentence(attributes)}\n`,
    )
    .replace(
      /<HexDashboard\b([\s\S]*?)\/>/g,
      () => `\n${renderHexDashboard()}\n`,
    )
    .replace(
      /<GoogleEmbed\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderGoogleEmbed(attributes)}\n`,
    )
    .replace(
      /<ImpactChart\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderImpactChart(attributes)}\n`,
    )
    .replace(/<LoopDiagram\b([\s\S]*?)\/>/g, () => `\n${renderLoopDiagram()}\n`)
    .replace(
      /<AiGatewayArchitectureDiagram\b([\s\S]*?)\/>/g,
      () => `\n${renderAiGatewayArchitectureDiagram()}\n`,
    )
    .replace(
      /<GatewayFlowDiagram\b([\s\S]*?)\/>/g,
      () => `\n${renderGatewayFlowDiagram()}\n`,
    )
    .replace(
      /<TopicsArchitectureDiagram\s*\/>/g,
      () => `\n${renderTopicsArchitectureDiagram()}\n`,
    )
    .replace(
      /<TopicsIdleWindowDiagram\s*\/>/g,
      () => `\n${renderTopicsIdleWindowDiagram()}\n`,
    )
    .replace(
      /<TopicsTranscriptDedupDiagram\s*\/>/g,
      () => `\n${renderTopicsTranscriptDedupDiagram()}\n`,
    )
    .replace(
      /<TopicsClickHouseBatchingDiagram\s*\/>/g,
      () => `\n${renderTopicsClickHouseBatchingDiagram()}\n`,
    )
    .replace(
      /<TopicsCostBreakdownDiagram\s*\/>/g,
      () => `\n${renderTopicsCostBreakdownDiagram()}\n`,
    )
    .replace(
      /<MessagesDeduplicationDiagram\s*\/>/g,
      () => `\n${renderMessagesDeduplicationDiagram()}\n`,
    )
    .replace(
      /<MessagesOverviewDiagram\s*\/>/g,
      () => `\n${renderMessagesOverviewDiagram()}\n`,
    )
    .replace(
      /<PlatformProjectBoundariesDiagram\b([\s\S]*?)\/>/g,
      () => `\n${renderPlatformProjectBoundariesDiagram()}\n`,
    )
    .replace(/<Image\b([\s\S]*?)\/>/g, (_, attributes) =>
      renderMarkdownImage(attributes),
    )
    .replace(
      /<Video\b([\s\S]*?)\/>/g,
      (_, attributes) => `\n${renderMarkdownVideo(attributes)}\n`,
    )
    .replace(
      /<SelfHostScaleMetrics\s*\/>/g,
      () => `\n${renderSelfHostScaleMetrics()}\n`,
    )
    .replace(
      /<SecurityBadgesGrid\b[^>]*\/>/g,
      () => `\n${renderSecurityBadgesGrid()}\n`,
    )
    .replace(/<EnterpriseLogos\s*\/>/g, () => `\n${renderEnterpriseLogos()}\n`);
}

function renderDesignPrStats() {
  const { months, metrics, note } = designPrStats;
  const header = `| Month | ${metrics.map(({ title, unit }) => (unit ? `${title} (${unit})` : title)).join(" | ")} |`;
  const divider = `| --- | ${metrics.map(() => "---").join(" | ")} |`;
  const rows = months.map(
    (month, index) =>
      `| ${month} | ${metrics.map(({ values }) => values[index]).join(" | ")} |`,
  );
  return [header, divider, ...rows, "", note].join("\n");
}

function renderSkillUniqueClonersChart() {
  const { title, days } = skillUniqueCloners;
  const rows = days.map(
    ({ label, unique }) => `| ${label} | ${unique.toLocaleString("en-US")} |`,
  );
  return [
    `**${title}**`,
    "",
    "| Date | Unique cloners |",
    "| --- | --- |",
    ...rows,
  ].join("\n");
}

function renderEnterpriseLogos() {
  const names = enterpriseLogoCompanies
    .filter(({ hidden }) => !hidden)
    .map(({ name, customerStoryPath }) =>
      customerStoryPath ? `[${name}](${customerStoryPath})` : name,
    );
  const last = names.pop();
  return `Companies using Langfuse include ${names.join(", ")}, and ${last}.`;
}

// Mirrors the components and connections in SelfHostingArchitecture.tsx.
function renderSelfHostingArchitecture() {
  const base = "/self-hosting/deployment/infrastructure";
  return `**Deployment architecture — your infrastructure (VPC / on-premises)**

UI, API, and SDK clients send requests to [Langfuse Web](${base}/containers) (\`langfuse/langfuse\`), which serves the UI and APIs. [Langfuse Worker](${base}/containers) (\`langfuse/worker\`) processes events asynchronously.

| Storage service | Purpose | Connections |
| --- | --- | --- |
| [PostgreSQL](${base}/postgres) | Transactional data | Web → PostgreSQL; Worker → PostgreSQL |
| [Redis / Valkey](${base}/cache) | Cache and job queue | Web → Redis / Valkey; Redis / Valkey → Worker |
| [ClickHouse](${base}/clickhouse) | Observability data | Web → ClickHouse; Worker → ClickHouse |
| [S3 / Blob storage](${base}/blobstorage) | Raw events and multi-modal attachments | Web → S3 / Blob storage; Worker → S3 / Blob storage |

Both containers can optionally connect to [LLM providers](${base}/llm-api): Web for the playground, Worker for evaluations. Bring your own LLM API; it can also run in the same VPC or a peered VPC.

The optional [Langfuse AI Gateway](/self-hosting/configuration/ai-gateway) (\`langfuse/ai-gateway\`) receives model requests from apps and coding agents. Gateway → Web resolves gateway API keys and uploads traces; Gateway → LLM providers relays the requests.`;
}

function renderCompareLanding() {
  const c = compareLanding;
  const link = (label, href) => `[${label}](${href})`;
  const start = link("Start free", "https://cloud.langfuse.com");
  const sales = link("Talk to us", "/talk-to-us");
  return [
    `# ${c.hero.lines.join(" ")} [#compare-heading]`,
    renderCredibilitySentence(),
    c.hero.description,
    `${start}, ${sales}, ${link("Migration guides", "#migrate")}`,
    ...c.contextCards.map(
      (card) =>
        `**${card.title}**\n\n${card.body}\n\n${link(card.linkLabel, card.link)}`,
    ),
    `## ${c.headings.comparisons} [#platform-comparisons]`,
    `${c.copy.methodology} ${c.copy.correctionPrompt} ${link(c.copy.correctionLabel, c.copy.correctionLink)} ${c.copy.correctionSuffix}`,
    ...c.vendors.flatMap((v) => [
      `### vs. ${v.name}`,
      v.body,
      v.chips.map((chip) => `- ${chip.text}`).join("\n"),
      [
        link("Full comparison", v.compare),
        ...(v.migrate
          ? [
              `${v.migrate2 ? "Migration: " : ""}${link(v.migrateLabel, v.migrate)}`,
            ]
          : []),
        ...(v.migrate2 ? [link(v.migrate2Label, v.migrate2)] : []),
      ].join(", "),
    ]),
    ...c.comparisonResources.flatMap((resource) => {
      const links = resource.links ?? [
        { linkLabel: resource.linkLabel, link: resource.link },
      ];
      return [
        `### ${resource.title}`,
        links.map((item) => `- ${link(item.linkLabel, item.link)}`).join("\n"),
      ];
    }),
    `## ${c.headings.pillars} [#why-langfuse]`,
    c.pillarsIntro
      .map((part) => (part.link ? link(part.text, part.link) : part.text))
      .join(""),
    ...c.pillars.flatMap((p) => [
      `### ${p.title}`,
      p.body,
      link(p.linkLabel, p.link),
    ]),
    `## ${c.headings.customers} [#customer-stories]`,
    `${c.customerStories.description} ${link(c.customerStories.linkLabel, c.customerStories.link)}`,
    ...c.quotes.flatMap((q) => [
      `### ${q.company}`,
      q.isQuote ? `> “${q.text}”\n>\n> ${q.who}` : q.text,
      link("Customer story", q.link),
    ]),
    `## ${c.headings.integrations.join(" ")} [#integrations-heading]`,
    c.copy.integrations,
    link("All 100+ integrations", "/integrations"),
    ...c.integrations.map((g) => `- **${g.group}:** ${g.items.join(", ")}`),
    `## ${c.headings.migration} [#migrate]`,
    c.copy.migration,
    ...c.guides.map((g) => `- ${link(g.name, g.link)}`),
    `## ${c.headings.clarifications} [#clarifications]`,
    ...c.clarifications.map(
      (item) => `- **Misconception: ~~${item.claim}~~.** ${item.fact}`,
    ),
    link("All clarifications", "/resources/engineering/clarifications"),
    `## ${c.headings.cta} [#compare-cta]`,
    c.copy.cta,
    `${start}, ${link("Migration guides", "#migrate")}, ${sales}`,
    c.copy.ctaNote,
  ].join("\n\n");
}

function renderSelfHostScaleMetrics() {
  return `Langfuse OSS and Enterprise use the same codebase as Langfuse Cloud. Langfuse processes **${formatObservationsPerMonth()} observations per month** and is trusted by **${FORTUNE_50_COMPANIES} of the Fortune 50**. Its Docker images have been pulled **${formatDockerPulls()} times**.`;
}

function renderSecurityBadgesGrid() {
  return "[ISO 27001](/security/iso27001), [SOC 2](/security/soc2), [GDPR](/security/gdpr), [HIPAA](/security/hipaa)";
}

const AVAILABILITY_PLANS = [
  ["hobby", "Hobby"],
  ["core", "Core"],
  ["pro", "Pro"],
  ["enterprise", "Enterprise"],
  ["selfHosted", "Self Hosted"],
];

const AVAILABILITY_LABELS = {
  ee: "Enterprise Edition",
  gov: "Government Edition",
  "team-add-on": "Teams Add-on required",
  full: "Available",
  v4: "Langfuse v4+",
  "v4.73": "Langfuse v4.73.0+",
  "v3.179": "Langfuse v3.179.0+",
  "private-beta": "Private Beta",
  "public-beta": "Public Beta",
  "not-available": "Not Available",
};

function renderAvailabilityBanner(attributes) {
  const rows = AVAILABILITY_PLANS.map(([id, plan]) => {
    const match = attributes.match(new RegExp(`\\b${id}:\\s*["']([^"']+)["']`));
    if (!match) return null;
    return `| ${plan} | ${AVAILABILITY_LABELS[match[1]] ?? match[1]} |`;
  }).filter(Boolean);

  if (rows.length === 0) return "";

  return [
    "**Where is this feature available?**",
    "",
    "| Plan | Availability |",
    "| --- | --- |",
    ...rows,
  ].join("\n");
}

// The AI Gateway architecture diagram (components/AiGatewayArchitectureDiagram.tsx)
// carries labels that are not in the surrounding prose, so mirror them as
// text. Keep in sync with that component.
function renderAiGatewayArchitectureDiagram() {
  return [
    "Figure: AI Gateway architecture.",
    "",
    "1. A coding agent or AI application authenticates with a gateway key and sends the model name and URL along with the request body to the AI gateway, which runs in Langfuse.",
    "2. The AI gateway authorizes the user with the gateway key and maps the model name and URL to a valid model provider request.",
    "3. The AI gateway sends the API request to the external model provider (OpenAI, Anthropic) and returns the response to the client.",
    "4. Langfuse tracing captures the request data, with different tracing options.",
  ].join("\n");
}

// The AI Gateway flow diagram (components/gateway/GatewayFlowDiagram.tsx)
// carries labels that are not in the surrounding prose, so mirror them as
// text. Keep in sync with that component and the figure in md-override/gateway.md.
function renderGatewayFlowDiagram() {
  return [
    "Figure: AI Gateway overview.",
    "",
    "1. Coding agents such as Claude Code, Codex and OpenCode, and your own apps, send requests to the AI Gateway, which runs in Langfuse.",
    "2. The AI Gateway authorizes the gateway key and maps the model to a provider request.",
    "3. The AI Gateway calls the model provider (Anthropic, OpenAI, Google AI, Bedrock and more) and returns the response.",
    "4. On the Langfuse Platform, you apply Evals, Topics, Alerts and more on your traces.",
  ].join("\n");
}

// Keep in sync with components/MessagesOverviewDiagram.tsx.
function renderMessagesOverviewDiagram() {
  return [
    "Diagram: from trace to messages",
    "",
    "1. **Trace** (shown in the trace tree): shows technical detail, structured the way you instrumented it and true to how the run went, for example `get_prompt`, `agent run` > `OpenAI LLM call`, `use-mcp` > `mcp`, `OpenAI LLM call`.",
    "2. **Messages** (shown in the Messages tab): abstracts away technical detail, structured how a person reads it as `user`, `assistant`, and `tool` messages, in a unified format across providers.",
    "3. **Used by**: Langfuse features that read messages, such as [trace evaluators](/docs/evaluation/core-concepts#rules) and [Topics](/docs/observability/features/topics).",
  ].join("\n");
}

// Keep in sync with components/MessagesDeduplicationDiagram.tsx.
function renderMessagesDeduplicationDiagram() {
  return [
    "```text",
    "Trace:",
    "  Generation 1  User: Refund order 123.",
    "                Assistant: [calls refund_order]",
    "  Tool          Refund succeeded.",
    "  Generation 2  User: Refund order 123. (repeated, dropped)",
    "                Assistant: [calls refund_order] (repeated, dropped)",
    "                Tool: Refund succeeded. (repeated, dropped)",
    "                Assistant: Your refund is on its way.",
    "",
    "Messages:",
    "  role: user       part: text         Refund order 123.",
    "  role: assistant  part: tool-call    refund_order",
    "  role: tool       part: tool-result  Refund succeeded.",
    "  role: assistant  part: text         Your refund is on its way.",
    "```",
  ].join("\n");
}

// Keep in sync with components/TopicsArchitectureDiagram.tsx.
function renderTopicsArchitectureDiagram() {
  return [
    "```mermaid",
    "flowchart LR",
    '  trace["Trace arrives"] -->|Matches filters| wait["Treat trace as finished after a configurable delay since the last observation arrived"]',
    '  wait --> summarize["One summary per active facet and trace"]',
    '  summarize --> embed["Embed each facet summary"]',
    '  embed --> cluster["Cluster embeddings per facet"]',
    '  cluster --> name["Name clusters"]',
    '  name -. "Live maps: repeat daily" .-> cluster',
    "```",
    "",
    "Snapshots run once for a selected time window and can reuse existing summaries.",
  ].join("\n");
}

// Keep in sync with components/blog/TopicsIdleWindowDiagram.tsx.
function renderTopicsIdleWindowDiagram() {
  return [
    "When a trace counts as done (example timeline):",
    "",
    "| Time | Event | Effect |",
    "| --- | --- | --- |",
    "| t = 0s | Span 1: user prompt | Idle countdown starts |",
    "| t = 8s | Span 2: tool call | Idle countdown resets |",
    "| t = 22s | Span 3: LLM response | 5 min idle window starts |",
    "| t = 5m 22s | Idle window expires | Trace is dispatched in a ClickHouse batch, then summarized |",
    "| t = 9m 10s | Late span, for example after human approval | Trace reopens, the 5 min window restarts, and the next read covers the full trace |",
    "",
    "Phases: 1. Spans arrive, 2. Idle expires and dispatches, 3. Late span reopens.",
  ].join("\n");
}

// Keep in sync with components/blog/TopicsTranscriptDedupDiagram.tsx.
function renderTopicsTranscriptDedupDiagram() {
  return [
    "One agent trace with 30 LLM generations:",
    "",
    "- Raw observations: each step resends every earlier message plus one new part (step 1: user prompt; step 2: + tool call and result; step 3: + assistant; up to step 30). Raw JSON across the 30 generations: 472,000 tokens.",
    "- Canonical transcript, stored once in S3: each part once, in order. 55,000 tokens (-88%).",
    "- Consumers of the transcript: Topics, Trace View, Sessions, Evals.",
  ].join("\n");
}

// Keep in sync with components/blog/TopicsClickHouseBatchingDiagram.tsx.
function renderTopicsClickHouseBatchingDiagram() {
  return [
    "Naive vs. packed reads (240 traces across 240 projects, local benchmark):",
    "",
    "| Read strategy | Queries | Time | Data read |",
    "| --- | ---: | ---: | ---: |",
    "| One query per trace | 240 | 1,149 ms | 1,127 MB |",
    "| Packed into time and project batches | 4 | 54 ms (21x faster) | 49.5 MB (23x less data) |",
    "",
    "How one bad timestamp broke granule pruning: a healthy batch keeps tight `project_id` and `start_time` bounds, so ClickHouse reads only a few recent granules. One trace with `start_time = 1970-01-01` stretched the batch's `min(start_time)` to `max(start_time)` pruning bracket back to 1970, forcing a full-history scan that timed out all ~100 healthy traces in the batch. 1970 start times explained roughly 97% of ClickHouse timeouts in one region and two-thirds in the other. Traces older than one year are now excluded, and each project in a batch gets its own time window.",
  ].join("\n");
}

// Keep in sync with components/blog/TopicsCostBreakdownDiagram.tsx.
function renderTopicsCostBreakdownDiagram() {
  return [
    "Post-launch cost per 1,000 traces (`gpt-6-luna`, used on 89% of 2.6M traces):",
    "",
    "| Measure | Cost per 1,000 traces |",
    "| --- | ---: |",
    "| Large-project range | $0.25 to $5.60 |",
    "| Median trace, large projects | $0.40 to $0.55 |",
    "| Median trace, top 5 projects | $0.42 |",
    "| Volume-weighted average | $1.05 |",
    "",
    "Long multi-step traces pull the mean above 2x the median.",
    "",
    "Why one bundled, cached call stays cheap:",
    "",
    "- Prompt per trace: a fixed instruction prefix of ~2,800 tokens plus a median transcript of ~700 tokens. With explicit cache breakpoints on Bedrock, roughly 9 in 10 calls read the prefix from cache.",
    "- Four facets: 4 separate calls cost 155% to 165% of 1 bundled call. Bundling cut input tokens by 73% and calls from 146 to 37 on a test set.",
  ].join("\n");
}

// Mirrors components/guides/PlatformProjectBoundariesDiagram.tsx so plain
// Markdown preserves the flat four-project example inside one organization.
function renderPlatformProjectBoundariesDiagram() {
  return [
    "**Langfuse organization** (shared SSO, SCIM, LLM connections, model prices, and usage billing):",
    "",
    "| Project | Access | Environments |",
    "| --- | --- | --- |",
    "| `support-nonprod` | Support developers | `dev`, `staging` |",
    "| `support-prod` | Support on-call | `production` |",
    "| `search-nonprod` | Search developers | `dev`, `staging` |",
    "| `search-prod` | Search on-call | `production` |",
    "",
    "One organization holds flat projects. Projects isolate user access and retention; environment tags filter traces inside each project.",
  ].join("\n");
}

// The AI Engineering Loop diagram (components/academy/LoopDiagram.tsx) is an
// interactive React component with no Markdown equivalent, so mirror its five
// stations as a list with their Academy links, followed by its return paths.
// Keep in sync with STATIONS and RETURN_PATHS in that component.
function renderLoopDiagram() {
  const stations = [
    {
      title: "Trace",
      meta: "traces, sessions, agents, prompts",
      href: "/academy/tracing",
    },
    {
      title: "Monitor",
      meta: "dashboards, LLM-as-judge, feedback",
      href: "/academy/monitoring",
    },
    {
      title: "Build datasets",
      meta: "datasets, features-as-tests",
      href: "/academy/datasets",
    },
    {
      title: "Experiment",
      meta: "prompts, models, code variants",
      href: "/academy/experiments",
    },
    {
      title: "Evaluate",
      meta: "judges, custom evals, annotation",
      href: "/academy/evaluate",
    },
  ];

  const lines = ["The AI Engineering Loop:", ""];
  for (const station of stations) {
    lines.push(`- [${station.title}](${station.href}): ${station.meta}`);
  }
  lines.push(
    "",
    "In production, trace and monitor your application, and iterate directly on what monitoring surfaces. During development, build datasets, then experiment and evaluate, iterating until a change is good enough. Deploy it, and the loop starts again with new traces.",
  );
  return lines.join("\n");
}

// Emit inline Markdown so <Image> in a heading or sentence is not split onto
// its own line. Block images already sit on their own line in the source, so
// surrounding newlines are unnecessary. Frame wrappers are unwrapped later by
// stripMdxForPlainMarkdown.
function renderMarkdownImage(attributes = "") {
  const src =
    extractAttributeString(attributes, "src") ??
    attributes.match(/\bsrc='((?:\\.|[^'\\])*)'/)?.[1];
  const alt =
    extractAttributeString(attributes, "alt") ??
    attributes.match(/\balt='((?:\\.|[^'\\])*)'/)?.[1] ??
    "";
  if (!src) return "";
  return `![${alt}](${src})`;
}

// A video's description is the only part of it a Markdown reader (or an agent
// learning the UI) can use, so print it with the link. Videos without one are
// dropped, as before.
function renderMarkdownVideo(attributes = "") {
  const src = extractAttributeString(attributes, "src");
  const title = extractAttributeString(attributes, "title");
  const description = extractAttributeString(attributes, "description");
  if (!src || !description) return "";
  const label = title ? `Video: ${title}` : "Video";
  return `_[${label}](${src}): ${description}_`;
}

function renderAdoptersExplorer(attributes = "") {
  const table = fs.readFileSync(ADOPTERS_TABLE_PATH, "utf8").trim();
  const heading = /\bembedded\b/.test(attributes) ? "##" : "#";
  return [
    `${heading} Langfuse is adopted by 100,000+ developers worldwide`,
    "",
    "Explore companies publicly using Langfuse and the sources describing how they use it.",
    "",
    "[Read customer stories](/users)",
    "",
    table,
  ].join("\n");
}

function renderAdoptersTicker() {
  const table = fs.readFileSync(ADOPTERS_TABLE_PATH, "utf8");
  const names = table
    .split(/\r?\n/)
    .map((line) => {
      const companyCell = line.match(/^\|\s*(.*?)\s*\|/)?.[1];
      return companyCell?.match(/^\[([^\]]+)\]\((.*?)\)/)?.[1];
    })
    .filter((name) => name && name !== "Company");

  return `[View adopters: ${names.join(", ")}](/users#adopters)`;
}

// Keep the FAQ's existing links and interactive invitation in Markdown exports.
function getFaqArticleSources() {
  const directory = path.join(process.cwd(), "content", "faq", "all");
  return fs
    .readdirSync(directory)
    .filter((file) => /\.mdx?$/.test(file) && !/^index\.mdx?$/.test(file))
    .map((file) => {
      const source = fs.readFileSync(path.join(directory, file), "utf8");
      const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      const data = frontmatter ? parseYaml(frontmatter[1]) : {};
      return {
        title: data.title ?? "",
        tags: data.tags?.length ? data.tags : ["Other"],
        url: `/faq/all/${file.replace(/\.mdx?$/, "")}`,
      };
    });
}

function renderFaqLinks(pages) {
  return pages.map((page) => `- [${page.title}](${page.url})`).join("\n");
}

function renderFaqPreview(attributes) {
  const tagSource = extractArrayPropSource(attributes, "tags", "FaqPreview");
  const tags = [...tagSource.matchAll(/["']([^"']+)["']/g)].map(
    (match) => match[1],
  );
  const pages = getFaqArticleSources()
    .filter((page) => page.tags.some((tag) => tags.includes(tag)))
    .sort((a, b) => a.title.localeCompare(b.title));
  return `${renderFaqLinks(pages)}\n\n[Ask another question](/docs/ask-ai)`;
}

function renderFaqIndex() {
  const groups = new Map();
  for (const page of getFaqArticleSources()) {
    for (const tag of page.tags) {
      if (!groups.has(tag)) groups.set(tag, []);
      groups.get(tag).push(page);
    }
  }
  const casing = {
    api: "API",
    openai: "OpenAI",
    langchain: "LangChain",
    opentelemetry: "OpenTelemetry",
  };
  const sections = [...groups.entries()]
    .sort(([a], [b]) =>
      a === "Other" ? 1 : b === "Other" ? -1 : a.localeCompare(b),
    )
    .map(([tag, pages]) => {
      const title = tag
        .replaceAll("-", " ")
        .split(" ")
        .map(
          (word) =>
            casing[word.toLowerCase()] ||
            word.charAt(0).toUpperCase() + word.slice(1),
        )
        .join(" ");
      const more =
        pages.length > 5
          ? `View all (${pages.length - 5} more) ->`
          : "View all ->";
      return `### ${title}\n\n${renderFaqLinks(pages.slice(0, 5))}\n\n[${more}](/faq/tag/${encodeURIComponent(tag)})`;
    });
  return [...sections, "[Ask another question](/docs/ask-ai)"].join("\n\n");
}

function parseSimpleFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const sep = line.indexOf(":");
    if (sep === -1) continue;
    const key = line.slice(0, sep).trim();
    let value = line.slice(sep + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (value === "true") data[key] = true;
    else if (value === "false") data[key] = false;
    else data[key] = value;
  }
  return data;
}

function getIndexCustomerStoriesForMarkdown() {
  const meta = JSON.parse(fs.readFileSync(CUSTOMERS_META_PATH, "utf8"));
  const order = (meta.pages || []).filter((p) => p !== "index");
  const stories = [];

  for (const slug of order) {
    const filePath = path.join(CUSTOMERS_DIR, `${slug}.mdx`);
    if (!fs.existsSync(filePath)) continue;
    const data = parseSimpleFrontmatter(fs.readFileSync(filePath, "utf8"));
    if (data.showInCustomerIndex === false) continue;
    stories.push({
      route: `/users/${slug}`,
      title: data.title,
      customerQuote: data.customerQuote,
      quoteCompany: data.quoteCompany,
      quoteAuthor: data.quoteAuthor,
      quoteRole: data.quoteRole,
      ctaLabel: data.ctaLabel,
    });
  }

  return stories;
}

function renderCustomerStoriesHero() {
  const stories = getIndexCustomerStoriesForMarkdown()
    .filter((s) => s.customerQuote)
    .slice(0, 6);
  const lines = ["# Customer stories", ""];
  for (const story of stories) {
    const company = story.quoteCompany || story.title || "Customer";
    lines.push(`## ${company}`);
    lines.push("");
    lines.push(`> "${story.customerQuote}"`);
    if (story.quoteAuthor || story.quoteRole) {
      lines.push(">");
      lines.push(
        `> — ${[story.quoteAuthor, story.quoteRole].filter(Boolean).join(", ")}`,
      );
    }
    lines.push("");
    const cta =
      story.ctaLabel === "Watch" ? "Watch the video" : "Read the story";
    lines.push(`[${cta}](${story.route})`);
    lines.push("");
  }
  return lines.join("\n").trim();
}

function renderCustomerStatsBar() {
  const githubStars =
    GITHUB_STARS >= 1_000
      ? `${(GITHUB_STARS / 1_000).toFixed(1).replace(/\.0$/, "")}k`
      : String(GITHUB_STARS);

  return [
    `- **${formatObservationsPerMonth()}** Observations / month`,
    `- **${FORTUNE_50_COMPANIES}** Of the Fortune 50`,
    `- **${githubStars}** GitHub stars`,
    "- **100+** Integrations",
  ].join("\n");
}

// Mirrors components/adoption/ContainerPullsBadge.tsx, from the committed snapshot.
function renderContainerPulls(image) {
  const snapshot = require("../data/generated/container-pulls.json");
  const sources = Object.values(snapshot.images[image] ?? {});
  if (sources.length === 0) return "–";
  const pulls = sources.reduce((sum, source) => sum + source.pulls, 0);
  const thousands = Math.round(pulls / 1_000);
  if (thousands >= 1_000) return `${(pulls / 1_000_000).toFixed(1)}M`;
  return `${thousands}K`;
}

// Mirrors getAdoptionStats() in components/adoption/AdoptionStatsBar.tsx.
function renderAdoptionStatsBar() {
  return [
    `- **${formatCompanyCount()}** Companies`,
    `- **${formatObservationsPerMonth()}** Observations / month`,
    `- **${formatSdkInstallsPerMonth()}** SDK installs / month`,
    `- **${formatDockerPulls()}** Docker pulls`,
    `- **${FORTUNE_50_COMPANIES}** Of the Fortune 50`,
    `- **${FORTUNE_500_COMPANIES}** Of the Fortune 500`,
    `- **${Number(GITHUB_STARS).toLocaleString("en-US")}** GitHub stars`,
    `- **${formatIntegrations()}** Integrations`,
  ].join("\n");
}

// The carousel shows one quote per customer story.
function renderCustomerCarousel() {
  return getIndexCustomerStoriesForMarkdown()
    .filter((story) => story.customerQuote)
    .map((story) => {
      const company = story.quoteCompany || story.title || "Customer";
      return `> "${story.customerQuote}"\n>\n> [${company}](${story.route})`;
    })
    .join("\n\n");
}

function renderCustomerIndex(attributes = "") {
  const showHeader = !/\bshowHeader\s*=\s*\{false\}/.test(attributes);
  const stories = getIndexCustomerStoriesForMarkdown();
  const lines = [];
  if (showHeader) {
    lines.push("## Learn from teams building AI on Langfuse", "");
  }
  for (const story of stories) {
    const company = story.quoteCompany || "Customer";
    const title = story.title || company;
    lines.push(`### [${title}](${story.route})`);
    lines.push("");
    lines.push(`*${company}*`);
    if (story.customerQuote) {
      lines.push("");
      lines.push(`> "${story.customerQuote}"`);
    }
    const cta =
      story.ctaLabel === "Watch" ? "Watch the video" : "Read the story";
    lines.push("");
    lines.push(`[${cta}](${story.route})`);
    lines.push("");
  }
  return lines.join("\n").trim();
}

function companyLabelFromLogoPath(logoPath) {
  const slug = logoPath.match(/\/customers\/([^/]+)\//)?.[1];
  if (!slug) return "Story";
  const labels = {
    merckgroup: "Merck",
    sumup: "SumUp",
    "magic-patterns-ai-design-tools": "Magic Patterns",
    dkb: "DKB",
  };
  if (labels[slug]) return labels[slug];
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function renderSentimentClassifierCompare() {
  return [
    "Interactive side-by-side classifier: TypeSafe Jev vs GPT-5.6 Luna (high reasoning). Enter text to analyze both at once. Add up to four classifications (sentiment, urgency, intent, next action). Jev answers them in one pass; Luna runs a parallel call per classification and each call resolves on its own. Latency and estimated cost are compared below the results.",
    "",
    "After a run, [Open trace ↗](/cloud/demo/traces?utm_source=docs&utm_campaign=blog&utm_content=project) appears below the results. Traces in the [public sample project](/cloud/demo?utm_source=docs&utm_campaign=blog&utm_content=project) (`Sentiment-Classifier-Jev`, `Sentiment-Classifier-GPT`). Jev is faster and cheaper and returns a decision only; Luna adds reasoning. The [example project](/docs/demo#sentiment) tab is Jev-only. [Sign up for Langfuse Cloud](https://cloud.langfuse.com/auth/sign-up) (free) for view access.",
  ].join("\n");
}

function renderBlogHeader(attributes = "") {
  const logoMatch = attributes.match(/\bcustomerLogo=["']([^"']+)["']/);
  if (!logoMatch) return "";
  const current = companyLabelFromLogoPath(logoMatch[1]);
  return `[Customer stories](/users) › ${current}`;
}

function renderCustomerStoryCta(attributes = "") {
  const title =
    extractAttributeString(attributes, "title") ||
    "Ready to get started with Langfuse?";
  const description =
    extractAttributeString(attributes, "description") ||
    "Join thousands of teams building better LLM applications with Langfuse's open-source observability platform.";
  const contactLabel =
    extractAttributeString(attributes, "contactLabel") || "Talk to an expert";
  return [
    `## ${title}`,
    "",
    description,
    "",
    "- [Start free](/cloud)",
    "- [Documentation](/docs)",
    `- [${contactLabel}](/talk-to-us)`,
  ].join("\n");
}

function renderCustomerScreenshotCarousel(fullMatch = "") {
  const slidesMatch = fullMatch.match(/slides=\{\[([\s\S]*?)\]\}/);
  if (!slidesMatch) return "";

  const slides = [];
  const objectRe = /\{([^{}]+)\}/g;
  let objectMatch;
  while ((objectMatch = objectRe.exec(slidesMatch[1])) !== null) {
    const body = objectMatch[1];
    const src = extractObjectString(body, "src");
    if (!src) continue;
    slides.push({
      src,
      alt: extractObjectString(body, "alt") ?? "",
      label: extractObjectString(body, "label"),
      href: extractObjectString(body, "href"),
    });
  }

  if (slides.length === 0) return "";

  const carouselHref = extractAttributeString(fullMatch, "href");
  return slides
    .map((slide) => {
      const lines = [];
      if (slide.label) {
        lines.push(`**${slide.label}**`, "");
      }
      lines.push(`![${slide.alt}](${slide.src})`);
      const href = slide.href || carouselHref;
      if (href) {
        lines.push("", `[Open link](${href})`);
      }
      return lines.join("\n");
    })
    .join("\n\n");
}

function renderVideoCarousel(fullMatch = "") {
  const videosMatch = fullMatch.match(/videos=\{\[([\s\S]*?)\]\}/);
  if (!videosMatch) return "";

  const fallbackSrc = extractAttributeString(fullMatch, "fallbackSrc");
  const videos = [];
  const objectRe = /\{([^{}]+)\}/g;
  let objectMatch;
  while ((objectMatch = objectRe.exec(videosMatch[1])) !== null) {
    const body = objectMatch[1];
    const title = extractObjectString(body, "title");
    if (!title) continue;
    videos.push({
      title,
      description: extractObjectString(body, "description"),
      src: extractObjectString(body, "src") ?? fallbackSrc,
    });
  }

  return videos
    .map((video) => {
      const label = video.src
        ? `[${video.title}](${video.src})`
        : `**${video.title}**`;
      return video.description
        ? `- ${label}: ${video.description}`
        : `- ${label}`;
    })
    .join("\n");
}

function renderCustomerQuote(fullMatch = "") {
  const quote = extractAttributeString(fullMatch, "quote");
  if (!quote) return "";
  const name = extractAttributeString(fullMatch, "name");
  const role = extractAttributeString(fullMatch, "role");
  const company = extractAttributeString(fullMatch, "company");
  const attribution = [name, role, company].filter(Boolean).join(", ");
  const lines = [`> “${quote}”`];
  if (attribution) {
    lines.push(">", `> — ${attribution}`);
  }
  return lines.join("\n");
}

function renderInsightList(items) {
  return items
    .map((item) =>
      [
        `### ${item.title}`,
        item.description,
        ...(item.imageSrc
          ? [`![${item.imageAlt ?? item.title}](${item.imageSrc})`]
          : []),
        `[${item.ctaLabel}](${item.href})`,
      ].join("\n\n"),
    )
    .join("\n\n");
}

function renderChatAgentsInsights() {
  const {
    chatAgentsInsights,
  } = require("../components/chat-agents/content.ts");
  return renderInsightList(chatAgentsInsights);
}

function renderValueInsightsAccordion(fullMatch = "") {
  if (fullMatch.includes("workflowAutomationInsights")) {
    return renderWorkflowAutomationInsights();
  }
  if (fullMatch.includes("codingAgentsGatewayInsights")) {
    const {
      codingAgentsGatewayInsights,
    } = require("../components/coding-agents/content.ts");
    return renderInsightList(codingAgentsGatewayInsights);
  }
  if (fullMatch.includes("codingAgentsHooksInsights")) {
    const {
      codingAgentsHooksInsights,
    } = require("../components/coding-agents/content.ts");
    return renderInsightList(codingAgentsHooksInsights);
  }
  return renderChatAgentsInsights();
}

function renderCustomerQuoteGrid(fullMatch = "") {
  const {
    workflowAutomationQuoteRoutes,
  } = require("../components/workflow-automation/content.ts");
  const routes = fullMatch.includes("workflowAutomationQuoteRoutes")
    ? workflowAutomationQuoteRoutes
    : chatAgentQuoteRoutes;
  const byRoute = new Map(
    getIndexCustomerStoriesForMarkdown().map((story) => [story.route, story]),
  );

  return routes
    .flatMap((route) => {
      const story = { ...byRoute.get(route), ...useCaseQuoteExcerpts[route] };
      if (!story.customerQuote) return [];
      return [
        `### [${story.quoteCompany}](${route})`,
        "",
        `> “${story.customerQuote}”`,
        ">",
        `> — ${[story.quoteAuthor, story.quoteRole, story.quoteCompany].filter(Boolean).join(", ")}`,
        "",
      ];
    })
    .join("\n")
    .trim();
}

function renderFinancialCustomerStories(
  featuredStory = financialServicesFeaturedStory,
  storyCards = financialServicesStoryCards,
) {
  const stats = featuredStory.stats
    .map((stat) => `- **${stat.value}** ${stat.label}`)
    .join("\n");
  const cards = storyCards
    .map((card) => {
      const meta = `Customer story: ${card.category}`;
      if ("published" in card && card.published === false) {
        return `### ${card.description}\n\n${meta}. Coming soon`;
      }
      return `### [${card.description}](${card.route})\n\n${meta}. [Read story](${card.route})`;
    })
    .join("\n\n");
  const attributionLead = featuredStory === healthcareFeaturedStory ? "" : "— ";
  return [
    `Used by **${FORTUNE_50_COMPANIES}** of the Fortune 50, **${formatObservationsPerMonth()}** observations/month, **100,000+** engineers building on Langfuse.`,
    "",
    `### [${featuredStory.company}](${featuredStory.href})`,
    "",
    `> “${featuredStory.quote}”`,
    ">",
    `> ${attributionLead}${featuredStory.author}, ${featuredStory.role}`,
    "",
    stats,
    "",
    cards,
  ].join("\n");
}

function renderIntegrationGroups(heading, description, groups) {
  const groupLines = groups.flatMap((group) => [
    `### ${group.title}`,
    "",
    ...group.items.map((item) => `- [${item.label}](${item.href})`),
    "",
  ]);
  return [`## ${heading}`, "", description, "", ...groupLines]
    .join("\n")
    .trim();
}

function renderRelevantIntegrations(fullMatch = "") {
  if (fullMatch.includes("workflowAutomationIntegrationGroups")) {
    return renderWorkflowAutomationIntegrations();
  }
  if (fullMatch.includes("codingAgentsGatewayIntegrationGroups")) {
    return renderIntegrationGroups(
      "Any gateway, one place for LLM calls",
      "Route coding-agent traffic through the Langfuse AI Gateway, LiteLLM, or OpenRouter. The Langfuse AI Gateway has gateway keys, access control, and tracing built in.",
      [
        {
          title: "LLM gateways",
          items: [
            { label: "LiteLLM", href: "/integrations/gateways/litellm" },
            { label: "OpenRouter", href: "/integrations/gateways/openrouter" },
            {
              label: "Langfuse AI Gateway",
              href: "/docs/gateway/overview",
            },
          ],
        },
      ],
    );
  }
  if (fullMatch.includes("codingAgentsHooksIntegrationGroups")) {
    return renderIntegrationGroups(
      "Your coding agent, fully traced",
      "Claude Code, Codex, OpenCode, and more. Log tool calls, token spend, and skill usage without changing how engineers work.",
      [
        {
          title: "Coding agents",
          items: [
            {
              label: "Claude Code",
              href: "/integrations/developer-tools/claude-code",
            },
            { label: "Codex", href: "/integrations/developer-tools/codex" },
            {
              label: "OpenCode",
              href: "/integrations/developer-tools/opencode",
            },
            { label: "Cursor", href: "/integrations/developer-tools/cursor" },
            {
              label: "GitHub Copilot",
              href: "/integrations/developer-tools/github-copilot",
            },
            {
              label: "More coding agents",
              href: "/integrations#developer-tools",
            },
          ],
        },
      ],
    );
  }
  return renderIntegrationGroups(
    "Any model, any framework",
    "Based on OpenTelemetry. Two lines in your handler, or point an existing OTel exporter at Langfuse — nothing else in your stack changes.",
    [
      {
        title: "Agent frameworks",
        items: [
          { label: "LangChain", href: "/integrations/frameworks/langchain" },
          { label: "LangGraph", href: "/integrations/frameworks/langgraph" },
          {
            label: "OpenAI Agents",
            href: "/integrations/frameworks/openai-agents",
          },
          {
            label: "Vercel AI SDK",
            href: "/integrations/frameworks/vercel-ai-sdk",
          },
          {
            label: "Pydantic AI",
            href: "/integrations/frameworks/pydantic-ai",
          },
          { label: "CrewAI", href: "/integrations/frameworks/crewai" },
          { label: "Mastra", href: "/integrations/frameworks/mastra" },
        ],
      },
      {
        title: "Model providers",
        items: [
          { label: "OpenAI", href: "/integrations/model-providers/openai-py" },
          {
            label: "Anthropic",
            href: "/integrations/model-providers/anthropic",
          },
          {
            label: "Google Gemini",
            href: "/integrations/model-providers/google-gemini",
          },
          {
            label: "Amazon Bedrock",
            href: "/integrations/model-providers/amazon-bedrock",
          },
          {
            label: "Azure OpenAI",
            href: "/integrations/model-providers/openai-py",
          },
          { label: "LiteLLM", href: "/integrations/frameworks/litellm-sdk" },
        ],
      },
      {
        title: "Languages & telemetry",
        items: [
          {
            label: "Python",
            href: "/docs/observability/sdk/overview",
          },
          {
            label: "TypeScript",
            href: "/docs/observability/sdk/overview",
          },
          {
            label: "OpenTelemetry",
            href: "/integrations/native/opentelemetry",
          },
          {
            label: "REST API",
            href: "/docs/api-and-data-platform/features/public-api",
          },
        ],
      },
    ],
  );
}

function renderInvoiceIntakeTrace() {
  const {
    invoiceIntakeTrace,
  } = require("../components/workflow-automation/content.ts");
  const steps = invoiceIntakeTrace.steps
    .map((step) =>
      step.cost ? `- ${step.name} (${step.cost})` : `- ${step.name}`,
    )
    .join("\n");
  return [steps, "", invoiceIntakeTrace.insight].join("\n");
}

function renderDeploymentModes(modes) {
  return modes
    .map((mode) =>
      [
        `### [${mode.label}](${mode.href})`,
        "",
        mode.title,
        "",
        ...mode.specs.map((spec) => `- ${spec.k}: ${spec.v}`),
      ].join("\n"),
    )
    .join("\n\n");
}

function renderReasonList(reasons) {
  return reasons
    .map((reason) => `- **${reason.title}:** ${reason.body}`)
    .join("\n");
}

function renderTrustPointList(points) {
  return points
    .map((point, index) => {
      const n = String(index + 1).padStart(2, "0");
      return `${n}. **[${point.title}](${point.href}).** ${point.body}`;
    })
    .join("\n");
}

function renderEvalColumns(columns) {
  return columns
    .map((column) =>
      [
        `### ${column.title}`,
        "",
        column.summary,
        "",
        ...column.items.map((item) => {
          const extraLinks = Array.isArray(item.links)
            ? item.links
                .map((link) => `[${link.label}](${link.href})`)
                .join(", ")
            : "";
          const title = extraLinks
            ? `**${item.title}:**`
            : `**[${item.title}](${item.href}):**`;
          return extraLinks
            ? `- ${title} ${item.body} ${extraLinks}.`
            : `- ${title} ${item.body}`;
        }),
      ].join("\n"),
    )
    .join("\n\n");
}

function renderUseCaseGrid(useCases) {
  return useCases
    .map((useCase) => {
      const title = useCase.href
        ? `### [${useCase.title}](${useCase.href})`
        : `### ${useCase.title}`;
      return [
        title,
        "",
        useCase.description,
        useCase.proof ? `\n${useCase.proof}` : "",
      ].join("\n");
    })
    .join("\n\n");
}

function renderFaqItems(faqs) {
  return [
    ...faqs.map((faq) => `### ${faq.question}\n\n${faq.answer}`),
    "",
    "[Ask anything else](/docs/ask-ai)",
  ].join("\n\n");
}

function renderWorkflowAutomationInsights() {
  const {
    workflowAutomationInsights,
  } = require("../components/workflow-automation/content.ts");
  return renderInsightList(workflowAutomationInsights);
}

function renderWorkflowAutomationIntegrations() {
  const {
    workflowAutomationIntegrationGroups,
  } = require("../components/workflow-automation/content.ts");
  return renderIntegrationGroups(
    "Any system, any workflow",
    "Trace n8n, Temporal, LangGraph, and no-code builders through native integrations or OpenTelemetry — nothing else in your stack changes.",
    workflowAutomationIntegrationGroups,
  );
}

function renderCodingAgentPathDial(inner) {
  const panelPattern =
    /<CodingAgentPathPanel\b([^>]*)>([\s\S]*?)<\/CodingAgentPathPanel>/g;
  const sections = [];
  if (inner.includes("<SpendByTaskMock")) {
    sections.push(CODING_AGENTS_SPEND_SUMMARY);
  }
  for (const match of inner.matchAll(panelPattern)) {
    const attrs = match[1] ?? "";
    const content = (match[2] ?? "").trim();
    const value = extractAttributeString(attrs, "value");
    const label =
      extractAttributeString(attrs, "label") ??
      (value === "hooks" ? "Via hooks" : "Via gateways");
    if (content) {
      sections.push(`### ${label}\n\n${content}`);
    }
  }
  return sections.join("\n\n");
}

function replaceFaqDetailsWithMarkdown(fileContent) {
  let sectionDepth = 1;
  let faqDepth = 0;
  const details = [];

  return splitOnCodeFences(fileContent)
    .map((segment, index) => {
      if (index % 2 !== 0) return segment;

      // Keep state across fences: an answer may contain a code example.
      return segment
        .replace(/<FaqIndex\s*\/>/g, () => `\n${renderFaqIndex()}\n`)
        .replace(
          /^(#{1,6})[ \t]+[^\n]*|<\/?FaqDetails\b[^>]*>|<\/?(?:Details|details)\b[^>]*>|<(?:Summary|summary)\b[^>]*>([\s\S]*?)<\/(?:Summary|summary)>/gm,
          (match, heading, question) => {
            if (heading) {
              // Answer subheadings must not change the next question's level.
              if (details.length === 0) sectionDepth = heading.length;
              return match;
            }
            if (match.startsWith("<FaqDetails")) {
              faqDepth++;
              return "";
            }
            if (match === "</FaqDetails>") {
              faqDepth--;
              return "\n\n[Ask another question](/docs/ask-ai)";
            }
            if (faqDepth === 0) return match;
            if (question !== undefined) {
              const id = details.at(-1);
              const level = Math.min(sectionDepth + details.length, 6);
              const title = question.trim().replace(/\s*\n\s*/g, " ");
              return `\n\n${"#".repeat(level)} ${title}${id ? ` [#${id}]` : ""}\n\n`;
            }
            if (/^<\//.test(match)) details.pop();
            else details.push(extractAttributeString(match, "id"));
            return "\n\n";
          },
        );
    })
    .join("");
}

function replaceCardGroupsWithMarkdown(fileContent) {
  return splitOnCodeFences(fileContent)
    .map((segment, index) => {
      if (index % 2 !== 0) return segment;

      return segment.replace(
        /<(Cards|TutorialCards)\b[^>]*>([\s\S]*?)<\/\1>/g,
        (fullMatch, _groupName, cardsSource) =>
          renderSelfClosingCards(cardsSource) ?? fullMatch,
      );
    })
    .join("");
}

/**
 * Finds each top-level Card, Cards.Card, or TutorialCard element's [start, end)
 * range in `cardsSource`
 * by tracking JSX nesting depth token-by-token, rather than a single regex.
 * A prior regex-only approach treated the first bare `/>` line as a Card's own
 * closing tag, which broke when a Card's `icon={...}` contained a multi-line
 * nested self-closing element (e.g. `<img .../>`) with `/>` alone on its own
 * line — the match ended at the icon's `/>`, not the Card's. Depth tracking
 * (every `<Tag` opens, every `/>` or `</Tag>` closes) handles arbitrary nesting.
 * Returns null if tags are unbalanced (should not happen for valid JSX).
 */
function findTopLevelCardRanges(cardsSource) {
  const tokenPattern = /<\/[A-Za-z][\w.]*>|\/>|<[A-Za-z][\w.]*/g;
  const ranges = [];
  let depth = 0;
  let cardStart = null;
  for (const match of cardsSource.matchAll(tokenPattern)) {
    const token = match[0];
    const isClosing = token === "/>" || token.startsWith("</");
    if (isClosing) {
      depth--;
      if (depth < 0) return null;
      if (depth === 0 && cardStart !== null) {
        ranges.push([cardStart, match.index + token.length]);
        cardStart = null;
      }
    } else {
      const tagName = token.slice(1);
      if (
        depth === 0 &&
        ["Card", "Cards.Card", "TutorialCard"].includes(tagName)
      ) {
        cardStart = match.index;
      }
      depth++;
    }
  }
  return depth === 0 ? ranges : null;
}

function renderSelfClosingCards(cardsSource) {
  const ranges = findTopLevelCardRanges(cardsSource);
  if (!ranges || ranges.length === 0) return null;

  const cardTagCount = (
    cardsSource.match(/<(?:Card|Cards\.Card|TutorialCard)\b/g) ?? []
  ).length;
  // Partial matches silently drop unsupported siblings; only convert complete groups.
  if (ranges.length !== cardTagCount) return null;

  let cursor = 0;
  for (const [start, end] of ranges) {
    if (cardsSource.slice(cursor, start).trim()) return null;
    cursor = end;
  }
  if (cardsSource.slice(cursor).trim()) return null;

  const lines = [];
  for (const [start, end] of ranges) {
    const attributes = cardsSource.slice(start, end);
    const title = extractAttributeString(attributes, "title");
    const href = extractAttributeString(attributes, "href");
    const description = extractAttributeString(attributes, "description");
    const source = extractAttributeString(attributes, "source");

    if (!title) return null;

    const renderedTitle = href ? `[${title}](${href})` : `**${title}**`;
    const sourceSuffix = source ? ` (${source})` : "";
    lines.push(
      `- ${renderedTitle}${description ? `: ${description}` : ""}${sourceSuffix}`,
    );
  }

  return `\n${lines.join("\n")}\n`;
}

function renderPartnerProfiles() {
  const lines = [];

  for (const profile of langfusePartnerProfiles) {
    lines.push(
      `### [${profile.name}](${profile.url})`,
      "",
      `**Regions:** ${profile.regions.join(", ")}`,
      "",
      profile.summary,
      "",
      "**Capabilities:**",
      "",
      ...profile.capabilities.map((capability) => `- ${capability}`),
      "",
    );
  }

  return lines.join("\n").trimEnd();
}

/**
 * Splits content on fenced code blocks; even indices are outside fences.
 * Keeps export handling away from code samples that merely show
 * `export const … = […]` (see PR #3436 review).
 */
function splitOnCodeFences(content) {
  return content.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/);
}

function extractExportedResourceArrays(fileContent) {
  const arrays = {};
  for (const [index, segment] of splitOnCodeFences(fileContent).entries()) {
    if (index % 2 !== 0) continue;
    for (const match of segment.matchAll(
      /export const (\w+) = (\[[\s\S]*?\]);/g,
    )) {
      const resources = tryParseResourceArray(match[2]);
      if (resources && resources.length > 0) {
        arrays[match[1]] = resources;
      }
    }
  }
  return arrays;
}

function stripResourceArrayExports(fileContent, arrayNames) {
  if (arrayNames.length === 0) {
    return fileContent;
  }
  const pattern = new RegExp(
    `export const (?:${arrayNames.join("|")}) = \\[[\\s\\S]*?\\];\\n*`,
    "g",
  );
  return splitOnCodeFences(fileContent)
    .map((segment, index) =>
      index % 2 === 0 ? segment.replace(pattern, "") : segment,
    )
    .join("");
}

function tryParseResourceArray(arraySource) {
  try {
    return parseResourceArray(arraySource);
  } catch {
    return null;
  }
}

function parseResourceArray(arraySource) {
  return [...arraySource.matchAll(/\{([\s\S]*?)\}/g)].map(
    ([, resourceSource]) => {
      const title = extractObjectString(resourceSource, "title");
      const url = extractObjectString(resourceSource, "url");

      if (!title || !url) {
        throw new Error("Resource entries require string title and url values");
      }

      return {
        id: extractObjectString(resourceSource, "id"),
        title,
        url,
      };
    },
  );
}

function renderRef(attributes, exportedResourceArrays) {
  const id = extractAttributeString(attributes, "id");
  const refsMatch = attributes.match(/\brefs=\{(\w+)\}/);
  const refs = refsMatch ? exportedResourceArrays[refsMatch[1]] : undefined;

  if (!id || !refs) {
    throw new Error(
      "Ref requires an id and a refs identifier exported from the page",
    );
  }

  const index = refs.findIndex((resource) => resource.id === id);
  if (index === -1) {
    throw new Error(`Ref id "${id}" is not present in its refs array`);
  }

  return `[${index + 1}]`;
}

function renderFurtherReading(attributes, exportedResourceArrays) {
  let resources;
  const literalMatch = attributes.match(/\bresources=\{(\[[\s\S]*?\])\}/);
  if (literalMatch) {
    resources = parseResourceArray(literalMatch[1]);
  } else {
    const identifierMatch = attributes.match(/\bresources=\{(\w+)\}/);
    resources = identifierMatch
      ? exportedResourceArrays[identifierMatch[1]]
      : undefined;
  }

  if (!resources) {
    throw new Error("FurtherReading is missing a resources array");
  }

  if (resources.length === 0) {
    throw new Error("FurtherReading resources array is empty");
  }

  const numbered = /(?:^|\s)numbered(?:\s|=|$)/.test(attributes);
  if (numbered) {
    return resources
      .map(
        (resource, index) =>
          `${index + 1}. [${resource.title}](${resource.url})`,
      )
      .join("\n");
  }

  const lines = ["Further reading:"];
  for (const resource of resources) {
    lines.push(`- [${resource.title}](${resource.url})`);
  }
  return lines.join("\n");
}

function renderJudgePromptExample() {
  return [
    "```text",
    "# 1. Context",
    "You evaluate replies from an apartment-leasing assistant. The assistant",
    "answers using the property information provided in its context. It has",
    "no availability calendar and cannot schedule tours itself.",
    "",
    "# 2. One precise criterion, including what to ignore",
    "Criterion: the reply must only state facts present in the provided",
    "context. A reply that invents specifics (times, prices, availability)",
    "fails, even if it sounds helpful. Ignore style and formatting.",
    "",
    "# 3. Labeled examples with their reasons",
    "Example (fail):",
    'User: "Do you have a 2-bed available for July 1?"',
    'Reply: "Yes! I have a 2-bed ready for you, tour at 2pm works."',
    'Reasoning: the context contains no tour time. "2pm" is invented.',
    "Verdict: fail",
    "",
    "Example (pass):",
    'User: "What\'s the pet policy?"',
    'Reply: "Cats and dogs under 40 lbs are welcome with a $300 deposit."',
    "Reasoning: every fact (cats and dogs, 40 lbs, $300) is in the context.",
    "Verdict: pass",
    "",
    "# 4. Reasoning first, verdict last",
    "Evaluate the reply below. Write your reasoning first, then output exactly",
    "# 5. A way out",
    "one of: pass, fail, unknown.",
    "```",
  ].join("\n");
}

function renderCredibilitySentence(attributes = "") {
  const companies = formatCompanyCount();
  const stars = Number(GITHUB_STARS).toLocaleString("en-US");
  const sdkInstalls = formatSdkInstallsPerMonth();
  const dockerMillions = (DOCKER_PULLS / 1_000_000).toFixed(0);
  const styleMatch = attributes.match(/\bstyle=["'](list|paragraph)["']/);
  const style = styleMatch ? styleMatch[1] : "paragraph";
  const claim =
    "Langfuse is the [most widely adopted open-source LLM engineering platform](/adoption)";

  if (style === "list") {
    return `${claim}:

- Used by **${companies}** companies
- **${stars}** GitHub stars
- **${sdkInstalls}** SDK installs per month
- **${dockerMillions}M+** Docker pulls
- Trusted by **${FORTUNE_50_COMPANIES} of the Fortune 50** and **${FORTUNE_500_COMPANIES} of the Fortune 500**`;
  }

  return `${claim}, used by **${companies} companies**, with **${stars} GitHub stars**, **${sdkInstalls} SDK installs per month**, and **${dockerMillions}M+ Docker pulls**. Trusted by **${FORTUNE_50_COMPANIES} of the Fortune 50** and **${FORTUNE_500_COMPANIES} of the Fortune 500** companies.`;
}

// The Hex iframe has no Markdown equivalent, so link Markdown readers
// to the public dashboard.
function renderHexDashboard() {
  return "[View the Langfuse public metrics dashboard](https://app.hex.tech/clickhouse-analytics/app/0349rZiOtG8QDXATQrRCSI/latest).";
}

const GOOGLE_EMBED_APPS = {
  docs: "Google Docs",
  slides: "Google Slides",
  sheets: "Google Sheets",
};

function renderGoogleEmbed(attributes) {
  const provider = extractAttributeString(attributes, "provider");
  const title = extractAttributeString(attributes, "title");
  const externalUrl = extractAttributeString(attributes, "externalUrl");
  if (!GOOGLE_EMBED_APPS[provider] || !title || !externalUrl) {
    throw new Error(
      "GoogleEmbed needs provider (docs, slides, or sheets), title, and externalUrl",
    );
  }
  return `[${title} (${GOOGLE_EMBED_APPS[provider]})](${externalUrl})`;
}

function renderImpactChart(attributes) {
  const itemsMatch = attributes.match(/\bitems=\{(\[[\s\S]*\])\}/);
  if (!itemsMatch) {
    throw new Error("ImpactChart is missing an items array");
  }

  const items = parseImpactChartItems(itemsMatch[1]);
  if (items.length === 0) {
    throw new Error("ImpactChart items array is empty");
  }

  const lines = [];
  for (const item of items) {
    lines.push(`**${item.area}**`, "", item.impact, "");
    if (item.learnMore.length > 0) {
      for (const link of item.learnMore) {
        lines.push(`- [${link.title}](${link.href})`);
      }
      lines.push("");
    }
  }

  return lines.join("\n").trimEnd();
}

function parseImpactChartItems(arraySource) {
  return extractTopLevelObjectSources(arraySource).map((itemSource) => {
    const area = extractObjectString(itemSource, "area");
    const impact = extractObjectString(itemSource, "impact");

    if (!area || !impact) {
      throw new Error(
        "ImpactChart items require string area and impact values",
      );
    }

    const learnMore = extractImpactChartLearnMore(itemSource);
    return { area, impact, learnMore };
  });
}

function extractImpactChartLearnMore(itemSource) {
  const match = itemSource.match(/\blearnMore\s*:\s*\[([\s\S]*?)\]/);
  if (!match) return [];

  return extractTopLevelObjectSources(match[1]).map((linkSource) => {
    const title = extractObjectString(linkSource, "title");
    const href = extractObjectString(linkSource, "href");
    if (!title || !href) {
      throw new Error(
        "ImpactChart learnMore entries require string title and href values",
      );
    }
    return { title, href };
  });
}

function extractTopLevelObjectSources(source) {
  const objects = [];
  let depth = 0;
  let start = null;
  let inString = false;
  let escaping = false;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];

    if (inString) {
      if (escaping) {
        escaping = false;
      } else if (ch === "\\") {
        escaping = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === "{") {
      if (depth === 0) start = i + 1;
      depth++;
      continue;
    }

    if (ch === "}") {
      depth--;
      if (depth < 0) {
        throw new Error("ImpactChart items array has unbalanced braces");
      }
      if (depth === 0 && start !== null) {
        objects.push(source.slice(start, i));
        start = null;
      }
    }
  }

  if (depth !== 0) {
    throw new Error("ImpactChart items array has unbalanced braces");
  }

  return objects;
}

// Inline JSX (components/V4CutoverDate.tsx) renders <strong>/<code>; mirror
// it as plain text so Markdown readers still see the date, not a blank.
function renderV4CutoverDate() {
  return `${V4_CUTOVER_DATE_LONG} (${V4_CUTOVER_DATE_ISO})`;
}

function renderJudgePromptExampleJa() {
  return [
    "```text",
    "# 1. コンテキスト",
    "あなたは賃貸物件アシスタントの返答を評価します。このアシスタントは、",
    "コンテキストとして渡された物件情報をもとに回答します。空室状況の",
    "カレンダーは持たず、内見の予約を自分で入れることもできません。",
    "",
    "# 2. 明確な基準を1つだけ（無視するものも明示する）",
    "基準: 返答は、渡されたコンテキストにある事実だけを述べること。具体的な",
    "情報 (時刻、価格、空室状況) を作り出している返答は、たとえ親切に見えても",
    "不合格とする。文体や書式は評価しない。",
    "",
    "# 3. 理由付きのラベル付きの例",
    "例 (不合格):",
    "ユーザー: 「7月1日から入居できる2ベッドルームはありますか?」",
    "返答: 「はい、2ベッドルームをご用意できます。内見は14時でいかがでしょうか。」",
    "理由: コンテキストに内見の時刻は含まれていない。「14時」は作り出された情報。",
    "判定: fail",
    "",
    "例 (合格):",
    "ユーザー: 「ペットの規約はどうなっていますか?」",
    "返答: 「40 lbs 以下の犬猫は、デポジット $300 でご入居いただけます。」",
    "理由: 述べられている事実 (犬猫、40 lbs、$300) はすべてコンテキストにある。",
    "判定: pass",
    "",
    "# 4. 理由が先、判定が後",
    "以下の返答を評価してください。まず理由を書き、最後に次のいずれか 1 つだけを",
    "出力してください:",
    "# 5. 逃げ道を用意",
    "pass、fail、unknown。",
    "```",
  ].join("\n");
}

// The email sign-up form has no Markdown equivalent, so point Markdown
// readers to the page where they can subscribe.
function renderProductUpdateSignup(attributes) {
  const list = extractAttributeString(attributes, "list");
  if (list === "oss")
    return "Subscribe to the Langfuse OSS newsletter at https://langfuse.com/self-hosting/oss-newsletter.";
  if (list === "gateway")
    return "Subscribe to Langfuse AI Gateway updates at https://langfuse.com/docs/gateway/overview.";
  return "Subscribe to the Langfuse product update newsletter at https://langfuse.com/changelog.";
}

function renderSignupCta(attributes = "") {
  const message =
    extractAttributeString(attributes, "message") || "Start with Langfuse";
  const actionLabel =
    extractAttributeString(attributes, "actionLabel") || "Sign up";
  const href = extractAttributeString(attributes, "href") || "/cloud";
  return `**${message}** [${actionLabel}](${href})`;
}

function renderVersionTimeline(attributes) {
  const cloudOnly = /\bdeployments=\{\["cloud"\]\}/.test(attributes);
  const lines = [
    `- [Langfuse Cloud](/changelog/2026-08-17-langfuse-v4): v4 only since ${V4_CUTOVER_DATE_LONG}. Legacy APIs, features, and ingestion were removed that day.`,
  ];

  if (!cloudOnly) {
    lines.push(
      "- [Self-hosted Langfuse](/self-hosting/upgrade/upgrade-guides/upgrade-v3-to-v4): v4 has been generally available since July 29, 2026. Langfuse v3 receives security patches through January 2027.",
    );
  }

  return lines.join("\n");
}

function renderVersioningDiagram() {
  return `| Object | Version 1 | Change | Version 2 |
| --- | --- | --- | --- |
| Prompt | \`prompt.txt\` | Change to \`prompt.txt\` | \`prompt.txt\` (+4, −2) |
| Skill | \`SKILL.md\`, \`references/reference-1.md\`, \`references/reference-2.md\` | Change to \`references/reference-1.md\` | \`SKILL.md\`, \`references/reference-1.md\` (+18, −7), \`references/reference-2.md\` |`;
}

function renderManualGuideCallout(attributes, isJapanese) {
  const href = extractAttributeString(attributes, "href");
  const topic = extractAttributeString(attributes, "topic");
  const lede = extractAttributeString(attributes, "lede");

  if (!href || !topic) {
    throw new Error("ManualGuideCallout requires string href and topic values");
  }

  const label = isJapanese ? "ガイド" : "Guide";
  const lines = [`> **${label}: [${topic}](${href})**`];
  if (lede) {
    lines.push(">", `> ${lede}`);
  }
  return lines.join("\n");
}

function renderManualGuideList(attributes) {
  const title = extractAttributeString(attributes, "title") ?? "Guides";
  const guidesMatch = attributes.match(/\bguides=\{\[([\s\S]*?)\]\}/);
  if (!guidesMatch) {
    throw new Error("ManualGuideList is missing a guides array");
  }

  const guides = [...guidesMatch[1].matchAll(/\{([\s\S]*?)\}/g)].map(
    ([, guideSource]) => {
      const href = extractObjectString(guideSource, "href");
      const topic = extractObjectString(guideSource, "topic");
      const lede = extractObjectString(guideSource, "lede");

      if (!href || !topic) {
        throw new Error(
          "ManualGuideList guides require string href and topic values",
        );
      }

      return { href, topic, lede };
    },
  );

  if (guides.length === 0) {
    throw new Error("ManualGuideList guides array is empty");
  }

  const lines = [`## ${title}`, ""];
  for (const guide of guides) {
    lines.push(
      `- [${guide.topic}](${guide.href})${guide.lede ? ` — ${guide.lede}` : ""}`,
    );
  }
  return lines.join("\n");
}

function extractObjectString(source, property) {
  return extractQuotedValue(
    source,
    new RegExp(`\\b${property}:\\s*"((?:\\\\.|[^"\\\\])*)"`),
  );
}

function extractAttributeString(source, attribute) {
  return extractQuotedValue(
    source,
    new RegExp(`\\b${attribute}="((?:\\\\.|[^"\\\\])*)"`),
  );
}

function extractQuotedValue(source, pattern) {
  const match = source.match(pattern);
  return match ? JSON.parse(`"${match[1]}"`) : null;
}

function renderGlossary() {
  const sortedTerms = TERMS.toSorted((a, b) => a.term.localeCompare(b.term));
  let currentLetter = "";
  const lines = [];

  for (const term of sortedTerms) {
    const letter = term.term[0].toUpperCase();
    if (letter !== currentLetter) {
      currentLetter = letter;
      lines.push(`## ${letter}`, "");
    }

    lines.push(`### ${term.term} [#${term.id}]`, "");
    if (term.synonyms?.length) {
      lines.push(`Also known as: ${term.synonyms.join(", ")}`, "");
    }
    lines.push(term.definition, "");
    if (term.categories?.length) {
      lines.push(
        `Categories: ${term.categories
          .map((category) => CATEGORIES[category]?.label ?? category)
          .join(", ")}`,
        "",
      );
    }
    if (term.relatedTerms?.length) {
      lines.push(`Related: ${term.relatedTerms.join(", ")}`, "");
    }
    if (term.link) {
      lines.push(`[Learn more](${term.link})`, "");
    }
  }

  return lines.join("\n");
}

/**
 * Replaces self-closing components whose props contain nested JSX.
 *
 * The lazy `([\s\S]*?)\/>` pattern used for simpler components stops at the
 * first `/>`, which truncates props like EvaluatorBlock's
 * `details: (<>…<br />…</>)`. Scan for the closing `/>` at nesting depth zero
 * instead, skipping over strings and template literals.
 */
function replaceSelfClosingComponents(content, componentNames, render) {
  const namePattern = new RegExp(
    "<(" + componentNames.join("|") + ")(?=[\\s/>])",
    "g",
  );
  let result = "";
  let cursor = 0;
  let match;

  while ((match = namePattern.exec(content)) !== null) {
    const start = match.index;
    if (start < cursor) continue;
    const attrsStart = start + match[0].length;
    const end = findSelfClosingEnd(content, attrsStart);
    if (end === -1) continue;

    result += content.slice(cursor, start);
    result += "\n" + render(match[1], content.slice(attrsStart, end)) + "\n";
    cursor = end + 2;
    namePattern.lastIndex = cursor;
  }

  return result + content.slice(cursor);
}

/** Index of the `/>` that closes a tag whose attributes start at `from`. */
function findSelfClosingEnd(source, from) {
  let depth = 0;
  let quote = null;

  for (let i = from; i < source.length - 1; i++) {
    const ch = source[i];

    if (quote) {
      if (ch === "\\") {
        i++;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }

    // Only " and ` delimit strings here. Apostrophes are common in JSX prose
    // ("don't exist") and treating them as quotes would swallow the rest of
    // the file; these props use double quotes and template literals.
    if (ch === '"' || ch === "`") {
      quote = ch;
      continue;
    }

    if (ch === "{" || ch === "(" || ch === "[") {
      depth++;
      continue;
    }

    if (ch === "}" || ch === ")" || ch === "]") {
      depth--;
      continue;
    }

    if (depth === 0 && ch === "/" && source[i + 1] === ">") {
      return i;
    }
  }

  return -1;
}

/**
 * Splits `{...}, {...}` into per-object sources, tracking ", ' and ` strings.
 *
 * extractTopLevelObjectSources only recognises double quotes, so a value like
 * `preview: '"Play something calmer."'` flips its string state on the inner
 * quote and corrupts the brace depth. Used for props that contain no JSX
 * (TraceViewDiagram rows, DatasetBlock datasets); EvaluatorBlock keeps the
 * shared helper because its `details` JSX contains prose apostrophes.
 */
function splitObjectSourcesStrict(source) {
  const objects = [];
  let depth = 0;
  let start = null;
  let quote = null;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];

    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }

    if (ch === "{") {
      if (depth === 0) start = i + 1;
      depth++;
      continue;
    }

    if (ch === "}") {
      depth--;
      if (depth === 0 && start !== null) {
        objects.push(source.slice(start, i));
        start = null;
      }
    }
  }

  return objects;
}

/** Reads `prop: "..."` or `prop: '...'` from an object literal source. */
function extractObjectStringAnyQuote(source, property) {
  const double = source.match(
    new RegExp("\\b" + property + ':\\s*"((?:\\\\.|[^"\\\\])*)"'),
  );
  if (double) return JSON.parse('"' + double[1] + '"');
  const single = source.match(
    new RegExp("\\b" + property + ":\\s*'((?:\\\\.|[^'\\\\])*)'"),
  );
  if (single) return single[1].replace(/\\(.)/g, "$1");
  return null;
}

/**
 * Converts the small JSX subset used in Academy component props to Markdown.
 *
 * Academy `check` / `details` nodes only ever use <code> and <a href>, plus
 * {" "} spacers, so a full JSX parser is not needed — but the text must not be
 * dropped, which is exactly the content loss this file exists to prevent.
 */
function jsxToPlainText(jsx) {
  let text = jsx
    .replace(/^\s*<>\s*/, "")
    .replace(/\s*<\/>\s*$/, "")
    .replace(/\{"\s*"\}/g, " ")
    .replace(/\{`([^`]*)`\}/g, "$1")
    .replace(
      /<code>([\s\S]*?)<\/code>/g,
      (_, inner) => "`" + inner.trim() + "`",
    )
    .replace(
      /<a\s+href="([^"]*)"\s*>([\s\S]*?)<\/a>/g,
      (_, href, text) =>
        "[" + text.trim().replace(/\s+/g, " ") + "](" + href + ")",
    )
    .replace(/<br\s*\/?>/g, " ");

  // Strip any remaining tags repeatedly rather than in a single pass. A
  // one-shot replace is incomplete sanitization: removing the inner tag of
  // `<<span>span>` leaves a working `<span>` behind. Loop until stable, the
  // same approach stripMdxForPlainMarkdown uses.
  let previous;
  do {
    previous = text;
    text = text.replace(/<\/?[A-Za-z][A-Za-z0-9]*(?:\s[^>]*)?\/?>/g, "");
  } while (text !== previous);

  return text
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:])/g, "$1")
    .trim();
}

/** Reads `prop: ( <>…</> )` and returns it as Markdown text. */
function extractObjectJsxText(source, property) {
  const start = source.search(new RegExp("\\b" + property + ":\\s*\\("));
  if (start === -1) return null;
  const open = source.indexOf("(", start);
  let depth = 0;
  let quote = null;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
      continue;
    }
    // Apostrophes appear in JSX prose, so only " and ` delimit strings.
    if (ch === '"' || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth === 0) {
        const text = jsxToPlainText(source.slice(open + 1, i));
        return text || null;
      }
    }
  }
  return null;
}

/**
 * Reads a prop that may be a quoted string or a JSX node. React-node props
 * such as EvaluatorBlock's `check` and `details` are authored either way.
 */
function extractObjectNodeText(source, property) {
  return (
    extractObjectStringAnyQuote(source, property) ??
    extractObjectJsxText(source, property)
  );
}

/** Reads `prop: ["a", "b"]` as an array of strings. */
function extractObjectStringArray(source, property) {
  const match = source.match(
    new RegExp("\\b" + property + ":\\s*\\[([^\\]]*)\\]"),
  );
  if (!match) return [];
  return [...match[1].matchAll(/"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'/g)]
    .map((m) => (m[1] !== undefined ? JSON.parse('"' + m[1] + '"') : m[2]))
    .filter(Boolean);
}

/** Escapes a value for use inside a Markdown table cell. */
function escapeTableCell(value) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ");
}

/**
 * Keeps the walkthrough video available to Markdown consumers. The docs
 * link is omitted on /watch-demo because the self-serve list already has it.
 */
function renderWatchWalkthroughs({ includeDocsLink = true } = {}) {
  const lines = [
    "### " + WALKTHROUGH_VIDEO.title,
    "",
    WALKTHROUGH_VIDEO.description,
    "",
    "Watch the walkthrough: https://www.youtube.com/watch?v=" +
      WALKTHROUGH_VIDEO.videoId,
  ];

  if (includeDocsLink) {
    lines.push(
      "",
      "[" +
        WALKTHROUGH_VIDEO.docs.title +
        "](" +
        WALKTHROUGH_VIDEO.docs.href +
        ")",
    );
  }

  return lines.join("\n");
}

/**
 * `<Demo page="..." />` is the whole body of /watch-demo and /talk-to-us, so
 * without this the plain-Markdown build of both routes is frontmatter only.
 * Mirrors components/watchOrBookDemo/index.tsx; the contact form on
 * /talk-to-us has no Markdown equivalent and is linked instead.
 */
function renderDemo(attributes) {
  const page = extractAttributeString(attributes, "page") ?? "talk-to-us";

  if (page === "watch-demo") {
    return [
      "## See Langfuse in action",
      "",
      "Watch a walkthrough to see how Langfuse helps you build better LLM applications.",
      "",
      renderWatchWalkthroughs({ includeDocsLink: false }),
      "",
      "## Self-serve resources",
      "",
      "Everything you need to get started:",
      "",
      ...SELF_SERVE_LINKS.map(
        (link) => "- [" + link.label + "](" + link.href + ")",
      ),
      "",
      "Questions? [Ask AI](/ask-ai) or [reach out to us](/support).",
    ].join("\n");
  }

  return [
    "## Talk to a human",
    "",
    "Get all of Langfuse's core features plus enterprise capabilities to suit your business and workflow:",
    "",
    ...TALK_TO_US_BENEFITS.map((benefit) => "- " + benefit),
    "",
    "Langfuse is the most widely adopted AI Engineering platform with **" +
      GITHUB_STARS.toLocaleString("en-US") +
      " GitHub stars**, **" +
      formatSdkInstallsPerMonth() +
      " SDK installs per month**, and **" +
      (DOCKER_PULLS / 1_000_000).toFixed(0) +
      "M+ Docker pulls**.",
    "",
    "[Contact us via the form on this page](/talk-to-us) to get a demo, volume pricing, or answers on security and compliance.",
  ].join("\n");
}

const ACADEMY_COMPONENT_RENDERERS = {
  AgentPromptCallout: renderAgentPromptCallout,
  CostPriceVsQualityDiagram: renderCostPriceVsQualityDiagram,
  CostSpecializedModelDiagram: renderCostSpecializedModelDiagram,
  CostPerStepDiagram: renderCostPerStepDiagram,
  CostOptimizationLoopDiagram: renderCostOptimizationLoopDiagram,
  CostCachingVsPruningDiagram: renderCostCachingVsPruningDiagram,
  CostSubAgentsDiagram: renderCostSubAgentsDiagram,
  MonitoringVsReportingDiagram: renderMonitoringVsReportingDiagram,
  ReportStructureDiagram: renderReportStructureDiagram,
  ReportingLevelsDiagram: renderReportingLevelsDiagram,
  SharedEvidenceViewsDiagram: renderSharedEvidenceViewsDiagram,
  SegmentationDrilldownDiagram: renderSegmentationDrilldownDiagram,
  WeeklyReportTemplateChart: renderWeeklyReportTemplateChart,
  ExecReportTemplateChart: renderExecReportTemplateChart,
  InternalReportTemplateChart: renderInternalReportTemplateChart,
  MetricDefinitionExampleDiagram: renderMetricDefinitionExampleDiagram,
  WatchWalkthroughs: renderWatchWalkthroughs,
  Demo: renderDemo,
  EvaluatorBlock: renderEvaluatorBlock,
  DatasetBlock: renderDatasetBlock,
  TraceViewDiagram: renderTraceViewDiagram,
  AnnotatedLoop: renderAnnotatedLoop,
  ImagePlaceholder: renderImagePlaceholder,
};

function renderImagePlaceholder(attributes) {
  const label = extractAttributeString(attributes, "label");
  return label ? `_Image placeholder: ${label}_` : "";
}

// The three cost optimization figures (components/academy/CostPriceQualityDiagram.tsx
// and CostPerStepDiagram.tsx) carry labels and numbers that are not in the
// surrounding prose, so mirror them as text. Keep in sync with those components.
function renderCostPriceVsQualityDiagram() {
  return [
    "Figure: output quality against model price. Quality rises steeply with price and then flattens into a plateau.",
    "",
    "- You start here: an expensive model at the right end of the plateau.",
    "- You try cheaper models until you are here: the left end of the plateau, just before quality drops.",
  ].join("\n");
}

function renderCostSpecializedModelDiagram() {
  return [
    renderCostPriceVsQualityDiagram(),
    "- Can you get here by training a smaller, specialized model? A point far to the left of the plateau, at the same quality, that no general model reaches.",
  ].join("\n");
}

function renderCostOptimizationLoopDiagram() {
  return [
    "The cost optimization loop:",
    "",
    "1. [trace](/academy/tracing) cost and tokens on your LLM calls",
    "2. [monitor](/academy/monitoring) cost and tokens per feature, over time",
    "3. have [datasets](/academy/datasets) that are representative of the real world",
    "4. try cost improvements and run against datasets",
    "5. [evaluate](/academy/evaluate) cost and output quality",
    "",
    "Cost down and quality still good? Deploy the cost improvement, then start again from the top.",
  ].join("\n");
}

function renderCostCachingVsPruningDiagram() {
  return [
    "Figure: caching versus pruning, shown as the context of three LLM calls in a row.",
    "",
    "- Caching: every call still reads the full context, but from the second call on the shared prefix is served as cheaper cached tokens. Only the new part of each call is uncached.",
    "- Pruning: the context of each call is made smaller, so there are fewer tokens to read at all.",
  ].join("\n");
}

function renderCostSubAgentsDiagram() {
  return [
    "Figure: the same two tasks handled without and with sub-agents.",
    "",
    "- Without sub-agents: one agent carries the growing context of task A and task B through every LLM call.",
    "- With sub-agents: the main agent hands task A and task B to sub-agents that start from a small context, so the large context is never re-read.",
  ].join("\n");
}

function renderCostPerStepDiagram() {
  return [
    "Figure: cost per LLM call for one agent task, and two ways to bring the total down.",
    "",
    "| LLM call | Baseline | 20% cheaper model with same behavior | Eliminate steps 2 and 3 |",
    "| --- | --- | --- | --- |",
    "| 1 | 5 | 4 | 5 |",
    "| 2 | 7 | 5.6 | removed |",
    "| 3 | 10 | 8 | removed |",
    "| 4 | 15 | 12 | 15 |",
    "| 5 | 20 | 16 | 20 |",
    "| Total | 57 | 45.6 | 40 |",
  ].join("\n");
}

function renderMonitoringVsReportingDiagram() {
  return [
    "Figure: monitoring loops back inward into your data so people can (decide to) look inward, while reporting communicates outward to stakeholders.",
  ].join("\n");
}

function renderReportStructureDiagram() {
  return [
    "Figure: a good report alternates written interpretation of numbers above the numbers and charts themselves.",
    "",
    "1. Interpretation of numbers",
    "2. Numbers",
    "3. Interpretation of numbers",
    "4. Numbers",
  ].join("\n");
}

function renderReportingLevelsDiagram() {
  return [
    "Figure: four levels a report can speak at, from Activity to Impact:",
    "",
    "- **Activity**: Sessions, tokens, tool calls",
    "- **Output**: Replies sent, drafts, PRs opened",
    "- **Outcome** (Decision-grade): Solved & no reopen, PR merged & kept, flag acted on",
    "- **Impact** (Decision-grade): Cost per outcome, turnaround time, capacity, risk",
  ].join("\n");
}

function renderSharedEvidenceViewsDiagram() {
  return [
    "Figure: underlying data (source of truth) feeding tailored reports for builders, product, executives, and risk & audit.",
  ].join("\n");
}

function renderSegmentationDrilldownDiagram() {
  return [
    "Figure: an 82% overall average hides where to act until segmented by request type:",
    "",
    "- All requests (overall average): 82%",
    "- Password resets: 96%",
    "- Order tracking: 86%",
    "- Billing & refunds: 41%",
  ].join("\n");
}

function renderWeeklyReportTemplateChart() {
  return [
    "Figure: weekly builder & product report charts:",
    "",
    "- **Resolution sits just under 85% bar** (solved rate vs. user drop-off, W1-W4): solved rate 76%, 79%, 82%, 83% (against 85% rollout target); user drop-off 5%, 5%, 4%, 4%.",
    "- **Billing & refunds pull down the total** (solved rate by topic this week): password resets 95%, order tracking 88%, billing & refunds 41%.",
  ].join("\n");
}

function renderExecReportTemplateChart() {
  return [
    "Figure: monthly executive summary charts:",
    "",
    "- **Agent absorbed Q2 ticket growth** (monthly tickets handled): Jan (12k human, 3k agent), Feb (12k human, 6k agent), Mar (11k human, 10k agent), Apr (11k human, 13k agent).",
    "- **All-in cost per solved ticket down ~70%** (manual baseline vs. agent, including model compute + human review on escalations): before (manual) $4.90 vs. with agent $1.40.",
  ].join("\n");
}

function renderInternalReportTemplateChart() {
  return [
    "Figure: internal PR review bot charts:",
    "",
    "- **Fewer comments, higher fix rate** (W1-W4, muted style nits after W2): comments posted 410, 390, 220, 210; fix rate 50%, 52%, 76%, 79%.",
    "- **'Not useful' clicks back under 10% limit** (developer noise rate vs. 10% auto-pause limit, W1-W4): 13%, 14%, 7%, 6%.",
  ].join("\n");
}

function renderMetricDefinitionExampleDiagram() {
  return [
    "Figure: example chart applying the reporting best practices:",
    "",
    "**Billing & refunds is the only topic below our 85% resolution target**",
    "",
    "- Password resets: 94% (1,420)",
    "- Order tracking: 88% (1,180)",
    "- Shipping updates: 86% (890)",
    "- Billing & refunds: 41% (340)",
    "",
    "_Resolved = solved by the agent with no customer reopen within 7 days (past 30 days, n = 3,830)_",
  ].join("\n");
}

function replaceSideBySide(fileContent) {
  return fileContent.replace(
    /<SideBySide\b([^>]*)>([\s\S]*?)<\/SideBySide>/g,
    (_, attributes, body) => {
      const leftTitle =
        extractAttributeString(attributes, "leftTitle") || "Tired";
      const rightTitle =
        extractAttributeString(attributes, "rightTitle") || "Wired";
      const columns = Array.from(
        body.matchAll(/<Column\b[^>]*>([\s\S]*?)<\/Column>/g),
        (match) => match[1].trim(),
      );
      const sections = [];
      if (columns[0]) sections.push(`**${leftTitle}**\n\n${columns[0]}`);
      if (columns[1]) sections.push(`**${rightTitle}**\n\n${columns[1]}`);
      return `\n${sections.join("\n\n")}\n`;
    },
  );
}

function replaceAcademyComponents(fileContent) {
  const withSideBySide = replaceSideBySide(fileContent);
  const names = Object.keys(ACADEMY_COMPONENT_RENDERERS).flatMap((name) => [
    name + "Ja",
    name,
  ]);
  return replaceSelfClosingComponents(
    withSideBySide,
    names,
    (componentName, attributes) => {
      const isJapanese = componentName.endsWith("Ja");
      const base = isJapanese ? componentName.slice(0, -2) : componentName;
      return ACADEMY_COMPONENT_RENDERERS[base](attributes, isJapanese);
    },
  );
}

// ---------------------------------------------------------------------------
// Academy components
//
// These carry the substance of the Academy example pages: the actual evaluator
// definitions, dataset items, trace structures and loop annotations. Without a
// renderer here, stripMdxForPlainMarkdown deletes them outright, so the
// published .md kept the headings and lost the detail underneath them.
//
// Purely decorative Academy components (OnlineLoop, OfflineLoop,
// DjProductScreens, RagTraceViewDiagram, TracingHierarchyDiagram,
// DatasetDesignLoopDiagram) carry nothing that is not already in the
// surrounding prose and stay stripped on purpose.
// ---------------------------------------------------------------------------

/** Reads attr={`...`} template-literal props. */
function extractAttributeTemplate(source, attribute) {
  const match = source.match(
    new RegExp("\\b" + attribute + "=\\{`([\\s\\S]*?)`\\}"),
  );
  return match ? match[1] : null;
}

/** Reads prop={[ ... ]} and returns the raw array body. */
function extractArrayPropSource(attributes, propName, componentName) {
  const match = attributes.match(
    new RegExp("\\b" + propName + "=\\{\\[([\\s\\S]*)\\]\\}"),
  );
  if (!match) {
    throw new Error(componentName + " is missing a " + propName + " array");
  }
  return match[1];
}

/** Reads prop={[ ... ]} and returns the source of each top-level object. */
function extractObjectArraySources(attributes, propName, componentName) {
  const match = attributes.match(
    new RegExp("\\b" + propName + "=\\{\\[([\\s\\S]*)\\]\\}"),
  );
  if (!match) {
    throw new Error(componentName + " is missing a " + propName + " array");
  }
  return extractTopLevelObjectSources(match[1]);
}

function renderAgentPromptCallout(attributes, isJapanese) {
  const prompt = extractAttributeTemplate(attributes, "prompt");
  if (!prompt) {
    throw new Error("AgentPromptCallout requires a prompt template literal");
  }
  // Both default in the component (AgentPromptCallout.tsx); no Academy page
  // sets either today, so the heading falls back to the ribbon alone rather
  // than repeating two near-identical labels.
  const ribbon =
    extractAttributeString(attributes, "ribbon") ??
    (isJapanese ? "エージェントで実行する" : "Run with your agent");
  const title = extractAttributeString(attributes, "title");
  const lede = extractAttributeString(attributes, "lede");

  const lines = ["**" + (title ? ribbon + " — " + title : ribbon) + "**", ""];
  if (lede) lines.push(lede, "");
  lines.push("```text", prompt.trim(), "```");
  return lines.join("\n");
}

function renderEvaluatorBlock(attributes, isJapanese) {
  const sources = extractObjectArraySources(
    attributes,
    "evaluators",
    "EvaluatorBlock",
  );
  const lines = ["**" + (isJapanese ? "評価者" : "Evaluators") + "**", ""];

  for (const source of sources) {
    const name = extractObjectString(source, "name");
    if (!name) continue;
    const meta = [
      extractObjectString(source, "type"),
      extractObjectString(source, "returns"),
    ]
      .filter(Boolean)
      .join(", ");
    lines.push("- `" + name + "`" + (meta ? " — " + meta : ""));
    // `check` and `details` are React nodes: authored either as a quoted
    // string or as JSX. Reading only the quoted form dropped the taxonomy of
    // four evaluators (edit_type, message_type; EN and Ja).
    const check = extractObjectNodeText(source, "check");
    if (check) lines.push("  - " + check);
    const details = extractObjectNodeText(source, "details");
    if (details) lines.push("  - " + details);
  }

  if (lines.length === 2) {
    throw new Error("EvaluatorBlock produced no evaluators");
  }
  return lines.join("\n");
}

function renderDatasetBlock(attributes, isJapanese) {
  const sources = splitObjectSourcesStrict(
    extractArrayPropSource(attributes, "datasets", "DatasetBlock"),
  );
  const inputLabel = isJapanese ? "入力" : "Input";
  const expectedLabel = isJapanese ? "期待される出力" : "Expected output";
  const datasetLabel = isJapanese ? "データセット" : "Dataset";
  const lines = [];

  for (const source of sources) {
    const name = extractObjectStringAnyQuote(source, "name");
    if (!name) continue;
    lines.push("**" + datasetLabel + ": " + name + "**", "");
    const description = extractObjectStringAnyQuote(source, "description");
    if (description) lines.push(description, "");

    const itemsMatch = source.match(/\bitems:\s*\[([\s\S]*)\]/);
    if (!itemsMatch) continue;
    const items = extractTopLevelObjectSources(itemsMatch[1]);
    if (items.length === 0) continue;

    lines.push(
      "| " + inputLabel + " | " + expectedLabel + " |",
      "| --- | --- |",
    );
    for (const item of items) {
      const input = escapeTableCell(
        extractObjectStringAnyQuote(item, "input") ?? "",
      );
      const expected = escapeTableCell(
        extractObjectStringAnyQuote(item, "expectedOutput") ?? "",
      );
      lines.push("| " + input + " | " + expected + " |");
    }
    lines.push("");
  }

  if (sources.length === 0) {
    throw new Error("DatasetBlock produced no datasets");
  }
  return lines.join("\n").trimEnd();
}

// Keep in sync with KIND_LABELS in components/academy/TraceViewDiagram.tsx.
const TRACE_VIEW_KIND_LABELS = {
  trace: "Trace",
  gen: "Gen",
  tool: "Tool",
  retriever: "Retriever",
  event: "Event",
};

function renderTraceViewDiagram(attributes, isJapanese) {
  const sources = splitObjectSourcesStrict(
    extractArrayPropSource(attributes, "rows", "TraceViewDiagram"),
  );
  const label =
    extractAttributeString(attributes, "label") ??
    extractAttributeString(attributes, "ariaLabel");
  const lines = [];
  if (label) lines.push("**" + label + "**", "");

  for (const source of sources) {
    const name = extractObjectStringAnyQuote(source, "name");
    if (!name) continue;
    const kind = extractObjectStringAnyQuote(source, "kind");
    const kindLabel = TRACE_VIEW_KIND_LABELS[kind] ?? kind;
    const indent = /\bindent:\s*true\b/.test(source) ? "  " : "";
    const duration = extractObjectStringAnyQuote(source, "duration");

    let line = indent + "- " + (kindLabel ? "[" + kindLabel + "] " : "");
    line += "`" + name + "`";
    const meta = extractObjectStringArray(source, "chips");
    if (duration) meta.push(duration);
    if (meta.length > 0) line += " (" + meta.join(", ") + ")";
    lines.push(line);

    const preview = extractObjectStringAnyQuote(source, "preview");
    if (preview) lines.push(indent + "  - " + preview);

    const input = extractObjectStringAnyQuote(source, "input");
    if (input) {
      lines.push(
        indent + "  - " + (isJapanese ? "入力" : "Input") + ": " + input,
      );
    }
    const output = extractObjectStringAnyQuote(source, "output");
    if (output) {
      lines.push(
        indent + "  - " + (isJapanese ? "出力" : "Output") + ": " + output,
      );
    }
  }

  if (sources.length === 0) {
    throw new Error("TraceViewDiagram produced no rows");
  }
  return lines.join("\n");
}

// Keep in sync with STATIONS in components/academy/AnnotatedLoop.tsx.
const ANNOTATED_LOOP_STATIONS = [
  { id: "trace", en: "Trace", ja: "トレース" },
  { id: "monitor", en: "Monitor", ja: "モニタリング" },
  { id: "dataset", en: "Build datasets", ja: "データセット構築" },
  { id: "change", en: "Experiment", ja: "実験" },
  { id: "eval", en: "Evaluate", ja: "評価" },
];

function renderAnnotatedLoop(attributes, isJapanese) {
  const match = attributes.match(/\bstations=\{\{([\s\S]*)\}\}/);
  if (!match) {
    throw new Error("AnnotatedLoop is missing a stations object");
  }
  const stationsSource = match[1];
  const notYet = isJapanese ? "未使用" : "not in use yet";
  const lines = [
    "**" +
      (isJapanese ? "AI エンジニアリング・ループ" : "The AI engineering loop") +
      "**",
    "",
  ];

  for (const station of ANNOTATED_LOOP_STATIONS) {
    const entry = stationsSource.match(
      new RegExp("\\b" + station.id + ":\\s*\\{([\\s\\S]*?)\\}"),
    );
    if (!entry) continue;
    const note = extractObjectString(entry[1], "note");
    const dimmed = /\bdimmed:\s*true\b/.test(entry[1]);
    const suffix = note ? " — " + note : dimmed ? " — " + notYet : "";
    lines.push("- **" + (isJapanese ? station.ja : station.en) + "**" + suffix);
  }

  if (lines.length === 2) {
    throw new Error("AnnotatedLoop produced no stations");
  }
  return lines.join("\n");
}

function renderFileTree(inner) {
  const root = { children: [] };
  const stack = [root];
  const tokenRegex = /<(\/?)FileTree\.(Folder|File)\b([^>]*?)(\/?)>/g;
  let match;

  while ((match = tokenRegex.exec(inner)) !== null) {
    const [, closing, kind, attrs, selfClosing] = match;
    if (closing) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const name = extractAttributeString(attrs, "name");
    if (!name) continue;
    const node = {
      name: kind === "Folder" && !name.endsWith("/") ? `${name}/` : name,
      children: [],
    };
    stack[stack.length - 1].children.push(node);
    if (kind === "Folder" && !selfClosing) {
      stack.push(node);
    }
  }

  const lines = [];
  function walk(nodes, prefix) {
    nodes.forEach((node, index) => {
      const isLast = index === nodes.length - 1;
      const branch = isLast ? "└── " : "├── ";
      lines.push(`${prefix}${branch}${node.name}`);
      if (node.children.length > 0) {
        walk(node.children, `${prefix}${isLast ? "    " : "│   "}`);
      }
    });
  }

  if (root.children.length === 1 && root.children[0].children.length > 0) {
    lines.push(root.children[0].name);
    walk(root.children[0].children, "");
  } else {
    walk(root.children, "");
  }

  return ["```text", ...lines, "```"].join("\n");
}

module.exports = {
  replaceComponentsWithMarkdown,
};
