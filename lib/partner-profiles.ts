export type PartnerProfile = {
  name: string;
  url: string;
  logo?: {
    src: string;
    alt: string;
    width: number;
    height: number;
    /** Set for a symbol-only mark so the partner name renders beside it. */
    showName?: boolean;
  };
  country?: string;
  /** Broad service regions used by the directory filters. */
  regions: readonly string[];
  capabilities: readonly string[];
  summary: string;
};

export function getPartnerLocations({ country, regions }: PartnerProfile) {
  return country ? [country, ...regions] : regions;
}

export const langfusePartnerProfiles: readonly PartnerProfile[] = [
  {
    name: "GAO",
    url: "https://www.gao-ai.com/",
    logo: {
      src: "/images/partners/gao.png",
      alt: "GAO",
      width: 326,
      height: 120,
    },
    country: "Japan",
    regions: ["APAC"],
    capabilities: [
      "AI agent implementation",
      "Langfuse professional services",
      "Technical support",
      "Local procurement in Japan",
    ],
    summary:
      "GAO helps organizations across Japan and APAC adopt Langfuse as part of production AI initiatives, with implementation services, technical support, and local procurement support in Japan.",
  },
  {
    name: "Bonneville Data",
    url: "https://bonnevilledata.com",
    logo: {
      src: "/images/partners/bonneville-data.svg",
      alt: "Bonneville Data logo",
      width: 56,
      height: 20,
      showName: true,
    },
    regions: ["North America"],
    capabilities: [
      "AI agent implementation",
      "Langfuse tracing and evals",
      "Datasets and experiments",
      "ClickHouse data engineering",
    ],
    summary:
      "Bonneville Data works with organizations across North America to take AI agents to production on Langfuse, with agent implementation, tracing and evaluations, and ClickHouse data engineering.",
  },
  {
    name: "Brainforge",
    url: "https://www.brainforge.ai",
    logo: {
      src: "/images/partners/brainforge.svg",
      alt: "Brainforge",
      width: 174,
      height: 46,
    },
    regions: ["North America"],
    capabilities: [
      "Enterprise AI adoption",
      "AI application and workflow deployment",
      "Langfuse evaluations",
      "Langfuse observability",
    ],
    summary:
      "Brainforge is an AI adoption firm that helps enterprises deploy, evaluate, and operationalize AI applications and workflows. We specialize in bridging the gap between engineering teams and business stakeholders, with deep expertise in Langfuse-based evaluation and observability workflows.",
  },
  {
    name: "Closer",
    url: "https://closer.pt",
    logo: {
      src: "/images/partners/closer.svg",
      alt: "Closer",
      width: 842,
      height: 253,
    },
    country: "Portugal",
    regions: ["EMEA"],
    capabilities: [
      "AI agent implementation",
      "Langfuse evaluations",
      "Langfuse observability",
    ],
    summary:
      "Closer is a Data & AI consultancy that helps enterprises design, deploy, and scale AI agents and LLM applications in production. They combine strong data engineering foundations with business-driven delivery, ensuring AI initiatives move beyond pilots into reliable, measurable operations, using Langfuse for tracing, evaluation and prompt management.",
  },
  {
    name: "Movens",
    url: "https://www.movens.ai",
    country: "France",
    regions: ["EMEA"],
    capabilities: [
      "AI agent implementation",
      "Langfuse evaluations",
      "Langfuse observability",
    ],
    summary:
      "Movens helps enterprises build custom AI agents, integrate them with their data and systems, and run them reliably in production with Langfuse. They trace failures, evaluate changes before release, and control model access and spend through the AI Gateway.",
  },
];
