"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WrappedSection } from "./components/WrappedSection";
import { SectionHeading } from "./components/SectionHeading";
import { CustomerLogosWall } from "./Customers";

export function Outro({ inStory = false }: { inStory?: boolean }) {
  const inner = (
    <div className="flex flex-col items-start text-left w-full flex-1">
      <div className="grid w-full grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center lg:my-auto">
        <div className="lg:col-span-6 flex flex-col items-start">
          <SectionHeading
            id="thank-you"
            title="Thank you, on to more in 2027"
            subtitle="To every engineer, and every coding agent, who traced an app, ran an eval, or shipped a PR: thank you."
            className="mb-5"
          />
          <div className="flex flex-wrap items-center justify-start gap-2.5">
            <Button
              variant="primary"
              size="small"
              href="https://github.com/langfuse/langfuse"
              target="_blank"
              rel="noopener noreferrer"
              wrapperClassName="w-auto"
            >
              Star Langfuse on GitHub
            </Button>
            <Button
              variant="secondary"
              size="small"
              href="/cloud"
              wrapperClassName="w-auto"
            >
              Start free
            </Button>
          </div>
        </div>

        <figure className="lg:col-span-6 m-0 w-full">
          <div className="relative overflow-hidden rounded-[2px] border border-line-structure bg-surface-1 aspect-[16/9]">
            <Image
              src="/images/people/team.jpg"
              alt="The Langfuse team together in 2026"
              width={2200}
              height={1466}
              loading="eager"
              sizes="(min-width: 1024px) 520px, 100vw"
              className="h-full w-full object-cover object-[50%_60%]"
            />
          </div>
          <figcaption className="mt-1.5 flex items-center justify-between gap-2 text-[11.5px] text-text-tertiary">
            <span>Team Langfuse, 2026</span>
            <Link
              href="/careers"
              className="inline-flex items-center gap-1 font-medium text-text-secondary hover:text-text-primary no-underline"
            >
              <span>We&apos;re hiring</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </figcaption>
        </figure>
      </div>

      <div className="mt-10 lg:mt-auto pt-6 w-full">
        <div className="mb-3 text-left text-[12px] text-text-tertiary">
          Trusted by teams shipping AI agents to production
        </div>
        <CustomerLogosWall />
      </div>
    </div>
  );

  if (inStory)
    return <div className="flex flex-col flex-1 w-full">{inner}</div>;

  return (
    <WrappedSection className="pb-8 lg:pb-10 pt-10 lg:pt-12">
      {inner}
    </WrappedSection>
  );
}
