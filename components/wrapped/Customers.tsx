"use client";

import Image from "next/image";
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
    <div className="w-full flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      {customerStories.map((story) => {
        const isHuggingFace = story.company.name === "Hugging Face";
        const logo = story.frontMatter.customerLogo;
        const logoDark = story.frontMatter.customerLogoDark;

        return (
          <div
            key={story.route}
            className="flex h-6 items-center justify-center"
          >
            {isHuggingFace ? (
              <Image
                src={huggingfaceMonoLogo}
                alt={`${story.company.name} logo`}
                width={108}
                height={20}
                className="h-5 w-auto max-w-[108px] object-contain grayscale brightness-[0.38] contrast-150 opacity-75 dark:brightness-125 dark:contrast-100"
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
                    className="h-5 w-auto max-w-[104px] object-contain grayscale brightness-0 opacity-70 dark:hidden"
                    unoptimized
                  />
                  <Image
                    src={logoDark}
                    alt={`${story.company.name} logo`}
                    width={108}
                    height={20}
                    className="hidden h-5 w-auto max-w-[104px] object-contain grayscale brightness-0 invert opacity-70 dark:block"
                    unoptimized
                  />
                </>
              ) : (
                <Image
                  src={logo}
                  alt={`${story.company.name} logo`}
                  width={108}
                  height={20}
                  className="h-5 w-auto max-w-[104px] object-contain grayscale brightness-0 opacity-70 dark:invert"
                  unoptimized
                />
              ))
            )}
          </div>
        );
      })}
    </div>
  );
}
