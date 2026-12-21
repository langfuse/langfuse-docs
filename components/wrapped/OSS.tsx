"use client";

import { useMemo, useState } from "react";
import {
  Users,
  MessageSquare,
  GitMerge,
  Search,
  ChevronDown,
  ChevronUp,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import contributorsData from "./data/oss-contributors-2026.json";
import participantsData from "./data/community-participants-2026.json";
import topCommunityData from "./data/top-community-contributors-2026.json";
import { WrappedSection } from "./components/WrappedSection";
import { SectionHeading } from "./components/SectionHeading";
import {
  ContributorTraceCard,
  type TraceContributorExtra,
} from "./ContributorTraceCard";
import { CommunityContributorCharts } from "./CommunityContributorCharts";
import { CommunityTopics } from "./CommunityTopics";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Contributor {
  login: string;
  url: string;
  avatarUrl: string;
  contributions: number;
  issues: number;
  discussions: number;
  repos: string[];
  isTeam: boolean;
}

interface Participant {
  login: string;
  avatarUrl: string;
  prs: number;
  issues: number;
  discussions: number;
  repos: string[];
  isTeam: boolean;
}

interface TopCommunityContributor {
  login: string;
  name: string;
  url: string;
  avatarUrl: string;
  company: string | null;
  location: string | null;
  bio: string | null;
  twitterUsername: string | null;
  prs2026: number;
  prs2025: number;
  issues2026: number;
  issues2025: number;
  discussions2026: number;
  repos: string[];
  highlightPr: {
    title: string;
    url: string;
    repo: string;
    number: number;
  } | null;
}

const contributors = contributorsData as Contributor[];
const participants = participantsData as Record<string, Participant>;
const topCommunity = topCommunityData as TopCommunityContributor[];

interface MetricCardProps {
  value: string;
  label: string;
  delta: string;
  icon?: LucideIcon;
}

function getContributorTitle(p: Participant): {
  title: string;
  tagline: string;
} {
  if (p.prs >= 20) {
    return {
      title: "Merge-Button Regular",
      tagline: "Shipped production code to Langfuse all year long.",
    };
  }
  if (p.repos.length >= 3) {
    return {
      title: "Multi-Repo Builder",
      tagline: "Left fingerprints across multiple Langfuse repositories.",
    };
  }
  if (p.prs >= 5) {
    return {
      title: "Repeat Committer",
      tagline: "Turned ideas and fixes into merged Langfuse PRs.",
    };
  }
  if (p.prs >= 1 && (p.issues > 0 || p.discussions > 0)) {
    return {
      title: "Full-Loop Contributor",
      tagline: "Opened feedback and shipped code to make it happen.",
    };
  }
  if (p.prs >= 1) {
    return {
      title: "Code Shipper",
      tagline: "Your pull request is running in Langfuse.",
    };
  }
  if (p.issues >= 5) {
    return {
      title: "Edge-Case Hunter",
      tagline: "Caught the bugs everyone else missed.",
    };
  }
  if (p.discussions >= 3) {
    return {
      title: "Roadmap Shaper",
      tagline: "Pushed the community forward in GitHub Discussions.",
    };
  }
  if (p.issues >= 1) {
    return {
      title: "Signal Raiser",
      tagline: "Filed real-world feedback that shaped 2026 releases.",
    };
  }
  return {
    title: "Community Voice",
    tagline: "Part of the open-source conversation in 2026.",
  };
}

const topCommunityByLogin = new Map<
  string,
  { person: TopCommunityContributor; rank: number }
>(
  topCommunity.map((person, idx) => [
    person.login.toLowerCase(),
    { person, rank: idx + 1 },
  ]),
);

function getParticipantExtra(p: Participant): TraceContributorExtra {
  const topMatch = topCommunityByLogin.get(p.login.toLowerCase());
  if (topMatch) {
    return {
      name: topMatch.person.name,
      rank: topMatch.rank,
      highlightPr: topMatch.person.highlightPr,
    };
  }
  return {};
}

const sampleHandles = [
  "DavidTraina",
  "coffee4tw",
  "toyayuto",
  "Harsh23Kashyap",
];

const externalCount = contributors.filter((c) => !c.isTeam).length;
const totalParticipantsCount = Object.keys(participants).length;

const ossMetrics: MetricCardProps[] = [
  {
    value: "371",
    label: "PRs merged by external community contributors",
    delta: "+59% vs 2025",
    icon: GitMerge,
  },
  {
    value: Intl.NumberFormat("en-US").format(externalCount),
    label: "External open-source PR contributors",
    delta: "+35% vs 2025",
    icon: Users,
  },
  {
    value: Intl.NumberFormat("en-US").format(totalParticipantsCount),
    label: "Unique GitHub community participants",
    delta: "PRs, issues, discussions",
    icon: MessageSquare,
  },
];

export function CommunityStatsSection({
  inStory = false,
  onNavigateSection,
}: {
  inStory?: boolean;
  onNavigateSection?: (href: string) => void;
}) {
  const inner = (
    <>
      <SectionHeading
        id="community-contributions"
        title="Community contributions"
        subtitle="371 merged pull requests from people outside the team across 8 core repos."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 border-y border-line-structure divide-y sm:divide-y-0 sm:divide-x divide-line-structure">
        {ossMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className={cn(
                "flex flex-col justify-between h-full sm:px-6 sm:first:pl-0 sm:last:pr-0",
                inStory ? "py-4 lg:py-5" : "py-4 lg:py-5",
              )}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div
                  className={cn(
                    "font-medium font-analog tabular-nums text-text-primary leading-none",
                    inStory
                      ? "text-[34px] sm:text-[40px]"
                      : "text-[28px] sm:text-[32px]",
                  )}
                >
                  {metric.value}
                </div>
                <span className="font-mono text-[11.5px] font-medium tabular-nums text-text-tertiary">
                  {metric.delta}
                </span>
              </div>
              <div
                className={cn(
                  "flex items-center gap-2 text-text-secondary",
                  inStory ? "mt-2.5 text-[13px]" : "mt-2 text-[13px]",
                )}
              >
                {Icon && (
                  <Icon className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
                )}
                <span>{metric.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      <CommunityTopics inStory={inStory} />

      {inStory && onNavigateSection && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="small"
            onClick={() => onNavigateSection("#community-charts")}
            wrapperClassName="w-auto"
          >
            Explore helpful charts
          </Button>
          <Button
            variant="secondary"
            size="small"
            onClick={() => onNavigateSection("#community-contributors")}
            wrapperClassName="w-auto"
          >
            Top contributors
          </Button>
          <Button
            variant="secondary"
            size="small"
            onClick={() => onNavigateSection("#your-contributor-card")}
            wrapperClassName="w-auto"
          >
            Your 2026 card
          </Button>
        </div>
      )}
    </>
  );

  if (inStory) return <div>{inner}</div>;
  return <WrappedSection>{inner}</WrappedSection>;
}

export function CommunityChartsSection({
  onSelectContributor,
  inStory = false,
}: {
  onSelectContributor?: (login: string) => void;
  inStory?: boolean;
}) {
  const inner = (
    <>
      <SectionHeading
        id="community-charts"
        title="Community in helpful charts"
        subtitle="Where builders ship from, peak shipping months, shared first names, and default identicons."
      />
      <CommunityContributorCharts
        standalone
        onSelectContributor={onSelectContributor}
      />
    </>
  );

  if (inStory) return <div>{inner}</div>;
  return <WrappedSection>{inner}</WrappedSection>;
}

export function CommunityBuildersSection({
  onSelectContributor,
  inStory = false,
}: {
  onSelectContributor?: (login: string) => void;
  inStory?: boolean;
}) {
  const [filter, setFilter] = useState<"external" | "all">("external");
  const [wallExpanded, setWallExpanded] = useState(false);

  const visibleContributors = useMemo(
    () =>
      filter === "external"
        ? contributors.filter((c) => !c.isTeam)
        : contributors,
    [filter],
  );

  const previewAvatars = useMemo(
    () => contributors.filter((c) => !c.isTeam && c.avatarUrl).slice(0, 8),
    [],
  );

  const inner = (
    <>
      <SectionHeading
        id="community-contributors"
        title="Community contributors"
        subtitle="These people lent us their tokens this year."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 lg:grid-flow-col lg:grid-rows-5 lg:gap-x-10 border-t border-line-structure">
        {topCommunity.map((person, index) => {
          const extraThreads = person.issues2026 + person.discussions2026;
          return (
            <div
              key={person.login}
              className="group border-b border-line-structure h-[54px] flex items-center justify-between gap-3 px-2 -mx-2 rounded-[2px] hover:bg-surface-1/60 focus-within:bg-surface-1/60 transition-colors min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-5 text-[11px] font-mono tabular-nums text-text-tertiary shrink-0">
                  #{index + 1}
                </span>
                <Link
                  href={person.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0"
                >
                  <img
                    src={person.avatarUrl}
                    alt={person.name}
                    className="h-8 w-8 rounded-full object-cover border border-line-structure"
                    loading="lazy"
                  />
                </Link>
                <div className="min-w-0 flex flex-col justify-center">
                  <div
                    className={cn(
                      "flex items-baseline gap-2 min-w-0 transition-transform duration-150",
                      person.highlightPr &&
                        "sm:[@media(hover:hover)]:translate-y-[7px] sm:[@media(hover:hover)]:group-hover:translate-y-0 sm:[@media(hover:hover)]:group-focus-within:translate-y-0",
                    )}
                  >
                    <Link
                      href={person.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[14px] font-medium text-text-primary hover:underline truncate no-underline"
                    >
                      {person.name}
                    </Link>
                    <span className="hidden sm:inline text-[11.5px] font-mono text-text-tertiary truncate [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 transition-opacity duration-150">
                      @{person.login}
                    </span>
                  </div>
                  {person.highlightPr && (
                    <Link
                      href={person.highlightPr.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hidden sm:block text-[11px] text-text-tertiary hover:text-text-primary hover:underline underline-offset-2 truncate no-underline [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-hover:pointer-events-auto [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-focus-within:pointer-events-auto transition-opacity duration-150"
                    >
                      <span className="font-mono text-text-secondary mr-1.5">
                        {person.highlightPr.repo}#{person.highlightPr.number}
                      </span>
                      {person.highlightPr.title}
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 sm:[@media(hover:hover)]:opacity-0 sm:[@media(hover:hover)]:pointer-events-none sm:[@media(hover:hover)]:group-hover:opacity-100 sm:[@media(hover:hover)]:group-hover:pointer-events-auto sm:[@media(hover:hover)]:group-focus-within:opacity-100 sm:[@media(hover:hover)]:group-focus-within:pointer-events-auto transition-opacity duration-150">
                <div className="text-right leading-tight">
                  <span className="font-mono text-[12px] font-medium tabular-nums text-text-primary">
                    {person.prs2026} PRs
                  </span>
                  {extraThreads > 0 && (
                    <span className="hidden xl:inline font-mono text-[11px] tabular-nums text-text-tertiary ml-1.5">
                      +{extraThreads} threads
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectContributor?.(person.login)}
                  aria-label={`View contributor card for ${person.name}`}
                  className="text-[11.5px] text-text-secondary hover:text-text-primary underline-offset-2 hover:underline cursor-pointer"
                >
                  Card
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-y border-line-structure">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex items-center -space-x-1.5 shrink-0">
              {previewAvatars.map((contributor) => (
                <img
                  key={contributor.login}
                  src={contributor.avatarUrl}
                  alt=""
                  aria-hidden="true"
                  className="h-6 w-6 rounded-full object-cover ring-2 ring-surface-bg"
                  loading="lazy"
                />
              ))}
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
              <h3 className="text-[14px] font-medium font-analog text-text-primary">
                Full 2026 contributor wall
              </h3>
              <span className="text-[12px] text-text-tertiary">
                {externalCount} community builders across 8 core repos
              </span>
            </div>
          </div>

          <button
            type="button"
            aria-expanded={wallExpanded}
            aria-controls="full-contributor-wall-list"
            onClick={() => setWallExpanded((open) => !open)}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer shrink-0"
          >
            <span>
              {wallExpanded
                ? "Hide wall"
                : `Show all ${externalCount} builders`}
            </span>
            {wallExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {wallExpanded && (
          <div id="full-contributor-wall-list" className="pt-3">
            <div className="flex items-center justify-end gap-3 text-[12px] mb-2.5">
              <button
                type="button"
                onClick={() => setFilter("external")}
                className={cn(
                  "cursor-pointer transition-colors",
                  filter === "external"
                    ? "font-medium text-text-primary underline underline-offset-4"
                    : "text-text-tertiary hover:text-text-secondary",
                )}
              >
                Community ({externalCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={cn(
                  "cursor-pointer transition-colors",
                  filter === "all"
                    ? "font-medium text-text-primary underline underline-offset-4"
                    : "text-text-tertiary hover:text-text-secondary",
                )}
              >
                All builders ({contributors.length})
              </button>
            </div>
            <div
              className={cn(
                "flex flex-wrap items-center gap-x-2.5 gap-y-1.5 overflow-y-auto pr-1",
                inStory ? "max-h-[155px]" : "max-h-[260px]",
              )}
            >
              {visibleContributors.map((contributor) => (
                <Link
                  key={contributor.login}
                  href={contributor.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[2px] px-1.5 py-0.5 text-[11.5px] text-text-secondary hover:bg-surface-1 hover:text-text-primary transition-colors no-underline"
                  title={`${contributor.contributions} merged PRs in 2026`}
                >
                  {contributor.avatarUrl ? (
                    <img
                      src={contributor.avatarUrl}
                      alt={contributor.login}
                      className="h-4 w-4 rounded-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="h-4 w-4 rounded-full bg-surface-1" />
                  )}
                  <span>@{contributor.login}</span>
                  <span className="text-[10.5px] font-mono text-text-tertiary tabular-nums">
                    {contributor.contributions}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );

  if (inStory) return <div>{inner}</div>;
  return <WrappedSection>{inner}</WrappedSection>;
}

export function ContributorCardSection({
  handleInput,
  onChangeHandle,
  inStory = false,
}: {
  handleInput: string;
  onChangeHandle: (val: string) => void;
  inStory?: boolean;
}) {
  const normalizedQuery = handleInput.trim().replace(/^@/, "").toLowerCase();
  const matchedParticipant =
    normalizedQuery && Object.hasOwn(participants, normalizedQuery)
      ? participants[normalizedQuery]
      : null;

  const badge = matchedParticipant
    ? getContributorTitle(matchedParticipant)
    : null;

  const shareText = matchedParticipant
    ? (() => {
        const parts: string[] = [];
        if (matchedParticipant.prs > 0) {
          parts.push(
            `${matchedParticipant.prs} merged ${matchedParticipant.prs === 1 ? "PR" : "PRs"}`,
          );
        }
        if (matchedParticipant.issues > 0) {
          parts.push(
            `${matchedParticipant.issues} ${matchedParticipant.issues === 1 ? "issue" : "issues"}`,
          );
        }
        if (matchedParticipant.discussions > 0) {
          parts.push(
            `${matchedParticipant.discussions} ${matchedParticipant.discussions === 1 ? "discussion" : "discussions"}`,
          );
        }
        const summary = parts.length > 0 ? parts.join(", ") : "2026 community";
        const repoSuffix =
          matchedParticipant.repos.length > 1
            ? ` across ${matchedParticipant.repos.length} Langfuse repos`
            : "";
        return `My Langfuse Wrapped 2026 (${badge?.title}): ${summary}${repoSuffix}. See yours at https://langfuse.com/wrapped`;
      })()
    : "";

  const inner = (
    <>
      <SectionHeading
        id="your-contributor-card"
        title="Your 2026 contributor card"
        subtitle="Look up any GitHub handle to preview and download a 2026 contributor trace card."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div
          className={cn(
            "flex flex-col gap-3",
            inStory ? "lg:col-span-3" : "lg:col-span-4",
          )}
        >
          <div className="relative">
            <Search className="w-4 h-4 text-text-tertiary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={handleInput}
              onChange={(e) => onChangeHandle(e.target.value)}
              placeholder="Enter GitHub handle (without @)"
              aria-label="GitHub handle"
              className="w-full h-9 pl-9 pr-3 rounded-[2px] border border-line-structure bg-surface-1 text-[13px] text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-line-cta"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-text-tertiary">
            <span>Try:</span>
            {sampleHandles.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => onChangeHandle(sample)}
                className={cn(
                  "px-2 py-0.5 rounded-[2px] border border-line-structure bg-surface-bg hover:bg-surface-1 text-text-secondary hover:text-text-primary transition-colors cursor-pointer",
                  normalizedQuery === sample.toLowerCase() &&
                    "border-line-cta text-text-primary bg-surface-1",
                )}
              >
                @{sample}
              </button>
            ))}
          </div>
          <p className="text-[12px] text-text-tertiary leading-relaxed">
            Covers every PR, issue, and discussion across the 8 core Langfuse
            repositories in 2026.
          </p>
        </div>

        <div className={inStory ? "lg:col-span-9" : "lg:col-span-8"}>
          {matchedParticipant && badge ? (
            <ContributorTraceCard
              participant={matchedParticipant}
              badge={badge}
              extra={getParticipantExtra(matchedParticipant)}
              shareText={shareText}
            />
          ) : (
            <div className="border border-line-structure bg-surface-1 p-6 text-[13px] text-text-secondary">
              No 2026 PR, issue, or discussion found for{" "}
              <span className="font-mono text-text-primary">
                @{normalizedQuery || "..."}
              </span>{" "}
              so far. Try one of the handles on the left, or open a PR before
              Dec 31 to make the final cut.
            </div>
          )}
        </div>
      </div>
    </>
  );

  if (inStory) return <div>{inner}</div>;
  return <WrappedSection>{inner}</WrappedSection>;
}

export function OSS() {
  const [handleInput, setHandleInput] = useState("DavidTraina");

  const selectForCard = (login: string) => {
    setHandleInput(login);
    if (typeof document !== "undefined") {
      document
        .getElementById("your-contributor-card")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      <CommunityStatsSection />
      <CommunityChartsSection onSelectContributor={selectForCard} />
      <CommunityBuildersSection onSelectContributor={selectForCard} />
      <ContributorCardSection
        handleInput={handleInput}
        onChangeHandle={setHandleInput}
      />
    </>
  );
}
