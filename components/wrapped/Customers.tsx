"use client";

import Image from "next/image";
import Link from "next/link";
import huggingfaceMonoLogo from "../home/img/huggingface.svg";
import { useWrappedData, type PageData } from "./WrappedDataContext";
import { cn } from "@/lib/utils";

interface CustomerStory {
  route: string;
  frontMatter: {
    title: string;
    customerLogo?: string;
    customerLogoDark?: string;
    showInCustomerIndex?: boolean;
  };
}

const featuredCompanies: Array<{
  name: string;
  path: string;
  logoHeightClass: string;
}> = [
  { name: "Ramp", path: "/users/ramp", logoHeightClass: "h-[23px]" },
  {
    name: "Trade Republic",
    path: "/users/trade-republic",
    logoHeightClass: "h-[28px]",
  },
  { name: "Canva", path: "/users/canva", logoHeightClass: "h-[23px]" },
  { name: "Cresta", path: "/users/cresta", logoHeightClass: "h-[21px]" },
  { name: "Criteo", path: "/users/criteo", logoHeightClass: "h-[17px]" },
  { name: "DKB", path: "/users/dkb", logoHeightClass: "h-[17px]" },
  {
    name: "Hugging Face",
    path: "/users/hugging-face",
    logoHeightClass: "h-[26px]",
  },
];

export function CustomerLogosWall() {
  const allStories = useWrappedData().usersPages.filter(
    (page: PageData) => page.frontMatter?.showInCustomerIndex !== false,
  ) as Array<CustomerStory>;

  const customerStories = featuredCompanies
    .map((company) => {
      const story = allStories.find(
        (s) => s.route === company.path || s.route === `${company.path}/`,
      );
      return story ? { ...story, company } : null;
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  return (
    <div className="w-full border-y border-line-structure py-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      {customerStories.map((story) => {
        const isHuggingFace = story.company.name === "Hugging Face";
        const logo = story.frontMatter.customerLogo;
        const logoDark = story.frontMatter.customerLogoDark;
        const heightClass = story.company.logoHeightClass;

        return (
          <Link
            key={story.route}
            href={story.route}
            aria-label={`${story.company.name} customer story`}
            className="flex h-7 items-center justify-center opacity-70 hover:opacity-100 transition-opacity no-underline"
          >
            {isHuggingFace ? (
              <Image
                src={huggingfaceMonoLogo}
                alt={`${story.company.name} logo`}
                width={132}
                height={26}
                className={cn(
                  heightClass,
                  "w-auto object-contain grayscale brightness-[0.35] contrast-150 dark:brightness-125 dark:contrast-100",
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
                    width={120}
                    height={28}
                    className={cn(
                      heightClass,
                      "w-auto object-contain grayscale brightness-0 dark:hidden",
                    )}
                    unoptimized
                  />
                  <Image
                    src={logoDark}
                    alt={`${story.company.name} logo`}
                    width={120}
                    height={28}
                    className={cn(
                      heightClass,
                      "hidden w-auto object-contain grayscale brightness-0 invert dark:block",
                    )}
                    unoptimized
                  />
                </>
              ) : (
                <Image
                  src={logo}
                  alt={`${story.company.name} logo`}
                  width={120}
                  height={28}
                  className={cn(
                    heightClass,
                    "w-auto object-contain grayscale brightness-0 dark:invert",
                  )}
                  unoptimized
                />
              ))
            )}
          </Link>
        );
      })}
    </div>
  );
}
