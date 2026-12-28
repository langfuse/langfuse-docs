"use client";

import { useMemo, useState } from "react";
import {
  Users,
  MessageSquare,
  GitMerge,
  Search,
  ExternalLink,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import contributorsData from "./data/oss-contributors-2026.json";
import participantsData from "./data/community-participants-2026.json";
import topCommunityData from "./data/top-community-contributors-2026.json";
import authorsData from "@/data/authors.json";
import { WrappedSection } from "./components/WrappedSection";
import { SectionHeading } from "./components/SectionHeading";
import { WrappedStatTile } from "./components/WrappedStatTile";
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
  hoverFact?: string;
  icon?: LucideIcon;
}

function getTopContributorYoYBadge(c: TopCommunityContributor): string {
  if (c.prs2025 === 0) return "New in 2026";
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

const teamNameByLogin = new Map<string, string>(
  Object.values(
    authorsData as Record<string, { name?: string; github?: string }>,
  )
    .filter((author): author is { name: string; github: string } =>
      Boolean(author.github && author.name),
    )
    .map((author) => [author.github.toLowerCase(), author.name]),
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
  const teamName = teamNameByLogin.get(p.login.toLowerCase());
  if (teamName) {
    return { name: teamName };
  }
  return {};
}

const sampleHandles = [
  "marcklingen",
  "maxdeichmann",
  "marliessophie",
  "hassiebp",
];

const externalCount = contributors.filter((c) => !c.isTeam).length;
const totalParticipantsCount = Object.keys(participants).length;

const ossMetrics: MetricCardProps[] = [
  {
    value: "371",
    label: "PRs merged by external community contributors",
    delta: "+59% vs 2025",
    hoverFact: "More than 1 community PR merged every day!",
    icon: GitMerge,
  },
  {
    value: Intl.NumberFormat("en-US").format(externalCount),
    label: "External open-source PR contributors",
    delta: "+35% vs 2025",
    hoverFact: "Almost 5 external builders shipping every week!",
    icon: Users,
  },
  {
    value: Intl.NumberFormat("en-US").format(totalParticipantsCount),
    label: "Unique GitHub community participants",
    delta: "PRs, issues, discussions",
    hoverFact: "Over 4 community builders pitching in every day!",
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
        subtitle="371 merged pull requests from Langfuse OSS contributors across 8 core repos."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 border-y border-line-structure divide-y sm:divide-y-0 sm:divide-x divide-line-structure">
        {ossMetrics.map((metric) => (
          <WrappedStatTile
            key={metric.label}
            value={metric.value}
            delta={metric.delta}
            label={metric.label}
            hoverFact={metric.hoverFact}
            icon={metric.icon}
            className="px-4 sm:px-5"
          />
        ))}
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

const INITIAL_WALL_COUNT = 26;

export function CommunityBuildersSection({
  onSelectContributor,
  inStory = false,
}: {
  onSelectContributor?: (login: string) => void;
  inStory?: boolean;
}) {
  const [filter, setFilter] = useState<"external" | "all">("external");
  const [showAllWall, setShowAllWall] = useState(false);

  const visibleContributors = useMemo(
    () =>
      filter === "external"
        ? contributors.filter((c) => !c.isTeam)
        : contributors,
    [filter],
  );

  const displayedContributors = useMemo(
    () =>
      showAllWall
        ? visibleContributors
        : visibleContributors.slice(0, INITIAL_WALL_COUNT),
    [showAllWall, visibleContributors],
  );

  const topFive = useMemo(() => topCommunity.slice(0, 5), []);

  const inner = (
    <>
      <SectionHeading
        id="community-contributors"
        title="Community contributors"
        subtitle="Top 5 external builders in 2026, and everyone who put their tokens to work this year."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 items-stretch border-t border-line-structure">
        {topFive.map((person, index) => {
          const yoyBadge = getTopContributorYoYBadge(person);
          const activityParts: string[] = [];
          if (person.issues2026 > 0) {
            activityParts.push(
              `${person.issues2026} ${person.issues2026 === 1 ? "issue" : "issues"}`,
            );
          }
          if (person.discussions2026 > 0) {
            activityParts.push(`${person.discussions2026} disc.`);
          }
          const activityDetail =
            activityParts.length > 0
              ? activityParts.join(", ")
              : person.prs2025 > 0
                ? `${person.prs2025} PRs in 2025`
                : `Across ${person.repos.length} ${person.repos.length === 1 ? "repo" : "repos"}`;
          const repoLabel =
            person.repos.length > 1
              ? `${person.repos[0]} +${person.repos.length - 1}`
              : person.repos[0];

          return (
            <div
              key={person.login}
              className="border-b border-line-structure xl:border-r xl:[&:nth-child(5n)]:border-r-0 p-3 flex flex-col gap-2 h-full min-w-0"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono tabular-nums text-text-tertiary">
                <span>#{index + 1}</span>
                <span className="truncate">{yoyBadge}</span>
              </div>

              <div className="flex items-start gap-2 min-w-0 min-h-[42px]">
                <Link
                  href={person.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 mt-0.5"
                >
                  <img
                    src={person.avatarUrl}
                    alt={person.name}
                    className="h-8 w-8 rounded-full object-cover border border-line-structure"
                    loading="lazy"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={person.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-[13px] font-medium text-text-primary hover:underline no-underline leading-snug"
                  >
                    {person.name}
                  </Link>
                  <Link
                    href={person.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-text-secondary hover:text-text-primary no-underline max-w-full mt-0.5"
                  >
                    <span className="truncate">@{person.login}</span>
                    <ExternalLink className="w-2.5 h-2.5 shrink-0 text-text-tertiary" />
                  </Link>
                </div>
              </div>

              <div className="pt-2 border-t border-line-structure/60">
                <div className="font-mono text-[14px] font-medium tabular-nums text-text-primary leading-none">
                  {person.prs2026} PRs
                </div>
                <div className="text-[11px] text-text-tertiary truncate mt-1">
                  {activityDetail}
                </div>
              </div>

              {person.highlightPr ? (
                <Link
                  href={person.highlightPr.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex flex-col justify-start rounded-[2px] bg-surface-1/70 hover:bg-surface-1 px-2 py-1.5 text-[11px] text-text-secondary hover:text-text-primary transition-colors no-underline"
                >
                  <span className="font-mono text-[10px] text-text-tertiary truncate">
                    {person.highlightPr.repo}#{person.highlightPr.number}
                  </span>
                  <span className="line-clamp-3 text-text-secondary mt-0.5 leading-snug">
                    {person.highlightPr.title}
                  </span>
                </Link>
              ) : (
                <div className="flex-1" aria-hidden="true" />
              )}

              <div className="mt-auto pt-1 flex items-center justify-between gap-2 text-[11px]">
                <span
                  className="font-mono text-[10.5px] text-text-tertiary truncate"
                  title={person.repos.join(", ")}
                >
                  {repoLabel}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectContributor?.(person.login)}
                  aria-label={`View contributor card for ${person.name}`}
                  className="text-[11px] font-medium text-text-secondary hover:text-text-primary underline-offset-2 hover:underline cursor-pointer shrink-0"
                >
                  View card
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h3 className="text-[16px] font-medium font-analog text-text-primary">
              Full 2026 contributor wall
            </h3>
            <p className="text-[12px] text-text-tertiary">
              Every GitHub builder with a merged PR across the 8 core repos in
              2026
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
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

        <div
          className={cn(
            "flex flex-wrap items-center gap-1.5 sm:gap-2",
            showAllWall &&
              (inStory
                ? "max-h-[195px] overflow-y-auto pr-1"
                : "max-h-[320px] overflow-y-auto pr-1"),
          )}
        >
          {displayedContributors.map((contributor) => (
            <Link
              key={contributor.login}
              href={contributor.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-line-structure px-2 py-0.5 text-[11.5px] text-text-secondary hover:bg-surface-1 hover:text-text-primary transition-colors no-underline"
              title={`${contributor.contributions} merged PRs in 2026`}
            >
              {contributor.avatarUrl ? (
                <img
                  src={contributor.avatarUrl}
                  alt={contributor.login}
                  className="h-4.5 w-4.5 rounded-full object-cover"
                  loading="lazy"
                />
              ) : (
                <span className="h-4.5 w-4.5 rounded-full bg-surface-1" />
              )}
              <span className="font-medium">@{contributor.login}</span>
              <span className="text-[10.5px] text-text-tertiary tabular-nums">
                {contributor.contributions}
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {visibleContributors.length > INITIAL_WALL_COUNT ? (
            <Button
              variant="secondary"
              size="small"
              wrapperClassName="w-auto"
              onClick={() => setShowAllWall((open) => !open)}
            >
              {showAllWall
                ? "Show fewer"
                : `Show all ${visibleContributors.length}`}
            </Button>
          ) : (
            <span />
          )}
          <p className="text-[11.5px] text-text-tertiary">
            Want to be removed?{" "}
            <Link
              href="https://github.com/langfuse/langfuse-docs/issues/new?title=Remove+my+profile+from+Langfuse+Wrapped+2026"
              target="_blank"
              rel="noopener noreferrer"
              className="text-text-secondary hover:text-text-primary underline underline-offset-2"
            >
              Open an issue
            </Link>
            .
          </p>
        </div>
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
                @{normalizedQuery || "…"}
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
  const [handleInput, setHandleInput] = useState("marcklingen");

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
