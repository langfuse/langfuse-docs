import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AdoptersExplorer, type Adopter } from "./AdoptersExplorer";
import { AdoptersTicker } from "./AdoptersTicker";
import adobeLogo from "../home/img/adobe.svg";
import boschLogo from "../home/img/bosch.svg";
import canvaLogo from "../home/img/canva.svg";
import circlebackLogo from "../home/img/circleback.svg";
import ciscoLogo from "../home/img/cisco.svg";
import enbwLogo from "../home/img/enbw.svg";
import expediaLogo from "../home/img/expedia.svg";
import freeeLogo from "../home/img/freee.svg";
import huggingFaceLogo from "../home/img/huggingface.svg";
import intuitLogo from "../home/img/intuit.svg";
import khanAcademyLogo from "../home/img/khan.svg";
import magicPatternsLogo from "../home/img/magic.svg";
import merckLogo from "../home/img/merck.svg";
import pigmentLogo from "../home/img/pigment.svg";
import rampLogo from "../home/img/ramp.svg";
import rocketMoneyLogo from "../home/img/rocket-money.svg";
import rubyLogo from "../home/img/ruby.svg";
import samsaraLogo from "../home/img/samsara.svg";
import sumUpLogo from "../home/img/sumup.svg";
import swisscomLogo from "../home/img/swisscom.svg";
import telusLogo from "../home/img/telus.svg";
import tradeRepublicLogo from "../home/img/trade-republic.svg";
import twilioLogo from "../home/img/twilio.svg";

const ADOPTERS_TABLE_PATH = join(
  process.cwd(),
  "components-mdx",
  "adopters-table.mdx",
);

const COMPANY_LOGOS: Record<string, NonNullable<Adopter["logo"]>> = {
  Adobe: { src: adobeLogo },
  "Blue Yonder": {
    src: "/images/customers/blue-yonder/blue-yonder-light.png",
  },
  "Bosch Power Tools": { src: boschLogo },
  Canva: { src: canvaLogo },
  Circleback: { src: circlebackLogo },
  Cisco: { src: ciscoLogo },
  Criteo: { src: "/images/customers/criteo/criteo-light.svg" },
  DKB: { src: "/images/customers/dkb/dkb-light.svg" },
  EnBW: { src: enbwLogo },
  "Expedia Group": { src: expediaLogo },
  freee: { src: freeeLogo },
  "Hugging Face": { src: huggingFaceLogo },
  Intuit: { src: intuitLogo },
  "Khan Academy": { src: khanAcademyLogo },
  Langdock: { src: "/images/customers/langdock/langdock-light.svg" },
  "Magic Patterns": { src: magicPatternsLogo },
  "Merck Group": { src: merckLogo },
  Pigment: { src: pigmentLogo },
  Ramp: { src: rampLogo },
  "Rocket Money": { src: rocketMoneyLogo },
  Ruby: { src: rubyLogo },
  Samsara: { src: samsaraLogo },
  Slite: { src: "/images/customers/slite/slite-light.png" },
  SumUp: { src: sumUpLogo },
  Swisscom: { src: swisscomLogo },
  TELUS: { src: telusLogo },
  "Trade Republic": { src: tradeRepublicLogo },
  Twilio: { src: twilioLogo },
};

const COMPANY_DESCRIPTIONS: Record<string, string> = {
  Accor: "Hospitality group",
  Adobe: "Creative software and digital experience platform",
  Apple: "Consumer electronics and software company",
  Base44: "AI app-building platform",
  Bayer: "Pharmaceutical and life sciences company",
  "Bosch Power Tools": "Power tools and measuring technology company",
  Canva: "Visual communication and design platform",
  Circleback: "AI meeting assistant with transcription and notes",
  Cisco: "Networking and cybersecurity company",
  "City of Munich": "Municipal government",
  Cornelsen: "Educational publisher and learning provider",
  Criteo: "Global commerce intelligence platform",
  CyberAgent: "Digital advertising, media, and internet services company",
  Cybozu: "Workplace collaboration software company",
  "Dep for Environment, Food & Rural Affairs": "UK government department",
  DKB: "German direct bank",
  Draftbit: "Visual mobile app development platform",
  Ecosia: "Search engine and technology company",
  EnBW: "German energy and utilities company",
  Equinix: "Digital infrastructure and data center company",
  "Expedia Group": "Travel technology company",
  Fletch: "Security and threat intelligence platform",
  freee: "Cloud accounting and HR software company",
  GoodData: "Analytics and business intelligence platform",
  "G-Research": "Quantitative research and technology company",
  Groupon: "Local commerce marketplace",
  HP: "Personal computing and printing technology company",
  "Hugging Face": "Open-source AI platform and model hub",
  iFood: "Food delivery technology platform",
  Intel: "Semiconductor and computing technology company",
  Intuit: "Financial software company",
  "Johns Hopkins University": "Research university",
  Juicebox: "AI-powered people search and recruiting platform",
  KDDI: "Telecommunications company",
  Kensho: "AI and analytics company",
  "Khan Academy": "Nonprofit online learning platform",
  "KINTO Technologies": "Mobility technology company",
  Knowunity: "Educational technology platform",
  Kombo: "Unified HR and payroll API platform",
  "La Suite numérique":
    "Digital collaboration suite for the French public sector",
  Langdock: "Enterprise AI platform",
  LayerX: "Back-office AI software company",
  Lemonade: "Insurance technology company",
  "Magic Patterns": "AI-powered UI design tool",
  "McKinsey & Company": "Management consulting firm",
  "Merck Group": "Pharmaceutical and life sciences company",
  "Mitsubishi Heavy Industries":
    "Industrial engineering and manufacturing company",
  Moderna: "Biotechnology company",
  Monzo: "Digital bank",
  NASA: "Civil space agency",
  Pigment: "Enterprise business planning platform",
  Pipedream: "Developer integration platform",
  Posit: "Data science software company",
  Ramp: "Self-hosted agent observability",
  "Rocket Money": "Personal finance app",
  Ruby: "AI sales assistant",
  Salesloft: "Sales engagement platform",
  Samsara: "Connected operations platform",
  Sanofi: "Healthcare and pharmaceutical company",
  "Seven Eleven Japan": "Convenience retailer",
  Slite: "Knowledge management platform",
  SumUp: "Payments and point-of-sale company",
  Swisscom: "Swiss communications, IT, and entertainment company",
  TELUS: "Telecommunications company",
  "The Weather Company": "Weather intelligence company",
  Todoist: "Task and work management application",
  "Trade Republic": "European fintech bank",
  Twilio: "Customer communications platform",
};

const COMPANIES_WITH_DOCUMENTED_USE_CASES = new Set([
  "Accor",
  "Base44",
  "Bayer",
  "Canva",
  "City of Munich",
  "Criteo",
  "CyberAgent",
  "Cybozu",
  "Dep for Environment, Food & Rural Affairs",
  "DKB",
  "Ecosia",
  "Equinix",
  "freee",
  "GoodData",
  "G-Research",
  "Groupon",
  "HP",
  "Hugging Face",
  "iFood",
  "Intel",
  "Johns Hopkins University",
  "Juicebox",
  "KDDI",
  "Kensho",
  "KINTO Technologies",
  "La Suite numérique",
  "LayerX",
  "McKinsey & Company",
  "Mitsubishi Heavy Industries",
  "Moderna",
  "Monzo",
  "NASA",
  "Pipedream",
  "Posit",
  "Ruby",
  "Salesloft",
  "Samsara",
  "Sanofi",
  "Slite",
  "Todoist",
  "Twilio",
]);

const USE_CASE_OVERRIDES: Record<string, string> = {
  Accor: "AccorGPT, AI Butler, and TravelConcierge",
  Base44: "LLM logging",
};

function firstMarkdownLink(value: string) {
  const match = value.match(/\[([^\]]+)\]\(([^)]+)\)/);
  return match ? { label: match[1], href: match[2] } : null;
}

function parseAdoptersTable(source: string): Adopter[] {
  const adopters: Adopter[] = [];

  for (const line of source.split(/\r?\n/)) {
    const cells = line.match(/^\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|$/);
    if (!cells) continue;

    const company = firstMarkdownLink(cells[1]);
    if (!company || company.label === "Company") continue;

    const reference = firstMarkdownLink(cells[3]);
    const referenceLabel = reference?.label ?? cells[3].trim();
    const tableSummary = cells[2].trim();
    const idBase = company.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    adopters.push({
      id: `${idBase}-${adopters.length}`,
      name: company.label,
      website: company.href,
      companyDescription: COMPANY_DESCRIPTIONS[company.label] ?? tableSummary,
      logo: COMPANY_LOGOS[company.label],
      useCase: COMPANIES_WITH_DOCUMENTED_USE_CASES.has(company.label)
        ? (USE_CASE_OVERRIDES[company.label] ?? tableSummary)
        : undefined,
      tableSummary,
      referenceLabel,
      referenceHref: reference?.href,
    });
  }

  return adopters;
}

export function AdoptersExplorerWrapper({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const source = readFileSync(ADOPTERS_TABLE_PATH, "utf8");
  return (
    <AdoptersExplorer
      adopters={parseAdoptersTable(source)}
      embedded={embedded}
    />
  );
}

export function AdoptersTickerWrapper() {
  const source = readFileSync(ADOPTERS_TABLE_PATH, "utf8");
  return (
    <AdoptersTicker
      names={parseAdoptersTable(source).map(({ name }) => name)}
    />
  );
}
