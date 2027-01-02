"use client";

import { usePathname } from "next/navigation";
import React, { useState, useEffect, useMemo, forwardRef } from "react";
import { allAuthors, Author, AuthorHoverCardContent } from "./Authors";
import contributorsData from "@/data/generated/contributors.json";
import excludedContributors from "@/data/excluded-contributors.json";
import Image from "next/image";
import { HoverCard, HoverCardTrigger } from "@/components/ui/hover-card";
import { ArrowUpRight } from "lucide-react";
import TocCommunity from "@/components/TocCommunity";
import { Text } from "@/components/ui/text";
import { getDocsFeedbackIssueUrl } from "@/lib/docs-feedback-url";

// ─── Utility functions ────────────────────────────────────────────────────────

const GITHUB_EDIT_BASE = "https://github.com/langfuse/langfuse-docs/edit/main/";

// Fallback that guesses the source file from the URL. It cannot tell a folder
// index page (`experiments/index.mdx`) from a flat page (`experiments.mdx`), so
// callers should pass the page's real `sourcePath` whenever they have it.
const getGithubEditUrl = (path: string): string | null => {
  const cleanPath = path.split("#")[0].split("?")[0];
  const [, section, ...slugParts] = cleanPath.split("/");

  const sectionToDir: Record<string, string> = {
    docs: "content/docs",
    guides: "content/guides",
    handbook: "content/handbook",
    integrations: "content/integrations",
    "self-hosting": "content/self-hosting",
    academy: "content/academy",
    resources: "content/resources",
    compare: "content/compare",
  };

  const contentDir = sectionToDir[section];
  if (!contentDir) return null;

  const slugPath = slugParts.join("/");
  const filePath = `${contentDir}/${slugPath === "" ? "index" : slugPath}.mdx`;
  return `${GITHUB_EDIT_BASE}${filePath}`;
};

const EXCLUDED_CONTRIBUTORS = new Set(
  excludedContributors.map((username) => username.toLowerCase()),
);

const isExcludedContributor = (username: string): boolean =>
  /\[bot\]$/i.test(username) ||
  EXCLUDED_CONTRIBUTORS.has(username.toLowerCase());

const getContributors = (path: string): string[] => {
  const variants = [
    path,
    path.endsWith("/index") ? path.slice(0, -6) : `${path}/index`,
  ];
  for (const variant of variants) {
    const contributors = (contributorsData as Record<string, string[]>)[
      variant
    ]?.filter((username) => !isExcludedContributor(username));
    if (contributors && contributors.length > 0) return contributors;
  }
  return [];
};

// ─── Types ────────────────────────────────────────────────────────────────────

type ProcessedContributor = {
  username: string;
  name: string;
  title: string;
  image: string;
  profileUrl: string;
  author?: Author;
};

const formatLocalDate = (date: Date): string => {
  return new Intl.DateTimeFormat(navigator.languages, {
    dateStyle: "medium",
  }).format(date);
};

// ─── Contributor card ─────────────────────────────────────────────────────────

const ContributorCardContent = forwardRef<
  HTMLAnchorElement,
  {
    contributor: ProcessedContributor;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>
>(({ contributor, ...props }, ref) => (
  <a
    ref={ref}
    href={contributor.profileUrl}
    target="_blank"
    rel="noopener noreferrer"
    className="flex items-center gap-2.5 py-1 rounded-sm text-text-tertiary hover:text-text-primary transition-opacity"
    {...props}
  >
    <Image
      src={contributor.image}
      width={22}
      height={22}
      className="rounded-full shrink-0"
      alt={contributor.name}
    />
    <span className="text-sm truncate">{contributor.name}</span>
  </a>
));
ContributorCardContent.displayName = "ContributorCardContent";

const ContributorCard = ({
  contributor,
}: {
  contributor: ProcessedContributor;
}) => {
  if (contributor.author) {
    return (
      <HoverCard openDelay={50} closeDelay={50}>
        <HoverCardTrigger asChild>
          <ContributorCardContent contributor={contributor} />
        </HoverCardTrigger>
        <AuthorHoverCardContent author={contributor.author} side="left" />
      </HoverCard>
    );
  }
  return <ContributorCardContent contributor={contributor} />;
};

const LocalizedLastUpdate = ({
  date,
  className,
}: {
  date: Date;
  className?: string;
}) => {
  const [formattedDate, setFormattedDate] = useState("");

  useEffect(() => {
    setFormattedDate(formatLocalDate(date));
  }, [date]);

  return (
    <p className={className}>
      Last edited
      {formattedDate ? ` ${formattedDate}` : null}
    </p>
  );
};

const processContributor = (username: string): ProcessedContributor => {
  const author = Object.values(allAuthors).find((a) => a.github === username);
  if (author) {
    return {
      username,
      name: author.name,
      title: author.title || "Team Member",
      image: author.image ?? `https://github.com/${username}.png?size=64`,
      profileUrl: `https://github.com/${author.github}`,
      author,
    };
  }
  return {
    username,
    name: username,
    title: "Contributor",
    image: `https://github.com/${username}.png?size=64`,
    profileUrl: `https://github.com/${username}`,
  };
};

// ─── Main component ───────────────────────────────────────────────────────────

type DocsTocFooterProps = {
  lastModified?: string;
  /** Repo-relative source file, e.g. `content/academy/experiments/index.mdx`. */
  sourcePath?: string;
};

export const DocsTocFooter = ({
  lastModified,
  sourcePath,
}: DocsTocFooterProps) => {
  const pathname = usePathname() ?? "";
  const currentPath = pathname.split("#")[0].split("?")[0];
  const [showAll, setShowAll] = useState(false);
  const editUrl = sourcePath
    ? `${GITHUB_EDIT_BASE}${sourcePath}`
    : getGithubEditUrl(currentPath);
  const feedbackUrl = getDocsFeedbackIssueUrl(currentPath);
  const lastModifiedDate = useMemo(
    () => (lastModified ? new Date(lastModified) : undefined),
    [lastModified],
  );

  useEffect(() => {
    setShowAll(false);
  }, [currentPath]);

  const contributors = getContributors(currentPath);
  const processedContributors = contributors.map(processContributor);
  const displayedContributors = showAll
    ? processedContributors
    : processedContributors.slice(0, 3);
  const remainingCount = Math.max(0, processedContributors.length - 3);

  return (
    <div className="toc-footer flex flex-col mt-px ml-px !p-0">
      {/* Actions */}
      {(editUrl || feedbackUrl) && (
        <div className="px-2 pt-4 pb-4 mb-px rounded-sm bg-surface-1">
          <Text
            size="s"
            className="font-[580] text-left text-text-primary mb-3"
          >
            Actions
          </Text>
          <div className="flex flex-col gap-1.5">
            {feedbackUrl && (
              <a
                href={feedbackUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="flex gap-1 items-center text-sm transition-colors text-text-tertiary hover:text-text-primary"
              >
                Give us feedback
                <ArrowUpRight size={13} className="shrink-0" />
              </a>
            )}
            {editUrl && (
              <a
                href={editUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="text-sm transition-colors text-text-tertiary hover:text-text-primary"
              >
                Edit this page on GitHub
              </a>
            )}
          </div>
        </div>
      )}

      {/* Contributors */}
      {processedContributors.length > 0 && (
        <div className="px-2 pt-4 pb-4 mb-px rounded-sm bg-surface-1">
          <Text
            size="s"
            className="font-[580] text-left text-text-primary mb-3"
          >
            Contributors
          </Text>
          {lastModifiedDate && (
            <LocalizedLastUpdate
              date={lastModifiedDate}
              className="mb-3 text-xs text-text-tertiary"
            />
          )}
          <div className="flex flex-col gap-1">
            {displayedContributors.map((contributor) => (
              <React.Fragment key={contributor.username}>
                <ContributorCard contributor={contributor} />
              </React.Fragment>
            ))}
            {remainingCount > 0 && !showAll && (
              <button
                onClick={() => setShowAll(true)}
                className="py-1 text-xs text-left transition-colors cursor-pointer text-text-tertiary hover:text-text-primary"
              >
                +{remainingCount} more
              </button>
            )}
          </div>
        </div>
      )}

      {/* Community */}
      <TocCommunity className="rounded-t-sm bg-surface-1 mb-px" />
    </div>
  );
};
