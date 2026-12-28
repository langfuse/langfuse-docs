import type { Metadata } from "next";
import { Globe, Radar, Server, Sparkles } from "lucide-react";
import { ContactFormCard } from "@/components/ContactForm";
import { SecurityBadgesGrid } from "@/components/SecurityBadgesGrid";
import { RelevantIntegrations } from "@/components/chat-agents/RelevantIntegrations";
import { CustomerStoryCTA } from "@/components/customers/CustomerStoryCTA";
import { Card, Cards } from "@/components/docs";
import { CustomerStoriesSection } from "@/components/financial-services/CustomerStoriesSection";
import { DeploymentModeSlider } from "@/components/financial-services/DeploymentModeSlider";
import { EvalCapabilityGrid } from "@/components/financial-services/EvalCapabilityGrid";
import { HeroReasons } from "@/components/financial-services/HeroReasons";
import { TrustPoints } from "@/components/financial-services/TrustPoints";
import { IndiaHeroArt } from "@/components/india/IndiaHeroArt";
import { IndiaWaitlistCard } from "@/components/india/IndiaWaitlistCard";
import {
  indiaCapabilityColumns,
  indiaDeploymentModes,
  indiaFaqs,
  indiaFeaturedStory,
  indiaIntegrationGroups,
  indiaReasons,
  indiaStoryCards,
  indiaTeamTopics,
  indiaTrustPoints,
} from "@/components/india/content";
import { FAQAccordion } from "@/components/shared/FAQAccordion";
import { Button } from "@/components/ui/button";
import { TextHighlight } from "@/components/ui/text-highlight";
import { buildDefaultSiteOgImageUrl } from "@/lib/og-url";

const ogImageUrl = buildDefaultSiteOgImageUrl();

export const metadata: Metadata = {
  title: "Langfuse Cloud India: LLM Observability Hosted in Mumbai",
  description:
    "Langfuse Cloud India launches in early 2027 on AWS and ClickHouse Cloud in Mumbai (ap-south-1) so customer data stays in India. Register for the waitlist.",
  alternates: {
    canonical: "https://langfuse.com/india",
  },
  // Next.js replaces (not deep-merges) openGraph across segments, so the root
  // layout's default `images` is dropped unless re-supplied here.
  openGraph: {
    type: "website",
    title: "Langfuse Cloud India: LLM Observability Hosted in Mumbai",
    description:
      "Hosted on AWS and ClickHouse Cloud in Mumbai (ap-south-1) so customer data stays in India. Launching in early 2027.",
    url: "https://langfuse.com/india",
    images: [{ url: ogImageUrl }],
  },
};

/* Markdown for agents and .md consumers lives in md-override/india.md. Keep both files in sync. */

export default function IndiaPage() {
  return (
    <div
      className="mx-auto w-full pb-10 pt-4 md:pb-16 md:pt-8"
      data-content-width="full"
      data-flush=""
    >
      <div className="not-prose mt-6 overflow-hidden border border-line-structure bg-surface-bg">
        <section className="grid border-b border-line-structure lg:grid-cols-[2fr_1fr]">
          <div className="min-w-0 border-b border-line-structure px-6 pb-7 pt-10 sm:px-10 sm:pb-8 sm:pt-12 lg:border-b-0 lg:border-r">
            <div className="flex items-start justify-between gap-8">
              <div className="min-w-0">
                <h1 className="text-[38px] leading-[0.95] text-text-primary sm:text-[48px]">
                  <span className="block">Langfuse Cloud,</span>
                  <span className="mt-1 block leading-[1.15]">
                    <span className="-mx-1.5 bg-surface-cta-primary box-decoration-clone px-1.5">
                      coming to India
                    </span>
                  </span>
                </h1>
                <p className="mt-4 max-w-[56ch] text-[14px] leading-[1.45] text-text-secondary">
                  LLM tracing, prompt management, evaluations, metrics, and the
                  AI Gateway hosted on AWS and ClickHouse Cloud in Mumbai
                  (ap-south-1). Customer data stays in India. Launching in early
                  2027.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    href="#waitlist"
                    size="default"
                    shortcutKey="r"
                    className="w-auto"
                    wrapperClassName="w-fit"
                  >
                    Register for waitlist
                  </Button>
                  <Button
                    href="#talk-to-india-team"
                    variant="secondary"
                    size="default"
                    shortcutKey="t"
                    className="w-auto"
                    wrapperClassName="w-fit"
                  >
                    Talk to our India team
                  </Button>
                </div>
              </div>
              <IndiaHeroArt />
            </div>
            <HeroReasons reasons={indiaReasons} />
            <div className="mt-5">
              <SecurityBadgesGrid compact showHipaa={false} />
            </div>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-text-secondary">
              <a
                href="/handbook/chapters/open-source"
                className="underline decoration-line-structure underline-offset-4 hover:text-text-primary"
              >
                Open source (MIT)
              </a>
              <a
                href="/security/data-regions"
                className="underline decoration-line-structure underline-offset-4 hover:text-text-primary"
              >
                Data regions
              </a>
              <a
                href="/security"
                className="underline decoration-line-structure underline-offset-4 hover:text-text-primary"
              >
                Security &amp; compliance →
              </a>
            </div>
          </div>

          <div
            id="waitlist"
            className="flex min-w-0 scroll-mt-24 items-start bg-surface-1 px-4 pb-6 pt-10 sm:px-6 sm:pb-8 sm:pt-12"
          >
            <div className="w-full">
              <h2 className="mb-3 text-center text-[22px] leading-tight text-text-primary sm:text-[24px]">
                Register for the India waitlist
              </h2>
              <IndiaWaitlistCard />
            </div>
          </div>
        </section>

        <section className="border-t border-line-structure bg-surface-1 px-5 py-6 sm:px-10 sm:py-[30px]">
          <CustomerStoriesSection
            featuredStory={indiaFeaturedStory}
            storyCards={indiaStoryCards}
          />
        </section>

        <section className="border-t border-line-structure px-5 py-14 sm:px-10 sm:py-20">
          <h2 className="text-[34px] leading-[1.08] text-text-primary sm:text-[42px]">
            Keep your AI telemetry inside India
          </h2>
          <div className="mt-10 grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
            <TrustPoints points={indiaTrustPoints} />
            <DeploymentModeSlider modes={indiaDeploymentModes} />
          </div>
        </section>

        <section className="border-t border-line-structure bg-surface-1 px-5 py-14 sm:px-10 sm:py-20">
          <h2 className="text-[34px] leading-[1.08] text-text-primary sm:text-[42px]">
            One platform for{" "}
            <TextHighlight highlightClassName="bg-surface-cta-primary">
              every AI workflow
            </TextHighlight>{" "}
            in India
          </h2>
          <p className="mt-4 max-w-[64ch] text-[14px] leading-[1.45] text-text-secondary">
            Langfuse Cloud India launches with full platform parity across
            observability, evaluations, prompt management, metrics, and the AI
            Gateway, alongside a clear migration path into Mumbai.
          </p>
          <EvalCapabilityGrid columns={indiaCapabilityColumns} />
        </section>

        <section className="border-t border-line-structure px-5 py-8 sm:px-10 sm:py-10">
          <RelevantIntegrations
            headingLine1="Works with the stack"
            headingLine2="you already use"
            description="Trace the models, frameworks, and tools that teams in India build with, including Sarvam AI, Composio, and Smallest AI."
            groups={indiaIntegrationGroups}
            browseLabel="Need another integration?"
          />
        </section>

        <section
          id="talk-to-india-team"
          className="scroll-mt-24 border-t border-line-structure px-5 py-14 sm:px-10 sm:py-20"
        >
          <div className="grid items-start gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
            <div className="min-w-0">
              <p className="text-[12px] leading-[150%] text-text-tertiary">
                India team
              </p>
              <h2 className="mt-2 text-[34px] leading-[1.08] text-text-primary sm:text-[42px]">
                Talk to our India team
              </h2>
              <p className="mt-4 max-w-[54ch] text-[14px] leading-[1.45] text-text-secondary">
                Planning for Indian data residency, running an enterprise
                security review, or deploying self-hosted Langfuse in AWS Mumbai
                ahead of the early 2027 cloud launch? Connect directly with our
                team.
              </p>
              <HeroReasons reasons={indiaTeamTopics} />
              <p className="mt-5 text-[13px] text-text-secondary">
                Prefer the full contact page?{" "}
                <a
                  href="/talk-to-us?utm_source=india-landing&utm_campaign=india-cloud"
                  className="text-text-primary underline decoration-line-structure underline-offset-4 hover:text-text-primary"
                >
                  Open /talk-to-us →
                </a>
              </p>
            </div>
            <div className="min-w-0">
              <ContactFormCard className="mx-0 max-w-none" />
            </div>
          </div>
        </section>

        <section className="border-t border-line-structure bg-surface-1 px-5 py-14 sm:px-10 sm:py-16">
          <h2 className="mt-2 text-center text-[34px] leading-[1.08] text-text-primary sm:text-[40px]">
            Resources for teams building in India
          </h2>
          <p className="mx-auto mt-2 max-w-[60ch] text-center text-[13px] text-text-tertiary">
            Explore data region architecture, AWS Mumbai self-hosting guides,
            and coding-agent setup.
          </p>
          <div className="mx-auto mt-8 max-w-4xl">
            <Cards num={2} className="sm:grid-cols-1 lg:grid-cols-2">
              <Card
                title="Data regions and residency"
                href="/security/data-regions"
                icon={<Globe />}
                description="How Langfuse Cloud isolates regional data and hosts infrastructure across AWS and ClickHouse Cloud."
                contentClassName="items-start p-4 sm:p-5"
                contentWrapperClassName="gap-2"
              />
              <Card
                title="Deploy Langfuse on AWS with Terraform"
                href="/self-hosting/deployment/aws"
                icon={<Server />}
                description="Self-host open-source Langfuse in your own AWS Mumbai (ap-south-1) VPC ahead of the early 2027 launch."
                contentClassName="items-start p-4 sm:p-5"
                contentWrapperClassName="gap-2"
              />
              <Card
                title="Observability quickstart"
                href="/docs/observability/get-started"
                icon={<Radar />}
                description="Instrument Python, TypeScript, or OpenTelemetry applications and capture production traces in minutes."
                contentClassName="items-start p-4 sm:p-5"
                contentWrapperClassName="gap-2"
              />
              <Card
                title="Langfuse Agent Skill"
                href="/docs/api-and-data-platform/features/agent-skill"
                icon={<Sparkles />}
                description="Let Claude Code, Cursor, or Codex add tracing, evaluations, and prompt management to your codebase."
                contentClassName="items-start p-4 sm:p-5"
                contentWrapperClassName="gap-2"
              />
            </Cards>
          </div>
        </section>

        <section
          id="faq"
          className="scroll-mt-24 border-t border-line-structure px-5 py-14 sm:px-10 sm:py-20"
        >
          <div className="grid items-start gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
            <h2 className="text-[34px] leading-[1] text-text-primary sm:text-[46px]">
              FAQ
            </h2>
            <FAQAccordion faqs={indiaFaqs} askMode="ask-ai" />
          </div>
        </section>

        <section className="border-t border-line-structure bg-surface-1 px-5 py-10 sm:px-10 sm:py-12">
          <CustomerStoryCTA
            className="mt-0"
            title="Building AI applications in India?"
            description="Register for the Langfuse Cloud India waitlist for early 2027 access in Mumbai (ap-south-1), or talk to our India team about self-hosting and enterprise onboarding."
            primaryCtaLabel="Register for waitlist"
            primaryCtaHref="#waitlist"
            secondaryCtaLabel="Talk to our India team"
            secondaryCtaHref="#talk-to-india-team"
            contactLabel="Deploy self-hosted on AWS Mumbai"
            contactHref="/self-hosting/deployment/aws"
            footnote="Hosted on AWS and ClickHouse Cloud in Mumbai (ap-south-1), launching early 2027"
          />
        </section>
      </div>
    </div>
  );
}
