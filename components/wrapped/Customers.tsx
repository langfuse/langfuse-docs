"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useWrappedData, type PageData } from "./WrappedDataContext";
import { cn } from "@/lib/utils";

interface CustomerStory {
  route: string;
  frontMatter: {
    title: string;
    customerLogo?: string;
    customerLogoDark?: string;
    customerQuote?: string;
    quoteAuthor?: string;
    quoteRole?: string;
    quoteCompany?: string;
    quoteAuthorImage?: string;
    showInCustomerIndex?: boolean;
  };
}

const companiesWithStories: Array<{ name: string; path: string }> = [
  { name: "Ramp", path: "/users/ramp" },
  { name: "Trade Republic", path: "/users/trade-republic" },
  { name: "Canva", path: "/users/canva" },
  { name: "Cresta", path: "/users/cresta" },
  { name: "Criteo", path: "/users/criteo" },
  { name: "DKB", path: "/users/dkb" },
  { name: "Hugging Face", path: "/users/hugging-face" },
  { name: "Slite", path: "/users/slite" },
  { name: "Ravenna", path: "/users/ravenna" },
  { name: "Evolve", path: "/users/evolve" },
  { name: "SumUp", path: "/users/sumup" },
  { name: "Khan Academy", path: "/users/khan-academy" },
  { name: "Merck", path: "/users/merckgroup" },
  { name: "Magic Patterns", path: "/users/magic-patterns-ai-design-tools" },
];

export function CustomerLogosWall() {
  const allStories = useWrappedData().usersPages.filter(
    (page: PageData) => page.frontMatter?.showInCustomerIndex !== false,
  ) as Array<CustomerStory>;

  const customerStories = companiesWithStories
    .map((company) => {
      const story = allStories.find(
        (s) => s.route === company.path || s.route === `${company.path}/`,
      );
      return story ? { ...story, company } : null;
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  const [activeRoute, setActiveRoute] = useState<string | null>(
    customerStories[0]?.route ?? null,
  );

  const activeStory =
    customerStories.find((s) => s.route === activeRoute) ?? customerStories[0];
  const activeQuote = activeStory?.frontMatter.customerQuote?.replace(
    /^"|"$/g,
    "",
  );

  return (
    <div className="w-full text-left">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 border-l border-t border-line-structure">
        {customerStories.map((story) => {
          const logo = story.frontMatter.customerLogo;
          const logoDark = story.frontMatter.customerLogoDark;
          const isActive = activeStory?.route === story.route;

          return (
            <Link
              key={story.route}
              href={story.route}
              aria-label={`${story.company.name} customer story`}
              onMouseEnter={() => setActiveRoute(story.route)}
              onFocus={() => setActiveRoute(story.route)}
              className={cn(
                "group relative flex items-center justify-center h-[84px] px-4 border-r border-b border-line-structure transition-colors no-underline",
                isActive
                  ? "bg-surface-1"
                  : "bg-surface-bg hover:bg-surface-1/60",
              )}
            >
              {logo &&
                (logoDark ? (
                  <>
                    <Image
                      src={logo}
                      alt={`${story.company.name} logo`}
                      width={112}
                      height={24}
                      className="h-5 w-auto max-w-[108px] object-contain dark:hidden"
                      unoptimized
                    />
                    <Image
                      src={logoDark}
                      alt={`${story.company.name} logo`}
                      width={112}
                      height={24}
                      className="hidden h-5 w-auto max-w-[108px] object-contain dark:block"
                      unoptimized
                    />
                  </>
                ) : (
                  <Image
                    src={logo}
                    alt={`${story.company.name} logo`}
                    width={112}
                    height={24}
                    className="h-5 w-auto max-w-[108px] object-contain dark:invert dark:brightness-0 dark:contrast-200"
                    unoptimized
                  />
                ))}
            </Link>
          );
        })}
      </div>

      {activeStory && activeQuote && (
        <div className="border-x border-b border-line-structure bg-surface-1/40 px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] leading-snug text-text-primary">
              “{activeQuote}”
            </p>
            <div className="mt-1 text-[11.5px] text-text-tertiary">
              {activeStory.frontMatter.quoteAuthor && (
                <span className="font-medium text-text-secondary">
                  {activeStory.frontMatter.quoteAuthor}
                </span>
              )}
              {activeStory.frontMatter.quoteAuthor &&
                activeStory.frontMatter.quoteRole && <span>, </span>}
              {activeStory.frontMatter.quoteRole}
              <span> ({activeStory.company.name})</span>
            </div>
          </div>
          <Link
            href={activeStory.route}
            className="inline-flex items-center gap-1 shrink-0 text-[12px] font-medium text-text-secondary hover:text-text-primary no-underline"
          >
            <span>Read story</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
