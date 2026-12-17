"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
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

  return (
    <Link
      href={story.route}
      className="group relative flex flex-col gap-2.5 p-4 h-full min-h-[164px] overflow-hidden no-underline"
    >
      {logo && (
        <div className="flex items-center h-6 shrink-0">
          <div className="relative h-5 w-[104px]">
            {logoDark ? (
              <>
                <Image
                  src={logo}
                  alt={`${companyName} logo`}
                  fill
                  sizes="104px"
                  className="object-contain object-left dark:hidden"
                  unoptimized
                />
                <Image
                  src={logoDark}
                  alt={`${companyName} logo`}
                  fill
                  sizes="104px"
                  className="hidden object-contain object-left dark:block"
                  unoptimized
                />
              </>
            ) : (
              <Image
                src={logo}
                alt={`${companyName} logo`}
                fill
                sizes="104px"
                className="object-contain object-left dark:invert dark:brightness-0 dark:contrast-200"
                unoptimized
              />
            )}
          </div>
        </div>
      )}

      {quote && (
        <blockquote
          className="flex-1 min-h-0 text-[13px] leading-[145%] text-text-secondary line-clamp-3"
          title={quote}
        >
          “{quote}”
        </blockquote>
      )}

      {(story.frontMatter.quoteAuthor ||
        story.frontMatter.quoteRole ||
        story.frontMatter.quoteCompany) && (
        <div className="flex gap-2 items-center mt-auto pt-1 min-w-0">
          {story.frontMatter.quoteAuthorImage && (
            <div className="overflow-hidden shrink-0 w-7 h-7 rounded-full border border-line-structure">
              <Image
                src={story.frontMatter.quoteAuthorImage}
                alt=""
                width={28}
                height={28}
                className="object-cover w-full h-full"
                quality={100}
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            {story.frontMatter.quoteAuthor && (
              <div className="text-[12px] font-medium truncate text-text-primary">
                {story.frontMatter.quoteAuthor}
              </div>
            )}
            {(story.frontMatter.quoteRole ||
              story.frontMatter.quoteCompany) && (
              <div className="text-[11px] truncate text-text-tertiary">
                {story.frontMatter.quoteRole}
                {story.frontMatter.quoteRole &&
                  story.frontMatter.quoteCompany && <span> at </span>}
                {story.frontMatter.quoteCompany}
              </div>
            )}
          </div>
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
        title="Customers"
        subtitle="14 published stories and 70 public adopters."
      />

      <div ref={containerRef}>
        <WrappedGrid className="!grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-3 xl:!grid-cols-4">
          {customerStories.map((story, index) => {
            const row = Math.floor(index / 4);
            const col = index % 4;
            const delay = Math.min((row + col) * 0.04, 0.3);

            return (
              <WrappedGridItem key={`story-${story.route || index}`}>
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
          <WrappedGridItem className="sm:col-span-2 lg:col-span-1 xl:col-span-2 bg-surface-1/40">
            <Link
              href="/users"
              className="group flex flex-col justify-between gap-3 p-4 h-full min-h-[164px] hover:bg-surface-1 transition-colors no-underline"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-analog font-medium text-[26px] sm:text-[30px] leading-none tabular-nums text-text-primary">
                  70+
                </span>
                <ArrowUpRight className="w-4 h-4 text-text-tertiary group-hover:text-text-primary transition-colors shrink-0" />
              </div>
              <div>
                <div className="text-[14px] font-medium text-text-primary">
                  Explore all public adopters
                </div>
                <div className="mt-0.5 text-[12px] text-text-tertiary">
                  See every customer story and team building with Langfuse in
                  production.
                </div>
              </div>
            </Link>
          </WrappedGridItem>
        </WrappedGrid>
      </div>
    </WrappedSection>
  );
}
