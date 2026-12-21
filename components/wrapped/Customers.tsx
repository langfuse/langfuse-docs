"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import huggingfaceMonoLogo from "../home/img/huggingface.svg";
import khanAcademyMonoLogo from "../home/img/khan.svg";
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
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 border-t border-line-structure">
        {customerStories.map((story) => {
          const isHuggingFace = story.company.name === "Hugging Face";
          const isKhanAcademy = story.company.name === "Khan Academy";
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
                "group relative flex items-center justify-center h-[84px] px-4 border-b border-line-structure lg:border-r lg:[&:nth-child(7n)]:border-r-0 transition-colors no-underline",
                isActive
                  ? "bg-surface-1 corner-box-corners-flush"
                  : "bg-surface-bg hover:bg-surface-1/60 corner-box-corners--hover",
              )}
            >
              {isHuggingFace ? (
                <Image
                  src={huggingfaceMonoLogo}
                  alt={`${story.company.name} logo`}
                  width={112}
                  height={24}
                  className={cn(
                    "h-5 w-auto max-w-[112px] object-contain grayscale brightness-[0.38] contrast-150 transition-opacity dark:brightness-125 dark:contrast-100",
                    isActive
                      ? "opacity-95"
                      : "opacity-80 group-hover:opacity-95",
                  )}
                  unoptimized
                />
              ) : isKhanAcademy ? (
                <Image
                  src={khanAcademyMonoLogo}
                  alt={`${story.company.name} logo`}
                  width={112}
                  height={24}
                  className={cn(
                    "h-5 w-auto max-w-[112px] object-contain grayscale brightness-0 transition-opacity dark:invert",
                    isActive
                      ? "opacity-95"
                      : "opacity-70 group-hover:opacity-95",
                  )}
                  unoptimized
                />
              ) : (
                logo &&
                (logoDark ? (
                  <>
                    <Image
                      src={logo}
                      alt={`${story.company.name} logo`}
                      width={112}
                      height={24}
                      className={cn(
                        "h-5 w-auto max-w-[108px] object-contain grayscale brightness-0 transition-opacity dark:hidden",
                        isActive
                          ? "opacity-95"
                          : "opacity-70 group-hover:opacity-95",
                      )}
                      unoptimized
                    />
                    <Image
                      src={logoDark}
                      alt={`${story.company.name} logo`}
                      width={112}
                      height={24}
                      className={cn(
                        "hidden h-5 w-auto max-w-[108px] object-contain grayscale brightness-0 invert transition-opacity dark:block",
                        isActive
                          ? "opacity-95"
                          : "opacity-70 group-hover:opacity-95",
                      )}
                      unoptimized
                    />
                  </>
                ) : (
                  <Image
                    src={logo}
                    alt={`${story.company.name} logo`}
                    width={112}
                    height={24}
                    className={cn(
                      "h-5 w-auto max-w-[108px] object-contain grayscale brightness-0 transition-opacity dark:invert",
                      isActive
                        ? "opacity-95"
                        : "opacity-70 group-hover:opacity-95",
                    )}
                    unoptimized
                  />
                ))
              )}
            </Link>
          );
        })}
      </div>

      {activeStory && activeQuote && (
        <div className="pt-3.5 px-1 min-h-[68px] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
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
            className="inline-flex items-center gap-1 shrink-0 pt-0.5 text-[12px] font-medium text-text-secondary hover:text-text-primary no-underline"
          >
            <span>Read story</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
