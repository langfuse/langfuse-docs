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

  return (
    <Link
      href={story.route}
      className="group relative flex flex-col gap-3 p-5 lg:p-6 h-full min-h-[210px] overflow-hidden no-underline"
    >
      {logo && (
        <div className="flex items-center h-8 shrink-0">
          <div className="relative h-7 w-[120px]">
            {logoDark ? (
              <>
                <Image
                  src={logo}
                  alt={`${companyName} logo`}
                  fill
                  sizes="120px"
                  className="object-contain object-left dark:hidden"
                  unoptimized
                />
                <Image
                  src={logoDark}
                  alt={`${companyName} logo`}
                  fill
                  sizes="120px"
                  className="hidden object-contain object-left dark:block"
                  unoptimized
                />
              </>
            ) : (
              <Image
                src={logo}
                alt={`${companyName} logo`}
                fill
                sizes="120px"
                className="object-contain object-left dark:invert dark:brightness-0 dark:contrast-200"
                unoptimized
              />
            )}
          </div>
        </div>
      )}

      {quote && (
        <blockquote
          className="flex-1 min-h-0 text-[14px] leading-[150%] text-text-secondary line-clamp-4"
          title={quote}
        >
          “{quote}”
        </blockquote>
      )}

      {(story.frontMatter.quoteAuthor ||
        story.frontMatter.quoteRole ||
        story.frontMatter.quoteCompany) && (
        <div className="flex gap-2.5 items-center mt-auto min-w-0">
          {story.frontMatter.quoteAuthorImage && (
            <div className="overflow-hidden shrink-0 w-8 h-8 rounded-full">
              <Image
                src={story.frontMatter.quoteAuthorImage}
                alt=""
                width={32}
                height={32}
                className="object-cover w-full h-full"
                quality={100}
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            {story.frontMatter.quoteAuthor && (
              <div className="text-[13px] font-medium truncate text-text-primary">
                {story.frontMatter.quoteAuthor}
              </div>
            )}
            {(story.frontMatter.quoteRole ||
              story.frontMatter.quoteCompany) && (
              <div className="text-[12px] truncate text-text-tertiary">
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
        title="Powering the greatest"
        subtitle="From fast-moving AI teams to enterprise platforms: 14 published customer stories (3.5x vs 4 at the end of 2025) and 70 public adopters running Langfuse in production."
      />

      <div ref={containerRef}>
        <WrappedGrid className="!grid-cols-1 md:!grid-cols-2">
          {customerStories.map((story, index) => {
            const row = Math.floor(index / 2);
            const col = index % 2;
            const delay = Math.min((row + col) * 0.05, 0.35);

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
        </WrappedGrid>
      </div>
    </WrappedSection>
  );
}
