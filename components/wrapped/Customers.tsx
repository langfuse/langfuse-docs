"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef } from "react";
import { useWrappedData, type PageData } from "./WrappedDataContext";
import { useInView, motion } from "framer-motion";
import { WrappedSection } from "./components/WrappedSection";
import { WrappedGrid, WrappedGridItem } from "./components/WrappedGrid";
import { SectionHeading } from "./components/SectionHeading";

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

function CustomerStoryCard({
  story,
  companyName,
}: {
  story: CustomerStory;
  companyName: string;
}) {
  const quote = story.frontMatter.customerQuote?.replace(/^"|"$/g, "");
  const logo = story.frontMatter.customerLogo;
  const logoDark = story.frontMatter.customerLogoDark;

  const logoWrapperClass = quote
    ? "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 origin-top-left transition-all duration-200 ease-out group-hover:left-4 group-hover:top-4 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:scale-[0.76] group-focus-visible:left-4 group-focus-visible:top-4 group-focus-visible:translate-x-0 group-focus-visible:translate-y-0 group-focus-visible:scale-[0.76]"
    : "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2";

  return (
    <Link
      href={story.route}
      aria-label={`${companyName} customer story`}
      className="group relative block h-[188px] overflow-hidden no-underline transition-colors hover:bg-surface-1/60 focus-visible:bg-surface-1/60"
    >
      {logo && (
        <div className={logoWrapperClass}>
          {logoDark ? (
            <>
              <Image
                src={logo}
                alt={`${companyName} logo`}
                width={136}
                height={28}
                className="h-7 w-auto max-w-[136px] object-contain object-left dark:hidden"
                unoptimized
              />
              <Image
                src={logoDark}
                alt={`${companyName} logo`}
                width={136}
                height={28}
                className="hidden h-7 w-auto max-w-[136px] object-contain object-left dark:block"
                unoptimized
              />
            </>
          ) : (
            <Image
              src={logo}
              alt={`${companyName} logo`}
              width={136}
              height={28}
              className="h-7 w-auto max-w-[136px] object-contain object-left dark:invert dark:brightness-0 dark:contrast-200"
              unoptimized
            />
          )}
        </div>
      )}

      {quote && (
        <div className="pointer-events-none absolute inset-x-4 top-[48px] bottom-4 flex flex-col justify-between gap-2 opacity-0 translate-y-1.5 transition-all duration-200 ease-out group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0">
          <blockquote
            className="text-[12px] leading-[1.42] text-text-primary line-clamp-5"
            title={quote}
          >
            “{quote}”
          </blockquote>
          {(story.frontMatter.quoteAuthor || story.frontMatter.quoteRole) && (
            <div className="text-[11px] leading-tight truncate text-text-secondary">
              {story.frontMatter.quoteAuthor && (
                <span className="font-medium text-text-primary">
                  {story.frontMatter.quoteAuthor}
                </span>
              )}
              {story.frontMatter.quoteAuthor && story.frontMatter.quoteRole && (
                <span>, </span>
              )}
              {story.frontMatter.quoteRole}
            </div>
          )}
        </div>
      )}
    </Link>
  );
}

export function Customers() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });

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

  return (
    <WrappedSection>
      <SectionHeading
        id="customers"
        title="Customers shipping AI agents to production"
        subtitle="14 published stories and 70 public adopters."
      />

      <div ref={containerRef}>
        <WrappedGrid className="!grid-cols-2 sm:!grid-cols-3 lg:!grid-cols-4">
          {customerStories.map((story, index) => {
            const row = Math.floor(index / 4);
            const col = index % 4;
            const delay = Math.min((row + col) * 0.04, 0.3);

            return (
              <WrappedGridItem key={`story-${story.route || index}`} hideStars>
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={
                    isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }
                  }
                  transition={{
                    duration: 0.35,
                    delay,
                    ease: [0.22, 1, 0.36, 1] as const,
                  }}
                  className="h-full"
                >
                  <CustomerStoryCard
                    story={story}
                    companyName={story.company.name}
                  />
                </motion.div>
              </WrappedGridItem>
            );
          })}
        </WrappedGrid>
      </div>
    </WrappedSection>
  );
}
