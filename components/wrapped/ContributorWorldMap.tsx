"use client";

import { useMemo, useState } from "react";
import { Globe, MapPin } from "lucide-react";
import locationsData from "./data/contributor-locations-2026.json";
import {
  WORLD_LAND_PATH,
  WORLD_MAP_HEIGHT,
  WORLD_MAP_WIDTH,
  projectLonLat,
} from "./data/world-land-paths";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HubContributor {
  login: string;
  name: string;
  avatarUrl: string;
  prs: number;
  isTeam: boolean;
}

interface ContributorHub {
  id: string;
  label: string;
  country: string;
  region: string;
  lat: number;
  lon: number;
  contributors: HubContributor[];
}

interface RenderedHub extends ContributorHub {
  x: number;
  y: number;
  totalPrs: number;
  filteredContributors: HubContributor[];
  radius: number;
}

const allHubs = locationsData as ContributorHub[];

const REGION_OPTIONS = [
  "All regions",
  "Europe",
  "North America",
  "Asia",
  "South America",
  "Middle East & Central Asia",
] as const;

type RegionFilter = (typeof REGION_OPTIONS)[number];

const ANCHOR_HUB_LABELS: Record<
  string,
  { text: string; dx: number; dy: number; anchor: "start" | "end" | "middle" }
> = {
  "sf-us": { text: "SF", dx: -16, dy: 4, anchor: "end" },
  "nyc-us": { text: "NYC", dx: 15, dy: 4, anchor: "start" },
  "berlin-de": { text: "Berlin", dx: 0, dy: -16, anchor: "middle" },
  "bengaluru-in": { text: "Bengaluru", dx: 13, dy: 4, anchor: "start" },
  "tokyo-jp": { text: "Tokyo", dx: 14, dy: 4, anchor: "start" },
};

const BERLIN_COORDS = projectLonLat(13.405, 52.52);

const GRATICULE_PATHS = (() => {
  const paths: string[] = [];
  // Parallels: -30, 0, 30, 60
  for (const lat of [-30, 0, 30, 60]) {
    const pts: string[] = [];
    for (let lon = -180; lon <= 180; lon += 10) {
      const [x, y] = projectLonLat(lon, lat);
      pts.push(`${pts.length === 0 ? "M" : "L"}${x},${y}`);
    }
    paths.push(pts.join(""));
  }
  // Meridians: -120, -60, 0, 60, 120
  for (const lon of [-120, -60, 0, 60, 120]) {
    const pts: string[] = [];
    for (let lat = -56; lat <= 80; lat += 8) {
      const [x, y] = projectLonLat(lon, lat);
      pts.push(`${pts.length === 0 ? "M" : "L"}${x},${y}`);
    }
    paths.push(pts.join(""));
  }
  return paths;
})();

function buildArcPath(x1: number, y1: number, x2: number, y2: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const lift = Math.min(dist * 0.22, 68);
  return `M${x1},${y1} Q${mx.toFixed(1)},${(my - lift).toFixed(1)} ${x2},${y2}`;
}

export function ContributorWorldMap({
  filter,
  onFilterChange,
  onSelectContributor,
}: {
  filter: "external" | "all";
  onFilterChange: (next: "external" | "all") => void;
  onSelectContributor: (login: string) => void;
}) {
  const [region, setRegion] = useState<RegionFilter>("All regions");
  const [selectedHubId, setSelectedHubId] = useState<string>("berlin-de");
  const [hoveredHubId, setHoveredHubId] = useState<string | null>(null);

  const visibleHubs = useMemo<RenderedHub[]>(() => {
    const filtered: RenderedHub[] = [];
    for (const hub of allHubs) {
      if (region !== "All regions" && hub.region !== region) continue;
      const people =
        filter === "external"
          ? hub.contributors.filter((c) => !c.isTeam)
          : hub.contributors;
      if (people.length === 0) continue;
      const [x, y] = projectLonLat(hub.lon, hub.lat);
      const totalPrs = people.reduce((sum, c) => sum + c.prs, 0);
      const radius = Math.min(4 + Math.sqrt(people.length) * 2.35, 13);
      filtered.push({
        ...hub,
        x,
        y,
        totalPrs,
        filteredContributors: people,
        radius,
      });
    }
    return filtered.sort(
      (a, b) =>
        b.filteredContributors.length - a.filteredContributors.length ||
        b.totalPrs - a.totalPrs,
    );
  }, [filter, region]);

  const summary = useMemo(() => {
    const countries = new Set<string>();
    let builders = 0;
    for (const hub of visibleHubs) {
      countries.add(hub.country);
      builders += hub.filteredContributors.length;
    }
    return {
      builders,
      countries: countries.size,
      hubs: visibleHubs.length,
    };
  }, [visibleHubs]);

  const activeHub = useMemo(() => {
    const targetId = hoveredHubId ?? selectedHubId;
    return visibleHubs.find((h) => h.id === targetId) ?? visibleHubs[0] ?? null;
  }, [hoveredHubId, selectedHubId, visibleHubs]);

  // Draw smaller dots first so larger hubs remain visible, and active hub last on top
  const drawOrder = useMemo(() => {
    return [...visibleHubs].sort((a, b) => {
      if (activeHub && a.id === activeHub.id) return 1;
      if (activeHub && b.id === activeHub.id) return -1;
      return a.radius - b.radius;
    });
  }, [visibleHubs, activeHub]);

  const quickHubs = useMemo(() => visibleHubs.slice(0, 8), [visibleHubs]);

  const connectionArcs = useMemo(() => {
    if (!activeHub) return [];
    if (activeHub.id === "berlin-de") {
      return visibleHubs
        .filter((h) => h.id !== "berlin-de")
        .slice(0, 6)
        .map((h) => ({
          id: `arc-${h.id}`,
          d: buildArcPath(BERLIN_COORDS[0], BERLIN_COORDS[1], h.x, h.y),
        }));
    }
    return [
      {
        id: `arc-${activeHub.id}`,
        d: buildArcPath(
          activeHub.x,
          activeHub.y,
          BERLIN_COORDS[0],
          BERLIN_COORDS[1],
        ),
      },
    ];
  }, [activeHub, visibleHubs]);

  return (
    <div className="border border-t-0 border-line-structure bg-surface-bg">
      <div className="px-5 py-4 lg:px-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-text-tertiary shrink-0" />
            <h3 className="text-[18px] sm:text-[20px] font-medium font-analog text-text-primary leading-[120%]">
              Contributors across the globe
            </h3>
          </div>
          <p className="mt-1 text-[12px] text-text-tertiary">
            {summary.builders}{" "}
            {filter === "external" ? "external contributors" : "builders"} with
            a public GitHub location across {summary.countries}{" "}
            {summary.countries === 1 ? "country" : "countries"} and{" "}
            {summary.hubs} {summary.hubs === 1 ? "hub" : "hubs"}. Click any pin
            to inspect contributors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={filter === "external" ? "primary" : "secondary"}
            size="small"
            wrapperClassName="w-auto"
            onClick={() => onFilterChange("external")}
          >
            Community
          </Button>
          <Button
            variant={filter === "all" ? "primary" : "secondary"}
            size="small"
            wrapperClassName="w-auto"
            onClick={() => onFilterChange("all")}
          >
            All builders
          </Button>
        </div>
      </div>

      <div className="border-t border-line-structure px-5 py-2.5 lg:px-6 flex flex-wrap items-center gap-1.5 bg-surface-1/35">
        {REGION_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setRegion(option)}
            className={cn(
              "px-2.5 py-1 rounded-[2px] border text-[11px] font-medium transition-colors cursor-pointer",
              region === option
                ? "border-line-cta bg-surface-bg text-text-primary"
                : "border-line-structure bg-transparent text-text-tertiary hover:text-text-primary hover:bg-surface-bg/60",
            )}
          >
            {option}
          </button>
        ))}
      </div>

      <div className="relative border-t border-line-structure bg-surface-1/30 px-2 py-3 sm:px-5 sm:py-4">
        <svg
          viewBox={`0 0 ${WORLD_MAP_WIDTH} ${WORLD_MAP_HEIGHT}`}
          role="img"
          aria-label="World map showing 2026 Langfuse contributors by GitHub location"
          className="w-full h-auto block select-none"
        >
          <g fill="none" stroke="var(--line-divider-dash)" strokeWidth={0.6}>
            {GRATICULE_PATHS.map((d, idx) => (
              <path
                key={idx}
                d={d}
                strokeDasharray={idx === 1 ? "none" : "2 4"}
                strokeOpacity={idx === 1 ? 0.65 : 0.45}
              />
            ))}
          </g>

          <path
            d={WORLD_LAND_PATH}
            fill="var(--surface-2)"
            stroke="var(--line-structure)"
            strokeWidth={0.8}
            strokeLinejoin="round"
          />

          <g fill="none" pointerEvents="none">
            {connectionArcs.map((arc) => (
              <path
                key={arc.id}
                d={arc.d}
                stroke="var(--text-links)"
                strokeWidth={1.25}
                strokeOpacity={0.35}
                strokeDasharray="3 3"
              />
            ))}
          </g>

          <g>
            {drawOrder.map((hub) => {
              const isActive = activeHub?.id === hub.id;
              const isTeamOnly = hub.filteredContributors.every(
                (c) => c.isTeam,
              );
              const pinFill = isActive
                ? "var(--text-primary)"
                : isTeamOnly
                  ? "var(--text-code-orange)"
                  : "var(--text-links)";

              return (
                <g
                  key={hub.id}
                  transform={`translate(${hub.x}, ${hub.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${hub.label}: ${hub.filteredContributors.length} contributors, ${hub.totalPrs} merged PRs`}
                  className="cursor-pointer focus:outline-none"
                  onMouseEnter={() => setHoveredHubId(hub.id)}
                  onMouseLeave={() => setHoveredHubId(null)}
                  onFocus={() => setSelectedHubId(hub.id)}
                  onClick={() => setSelectedHubId(hub.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedHubId(hub.id);
                    }
                  }}
                >
                  {isActive && (
                    <circle
                      r={hub.radius + 7}
                      fill="var(--surface-cta-primary)"
                      fillOpacity={0.75}
                      stroke="var(--line-cta)"
                      strokeWidth={1}
                    />
                  )}

                  <circle
                    r={hub.radius + 3}
                    fill={pinFill}
                    fillOpacity={isActive ? 0.14 : 0.16}
                  />

                  <circle
                    r={hub.radius}
                    fill={pinFill}
                    fillOpacity={isActive ? 0.96 : 0.85}
                    stroke="var(--surface-bg)"
                    strokeWidth={1.25}
                  />

                  {hub.filteredContributors.length >= 3 && (
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={hub.radius >= 9 ? 9.5 : 8}
                      fontWeight={600}
                      fill="var(--surface-bg)"
                      style={{
                        fontFamily:
                          "var(--font-geist-mono), ui-monospace, monospace",
                        pointerEvents: "none",
                      }}
                    >
                      {hub.filteredContributors.length}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          <g pointerEvents="none">
            {visibleHubs.map((hub) => {
              const anchorCfg = ANCHOR_HUB_LABELS[hub.id];
              if (!anchorCfg || activeHub?.id === hub.id) return null;
              return (
                <text
                  key={`lbl-${hub.id}`}
                  x={hub.x + anchorCfg.dx}
                  y={hub.y + anchorCfg.dy}
                  textAnchor={anchorCfg.anchor}
                  fontSize={10}
                  fill="var(--text-tertiary)"
                  style={{
                    fontFamily:
                      "var(--font-geist-mono), ui-monospace, monospace",
                  }}
                >
                  {anchorCfg.text}
                </text>
              );
            })}

            {activeHub &&
              (() => {
                const tagText = `${activeHub.label} (${activeHub.filteredContributors.length})`;
                const boxW = Math.max(tagText.length * 6.4 + 16, 86);
                const boxH = 22;
                const clampedX = Math.max(
                  8,
                  Math.min(activeHub.x - boxW / 2, WORLD_MAP_WIDTH - boxW - 8),
                );
                const aboveY = activeHub.y - activeHub.radius - boxH - 12;
                const boxY =
                  aboveY < 8 ? activeHub.y + activeHub.radius + 12 : aboveY;

                return (
                  <g>
                    <rect
                      x={clampedX}
                      y={boxY}
                      width={boxW}
                      height={boxH}
                      rx={2}
                      fill="var(--surface-bg)"
                      stroke="var(--line-cta)"
                      strokeWidth={1}
                    />
                    <text
                      x={clampedX + boxW / 2}
                      y={boxY + boxH / 2 + 0.5}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={10.5}
                      fontWeight={500}
                      fill="var(--text-primary)"
                      style={{
                        fontFamily:
                          "var(--font-geist-mono), ui-monospace, monospace",
                      }}
                    >
                      {tagText}
                    </text>
                  </g>
                );
              })()}
          </g>
        </svg>
      </div>

      {activeHub && (
        <div className="border-t border-line-structure px-5 py-4 lg:px-6 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-text-primary">
                <MapPin className="w-3.5 h-3.5 text-text-tertiary" />
                {activeHub.label}
              </span>
              <span className="rounded-[2px] border border-line-structure bg-surface-1 px-1.5 py-0.5 font-mono text-[11px] text-text-tertiary">
                {activeHub.region}
              </span>
              <span className="text-[12px] text-text-tertiary tabular-nums">
                {activeHub.filteredContributors.length}{" "}
                {activeHub.filteredContributors.length === 1
                  ? "builder"
                  : "builders"}
                , {activeHub.totalPrs}{" "}
                {activeHub.totalPrs === 1 ? "merged PR" : "merged PRs"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {quickHubs.map((hub) => (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setSelectedHubId(hub.id)}
                  className={cn(
                    "px-2 py-0.5 rounded-[2px] border text-[11px] transition-colors cursor-pointer",
                    activeHub.id === hub.id
                      ? "border-line-cta bg-surface-1 text-text-primary font-medium"
                      : "border-line-structure bg-surface-bg text-text-tertiary hover:text-text-primary",
                  )}
                >
                  {hub.label.split(",")[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeHub.filteredContributors.map((person) => (
              <button
                key={person.login}
                type="button"
                onClick={() => onSelectContributor(person.login)}
                className="inline-flex items-center gap-1.5 rounded-full border border-line-structure bg-surface-bg px-2.5 py-1 text-[12px] text-text-secondary hover:bg-surface-1 hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
                title={`View 2026 contributor card for @${person.login}`}
              >
                {person.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={person.avatarUrl}
                    alt={person.login}
                    className="h-4 w-4 rounded-full object-cover"
                    loading="lazy"
                  />
                ) : null}
                <span className="font-medium">@{person.login}</span>
                <span className="font-mono text-[11px] text-text-tertiary tabular-nums">
                  {person.prs}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
