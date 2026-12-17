"use client";

import { useMemo, useRef, useState } from "react";
import { useInView, motion } from "framer-motion";
import {
  Users,
  GitPullRequest,
  MessageSquare,
  GitMerge,
  ExternalLink,
  Search,
  MapPin,
  Building2,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import contributorsData from "./data/oss-contributors-2026.json";
import participantsData from "./data/community-participants-2026.json";
import topCommunityData from "./data/top-community-contributors-2026.json";
import { WrappedSection } from "./components/WrappedSection";
import { WrappedGrid, WrappedGridItem } from "./components/WrappedGrid";
import { SectionHeading } from "./components/SectionHeading";
import { HoverStars } from "./components/HoverStars";
import {
  ContributorTraceCard,
  type TraceContributorExtra,
} from "./ContributorTraceCard";
import { ContributorWorldMap } from "./ContributorWorldMap";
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

function MetricCard({ value, label, delta, icon: Icon }: MetricCardProps) {
  return (
    <div className="p-5 lg:p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-medium font-analog text-[28px] sm:text-[32px] tabular-nums text-text-primary">
            {value}
          </div>
          <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 text-[12px] font-medium tabular-nums text-text-primary">
            {delta}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-[14px] font-normal text-text-secondary">
          {Icon && (
            <div className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 flex items-center justify-center w-6 h-6">
              <Icon className="w-3.5 h-3.5 text-text-tertiary" />
            </div>
          )}
          <span>{label}</span>
        </div>
      </div>
    </div>
  );
}

function getTopContributorYoYBadge(c: TopCommunityContributor): string {
  if (c.prs2025 === 0) return "New";
  if (c.prs2026 >= c.prs2025 * 1.5) {
    return `${(c.prs2026 / c.prs2025).toFixed(1)}x vs 2025`;
  }
  return "2nd year";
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

const sortedExternalActivityTotals = Object.values(participants)
  .filter((p) => !p.isTeam)
  .map((p) => p.prs * 5 + p.issues * 2 + p.discussions)
  .sort((a, b) => b - a);

function getParticipantExtra(p: Participant): TraceContributorExtra {
  const topMatch = topCommunityByLogin.get(p.login.toLowerCase());
  if (topMatch) {
    return {
      name: topMatch.person.name,
      rank: topMatch.rank,
      highlightPr: topMatch.person.highlightPr,
    };
  }
  if (p.isTeam) {
    return {};
  }
  const score = p.prs * 5 + p.issues * 2 + p.discussions;
  const ahead = sortedExternalActivityTotals.filter((s) => s > score).length;
  const pct =
    ((ahead + 1) / Math.max(sortedExternalActivityTotals.length, 1)) * 100;
  let percentileLabel = "OSS 2026";
  if (pct <= 1) percentileLabel = "Top 1%";
  else if (pct <= 5) percentileLabel = "Top 5%";
  else if (pct <= 10) percentileLabel = "Top 10%";
  else if (pct <= 25) percentileLabel = "Top 25%";
  return { percentileLabel };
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
    value: "359",
    label: "PRs merged by external community contributors",
    delta: "+53% vs 2025",
    icon: GitMerge,
  },
  {
    value: Intl.NumberFormat("en-US").format(externalCount),
    label: "External open-source PR contributors",
    delta: "+34% vs 2025",
    icon: Users,
  },
  {
    value: Intl.NumberFormat("en-US").format(totalParticipantsCount),
    label: "Unique GitHub community participants",
    delta: "PRs, issues, discussions",
    icon: MessageSquare,
  },
  {
    value: "8,711",
    label: "Total merged PRs across 7 core repos",
    delta: "2.2x vs 2025",
    icon: GitPullRequest,
  },
];

export function OSS() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardSectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-80px" });
  const [filter, setFilter] = useState<"external" | "all">("external");
  const [handleInput, setHandleInput] = useState("DavidTraina");

  const visibleContributors = useMemo(
    () =>
      filter === "external"
        ? contributors.filter((c) => !c.isTeam)
        : contributors,
    [filter],
  );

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

  const selectForCard = (login: string) => {
    setHandleInput(login);
    cardSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <WrappedSection>
      <SectionHeading
        id="community-contributions"
        title="Community contributions"
        subtitle="359 pull requests from people outside the team. A few people also posted about Langfuse online."
      />

      <WrappedGrid className="!grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-4">
        {ossMetrics.map((metric) => (
          <WrappedGridItem key={metric.label}>
            <MetricCard {...metric} />
          </WrappedGridItem>
        ))}
      </WrappedGrid>

      <ContributorWorldMap
        filter={filter}
        onFilterChange={setFilter}
        onSelectContributor={selectForCard}
      />

      <div className="border border-t-0 border-line-structure bg-surface-bg px-5 py-4 lg:px-6 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[20px] sm:text-[22px] font-medium font-analog text-text-primary leading-[120%]">
          Top 10 community contributors
        </h3>
        <span className="text-[12px] text-text-tertiary">
          External open-source builders ranked by merged PRs across Langfuse
          repositories in 2026
        </span>
      </div>

      <WrappedGrid className="!grid-cols-1 sm:!grid-cols-2 xl:!grid-cols-5 !border-t-0 -mt-px">
        {topCommunity.map((person, index) => {
          const yoyBadge = getTopContributorYoYBadge(person);
          const extraActivity: string[] = [];
          if (person.issues2026 > 0) {
            extraActivity.push(
              `${person.issues2026} ${person.issues2026 === 1 ? "issue" : "issues"}`,
            );
          }
          if (person.discussions2026 > 0) {
            extraActivity.push(`${person.discussions2026} disc.`);
          }

          return (
            <WrappedGridItem key={person.login}>
              <div className="p-3.5 lg:p-4 flex flex-col justify-between gap-2.5 h-full">
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Link
                        href={person.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0"
                      >
                        <img
                          src={person.avatarUrl}
                          alt={person.name}
                          className="h-9 w-9 rounded-full object-cover border border-line-structure"
                          loading="lazy"
                        />
                      </Link>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[11px] font-mono text-text-tertiary tabular-nums">
                            #{index + 1}
                          </span>
                          <Link
                            href={person.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[14px] font-medium text-text-primary hover:underline truncate no-underline"
                          >
                            {person.name}
                          </Link>
                        </div>
                        <Link
                          href={person.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] text-text-secondary hover:text-text-primary no-underline max-w-full"
                        >
                          <span className="truncate">@{person.login}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0 text-text-tertiary" />
                        </Link>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-text-primary">
                      {yoyBadge}
                    </span>
                  </div>

                  {(person.company || person.location) && (
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-text-tertiary">
                      {person.company && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Building2 className="w-3 h-3 shrink-0" />
                          <span className="truncate">{person.company}</span>
                        </span>
                      )}
                      {person.location && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{person.location}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {person.highlightPr && (
                    <Link
                      href={person.highlightPr.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-[2px] border border-line-structure bg-surface-1 px-2.5 py-1.5 text-[11px] text-text-secondary hover:text-text-primary transition-colors no-underline"
                    >
                      <span className="font-mono text-text-tertiary">
                        {person.highlightPr.repo}#{person.highlightPr.number}
                      </span>
                      <span className="block line-clamp-1 text-text-secondary mt-0.5">
                        {person.highlightPr.title}
                      </span>
                    </Link>
                  )}
                </div>

                <div className="pt-2 border-t border-line-structure flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                  <div className="text-text-tertiary">
                    <span className="font-medium tabular-nums text-text-primary">
                      {person.prs2026} PRs
                    </span>
                    {extraActivity.length > 0 && (
                      <span>, {extraActivity.join(", ")}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => selectForCard(person.login)}
                    className="text-[11px] font-medium text-text-secondary hover:text-text-primary underline-offset-2 hover:underline cursor-pointer"
                  >
                    View card
                  </button>
                </div>
              </div>
            </WrappedGridItem>
          );
        })}
      </WrappedGrid>

      <div
        ref={containerRef}
        className="relative group border border-t-0 border-line-structure bg-surface-bg p-5 lg:p-6"
      >
        <HoverStars />
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-[18px] font-medium font-analog text-text-primary">
              Full 2026 contributor wall
            </h3>
            <p className="text-[12px] text-text-tertiary">
              Every GitHub builder with a merged PR across the 7 core Langfuse
              repositories in 2026.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={filter === "external" ? "primary" : "secondary"}
              size="small"
              wrapperClassName="w-auto"
              onClick={() => setFilter("external")}
            >
              Community ({externalCount})
            </Button>
            <Button
              variant={filter === "all" ? "primary" : "secondary"}
              size="small"
              wrapperClassName="w-auto"
              onClick={() => setFilter("all")}
            >
              All builders ({contributors.length})
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 max-h-[300px] overflow-y-auto pr-1">
          {visibleContributors.map((contributor, index) => (
            <motion.div
              key={contributor.login}
              initial={{ opacity: 0, y: 8 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
              transition={{
                duration: 0.25,
                delay: Math.min(index * 0.008, 0.4),
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <Link
                href={contributor.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-line-structure px-2 py-1 text-[12px] text-text-secondary hover:bg-surface-1 hover:text-text-primary transition-colors no-underline"
                title={`${contributor.contributions} merged PRs in 2026`}
              >
                {contributor.avatarUrl ? (
                  <img
                    src={contributor.avatarUrl}
                    alt={contributor.login}
                    className="h-5 w-5 rounded-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="h-5 w-5 rounded-full bg-surface-1" />
                )}
                <span className="font-medium">@{contributor.login}</span>
                <span className="text-[11px] text-text-tertiary tabular-nums">
                  {contributor.contributions}
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      <div
        ref={cardSectionRef}
        className="border border-t-0 border-line-structure bg-surface-bg p-5 lg:p-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 flex flex-col gap-3">
            <h3 className="text-[22px] sm:text-[26px] font-medium font-analog text-text-primary leading-[115%]">
              Your 2026 contributor card
            </h3>
            <p className="text-[13px] text-text-secondary leading-relaxed">
              Look up any GitHub handle to preview and download a 2026
              contributor trace card.
            </p>
            <div className="relative">
              <Search className="w-4 h-4 text-text-tertiary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={handleInput}
                onChange={(e) => setHandleInput(e.target.value)}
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
                  onClick={() => setHandleInput(sample)}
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
          </div>

          <div className="lg:col-span-8">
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
                so far (December ongoing). Try one of the handles on the left,
                or open a PR before Dec 31 to make the final cut.
              </div>
            )}
          </div>
        </div>
      </div>
    </WrappedSection>
  );
}
