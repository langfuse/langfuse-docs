"use client";

import Image from "next/image";
import Link from "next/link";
import huggingfaceMonoLogo from "../home/img/huggingface.svg";
import { useWrappedData, type PageData } from "./WrappedDataContext";

interface CustomerStory {
  route: string;
  frontMatter: {
    title: string;
    customerLogo?: string;
    customerLogoDark?: string;
    showInCustomerIndex?: boolean;
  };
}

const featuredCompanies: Array<{ name: string; path: string }> = [
  { name: "Ramp", path: "/users/ramp" },
  { name: "Trade Republic", path: "/users/trade-republic" },
  { name: "Canva", path: "/users/canva" },
  { name: "Cresta", path: "/users/cresta" },
  { name: "Criteo", path: "/users/criteo" },
  { name: "DKB", path: "/users/dkb" },
  { name: "Hugging Face", path: "/users/hugging-face" },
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

        return (
          <Link
            key={story.route}
            href={story.route}
            aria-label={`${story.company.name} customer story`}
            className="flex h-6 items-center justify-center opacity-70 hover:opacity-100 transition-opacity no-underline"
          >
            {isHuggingFace ? (
              <Image
                src={huggingfaceMonoLogo}
                alt={`${story.company.name} logo`}
                width={108}
                height={20}
                className="h-5 w-auto max-w-[108px] object-contain grayscale brightness-[0.38] contrast-150 dark:brightness-125 dark:contrast-100"
                unoptimized
              />
            ) : (
              logo &&
              (logoDark ? (
                <>
                  <Image
                    src={logo}
                    alt={`${story.company.name} logo`}
                    width={108}
                    height={20}
                    className="h-5 w-auto max-w-[104px] object-contain grayscale brightness-0 dark:hidden"
                    unoptimized
                  />
                  <Image
                    src={logoDark}
                    alt={`${story.company.name} logo`}
                    width={108}
                    height={20}
                    className="hidden h-5 w-auto max-w-[104px] object-contain grayscale brightness-0 invert dark:block"
                    unoptimized
                  />
                </>
              ) : (
                <Image
                  src={logo}
                  alt={`${story.company.name} logo`}
                  width={108}
                  height={20}
                  className="h-5 w-auto max-w-[104px] object-contain grayscale brightness-0 dark:invert"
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
