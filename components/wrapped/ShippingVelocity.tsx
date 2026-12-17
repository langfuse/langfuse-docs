"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  GitPullRequest,
  GitCommitHorizontal,
  Rocket,
  Plug,
  type LucideIcon,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList,
} from "recharts";
import { WrappedGrid, WrappedGridItem } from "./components/WrappedGrid";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface VelocityMetric {
  value: string;
  label: string;
  delta: string;
  previous: string;
  icon: LucideIcon;
  className?: string;
}

const velocityMetrics: VelocityMetric[] = [
  {
    value: "8,711",
    label: "Merged PRs across 7 core repos — over 1 every hour",
    delta: "2.2x vs 2025",
    previous: "2025 full year: 3,981 (25/day vs 11/day in 2025)",
    icon: GitPullRequest,
  },
  {
    value: "9,779",
    label: "Total commits across 7 core repos — 28 every day",
    delta: "1.6x vs 2025",
    previous: "2025 full year: 6,131 (6,348 in langfuse/langfuse, 2.3x)",
    icon: GitCommitHorizontal,
  },
  {
    value: "133",
    label: "Shipped changelog launches — 1 every 2.6 days",
    delta: "+17% vs 2025",
    previous: "2025 full year: 114 (239 server releases vs 236)",
    icon: Rocket,
    className: "sm:col-span-2 lg:col-span-1",
  },
];

interface TeamJoiner {
  name: string;
  role: string;
  image: string;
}

interface PrMonthDatum {
  month: string;
  fullMonth: string;
  y2025: number;
  y2026: number;
  joiners: TeamJoiner[];
}

// Monthly merged PRs in langfuse/langfuse: 2025 vs 2026 (Dec 2026 covers Dec 1-14)
// Stacked portraits reflect team members who joined Langfuse in each month of 2026
const prsMonthlyData: PrMonthDatum[] = [
  { month: "Jan", fullMonth: "January", y2025: 221, y2026: 172, joiners: [] },
  { month: "Feb", fullMonth: "February", y2025: 173, y2026: 215, joiners: [] },
  {
    month: "Mar",
    fullMonth: "March",
    y2025: 184,
    y2026: 250,
    joiners: [
      {
        name: "Annabell Schäfer",
        role: "Product Marketing Engineer",
        image: "/images/people/annabellschafer.jpg",
      },
      {
        name: "Tobias Wochinger",
        role: "Product Engineer",
        image: "/images/people/tobiaswochinger.jpg",
      },
    ],
  },
  {
    month: "Apr",
    fullMonth: "April",
    y2025: 137,
    y2026: 232,
    joiners: [
      {
        name: "Ben Bachem",
        role: "Product Engineer",
        image: "/images/people/benbachem.jpg",
      },
      {
        name: "Mark Salpeter",
        role: "Product Engineer",
        image: "/images/people/marksalpeter.jpg",
      },
    ],
  },
  {
    month: "May",
    fullMonth: "May",
    y2025: 167,
    y2026: 252,
    joiners: [
      {
        name: "Niklas Semmler",
        role: "Backend Engineer",
        image: "/images/people/niklassemmler.jpg",
      },
    ],
  },
  {
    month: "Jun",
    fullMonth: "June",
    y2025: 172,
    y2026: 453,
    joiners: [
      {
        name: "Nikita Kabardin",
        role: "Frontend Engineer",
        image: "/images/people/nikitakabardin.jpg",
      },
      {
        name: "Milana Gurbanova",
        role: "Integrations Engineer",
        image: "/images/people/milanagurbanova.jpg",
      },
      {
        name: "Vera Yap",
        role: "Recruiting",
        image: "/images/people/verayap.jpg",
      },
    ],
  },
  {
    month: "Jul",
    fullMonth: "July",
    y2025: 237,
    y2026: 657,
    joiners: [
      {
        name: "Lysander Kiesel",
        role: "Product Engineer",
        image: "/images/people/lysanderkiesel.jpeg",
      },
      {
        name: "Trang Nguyen",
        role: "Product Designer",
        image: "/images/people/trangnguyen.jpg",
      },
    ],
  },
  {
    month: "Aug",
    fullMonth: "August",
    y2025: 209,
    y2026: 643,
    joiners: [
      {
        name: "Hande Kafkas",
        role: "Growth Engineer",
        image: "/images/people/handekafkas.jpg",
      },
    ],
  },
  {
    month: "Sep",
    fullMonth: "September",
    y2025: 209,
    y2026: 739,
    joiners: [
      {
        name: "Tobias Klesel",
        role: "Product Engineer",
        image: "/images/people/tobiasklesel-avatar.jpg",
      },
      {
        name: "Doneyli De Jesus",
        role: "Solution Architect",
        image: "/images/people/doneylidej.jpg",
      },
      {
        name: "Muhammad Ali",
        role: "Solution Architect",
        image: "/images/people/muhammadali.jpg",
      },
      {
        name: "Boris Michel",
        role: "Solution Architect",
        image: "/images/people/borismichel.jpg",
      },
    ],
  },
  {
    month: "Oct",
    fullMonth: "October",
    y2025: 301,
    y2026: 873,
    joiners: [
      {
        name: "Jordi Bosch",
        role: "Backend Engineer",
        image: "/images/people/jordibosch.jpg",
      },
      {
        name: "Abdallah Othman",
        role: "Growth Engineer",
        image: "/images/people/abdallahothman.jpg",
      },
    ],
  },
  {
    month: "Nov",
    fullMonth: "November",
    y2025: 334,
    y2026: 1116,
    joiners: [
      {
        name: "Jesse Lovelace",
        role: "Solution Architect",
        image: "/images/people/jesselovelace.jpg",
      },
    ],
  },
  { month: "Dec*", fullMonth: "December", y2025: 239, y2026: 548, joiners: [] },
];

const totalNewJoiners2026 = prsMonthlyData.reduce(
  (sum, d) => sum + d.joiners.length,
  0,
);

function renderStackedJoiners(props: {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  index?: number;
}) {
  const { index } = props;
  if (typeof index !== "number") return null;
  const datum = prsMonthlyData[index];
  if (!datum || datum.joiners.length === 0) return null;

  const x = Number(props.x ?? 0);
  const y = Number(props.y ?? 0);
  const width = Number(props.width ?? 0);
  const cx = x + width / 2;

  const radius = width < 14 ? 9 : width < 20 ? 11 : 13;
  const pitch = radius * 1.85;
  const bottomGap = radius + 6;

  return (
    <g>
      {datum.joiners.map((person, i) => {
        const cy = y - bottomGap - i * pitch;
        const clipId = `wrapped-joiner-clip-${index}-${i}`;
        return (
          <g key={person.name}>
            <title>
              {`${person.name} (${person.role}) — joined ${datum.fullMonth} 2026`}
            </title>
            <defs>
              <clipPath id={clipId}>
                <circle cx={cx} cy={cy} r={radius} />
              </clipPath>
            </defs>
            <circle
              cx={cx}
              cy={cy}
              r={radius + 1.5}
              fill="var(--surface-bg)"
              stroke="var(--line-structure)"
              strokeWidth={1}
            />
            <image
              href={person.image}
              x={cx - radius}
              y={cy - radius}
              width={radius * 2}
              height={radius * 2}
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
          </g>
        );
      })}
    </g>
  );
}

function PrMonthlyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: PrMonthDatum }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;

  return (
    <div className="rounded-[2px] border border-line-structure bg-surface-bg p-3 text-[12px] shadow-sm min-w-[200px]">
      <div className="font-medium text-text-primary mb-1.5">
        {datum.fullMonth} {datum.month === "Dec*" ? "(ongoing)" : ""}
      </div>
      <div className="flex items-center justify-between gap-4 text-text-primary tabular-nums">
        <span>2026 merged PRs</span>
        <span className="font-medium">
          {Intl.NumberFormat("en-US").format(datum.y2026)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 text-text-tertiary tabular-nums">
        <span>2025 merged PRs</span>
        <span>{Intl.NumberFormat("en-US").format(datum.y2025)}</span>
      </div>

      {datum.joiners.length > 0 && (
        <div className="mt-2.5 pt-2.5 border-t border-line-structure">
          <div className="text-[11px] font-medium text-text-secondary mb-1.5">
            Joined in {datum.fullMonth} ({datum.joiners.length})
          </div>
          <div className="flex flex-col gap-1.5">
            {datum.joiners.map((person) => (
              <div key={person.name} className="flex items-center gap-2">
                <img
                  src={person.image}
                  alt={person.name}
                  className="h-5 w-5 rounded-full object-cover border border-line-structure shrink-0"
                />
                <div className="min-w-0 leading-tight">
                  <div className="text-[12px] font-medium text-text-primary truncate">
                    {person.name}
                  </div>
                  <div className="text-[10px] text-text-tertiary truncate">
                    {person.role}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface HighlightIntegration {
  name: string;
  logo: string;
  href: string;
  invertInDark?: boolean;
}

const highlightIntegrations: HighlightIntegration[] = [
  {
    name: "Claude Code",
    logo: "/images/integrations/claude_icon.png",
    href: "/integrations/developer-tools/claude-code",
  },
  {
    name: "Cursor",
    logo: "/images/integrations/cursor_icon.png",
    href: "/integrations/developer-tools/cursor",
  },
  {
    name: "OpenAI Codex",
    logo: "/images/integrations/openai_icon.svg",
    href: "/integrations/developer-tools/codex",
    invertInDark: true,
  },
  {
    name: "GitHub Copilot",
    logo: "/images/integrations/github_copilot_icon.svg",
    href: "/integrations/developer-tools/github-copilot",
    invertInDark: true,
  },
  {
    name: "OpenCode",
    logo: "/images/integrations/opencode_icon.svg",
    href: "/integrations/developer-tools/opencode",
    invertInDark: true,
  },
  {
    name: "Google ADK",
    logo: "/images/integrations/google_adk_icon.png",
    href: "/integrations/frameworks/google-adk",
  },
  {
    name: "Vercel AI Gateway",
    logo: "/images/integrations/vercel_ai_gateway_icon.svg",
    href: "/integrations/gateways/vercel-ai-gateway",
    invertInDark: true,
  },
  {
    name: "ClickHouse",
    logo: "/images/integrations/clickhouse_icon.svg",
    href: "/integrations/clickhouse/observability",
  },
  {
    name: "ElevenLabs",
    logo: "/images/integrations/elevenlabs_icon.png",
    href: "/integrations/no-code/elevenlabs",
    invertInDark: true,
  },
  {
    name: "Temporal",
    logo: "/images/integrations/temporal_icon.png",
    href: "/integrations/frameworks/temporal",
  },
  {
    name: "TanStack AI",
    logo: "/images/integrations/tanstack_ai_icon.svg",
    href: "/integrations/frameworks/tanstack-ai",
  },
  {
    name: "LiveKit",
    logo: "/images/integrations/livekit_icon.svg",
    href: "/integrations/frameworks/livekit",
    invertInDark: true,
  },
];

function SizedChart({
  children,
  className,
}: {
  children: (size: { width: number; height: number }) => React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null,
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 1 && height > 1) {
        setSize({
          width: Math.floor(width),
          height: Math.floor(height),
        });
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        "w-full min-w-0 h-[310px] sm:h-[350px] lg:h-[380px]",
        className,
      )}
    >
      {size ? children(size) : null}
    </div>
  );
}

export function ShippingVelocity() {
  return (
    <WrappedGrid className="!grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-3">
      {velocityMetrics.map((metric) => {
        const Icon = metric.icon;
        return (
          <WrappedGridItem
            key={metric.label}
            colSpan={1}
            className={metric.className}
          >
            <div className="p-5 lg:p-6 flex flex-col justify-between h-full">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="font-medium font-analog text-[28px] sm:text-[34px] leading-[112%] tabular-nums text-text-primary">
                    {metric.value}
                  </div>
                  <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 text-[12px] font-medium tabular-nums text-text-primary">
                    {metric.delta}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2 text-[14px] text-text-secondary">
                  <div className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 flex items-center justify-center w-6 h-6">
                    <Icon className="w-3.5 h-3.5 text-text-tertiary" />
                  </div>
                  <span>{metric.label}</span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-line-structure text-[12px] text-text-tertiary">
                {metric.previous}
              </div>
            </div>
          </WrappedGridItem>
        );
      })}

      <WrappedGridItem colSpan={3} hideStars>
        <div className="p-5 lg:p-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:gap-8">
            <div className="w-full lg:w-1/4 mb-4 lg:mb-0">
              <h3 className="text-[22px] sm:text-[26px] font-medium font-analog text-text-primary leading-[115%]">
                PRs merged per month
              </h3>
              <p className="mt-2 text-[13px] text-text-tertiary leading-relaxed">
                Merged pull requests in langfuse/langfuse: 6,150 in 2026 vs
                2,583 in 2025 (2.4x), peaking at 1,116 in November (37 every
                day). *December ongoing.
              </p>
              <p className="mt-2.5 text-[12px] text-text-secondary leading-relaxed">
                Stacked portraits mark the {totalNewJoiners2026} team members
                who joined Langfuse each month in 2026. Hover any month to see
                who joined.
              </p>
            </div>
            <SizedChart className="lg:w-3/4">
              {({ width, height }) => (
                <BarChart
                  width={width}
                  height={height}
                  data={prsMonthlyData}
                  margin={{ top: 28, right: 16, left: 0, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-line-structure"
                  />
                  <XAxis
                    dataKey="month"
                    className="text-xs"
                    tick={{ fill: "var(--text-tertiary)" }}
                  />
                  <YAxis hide domain={[0, 1450]} />
                  <Tooltip content={<PrMonthlyTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="y2025"
                    name="2025 merged PRs"
                    fill="var(--text-tertiary)"
                    fillOpacity={0.45}
                    radius={[2, 2, 0, 0]}
                  />
                  <Bar
                    dataKey="y2026"
                    name="2026 merged PRs"
                    fill="var(--text-primary)"
                    radius={[2, 2, 0, 0]}
                  >
                    <LabelList dataKey="month" content={renderStackedJoiners} />
                  </Bar>
                </BarChart>
              )}
            </SizedChart>
          </div>
        </div>
      </WrappedGridItem>

      <WrappedGridItem colSpan={3} hideStars>
        <div className="p-5 lg:p-6 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="font-medium font-analog text-[28px] sm:text-[34px] leading-[110%] tabular-nums text-text-primary">
                  +53 new integrations
                </span>
                <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 text-[12px] font-medium tabular-nums text-text-primary">
                  140 total (+60% vs 2025)
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-[14px] text-text-secondary">
                <div className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 flex items-center justify-center w-6 h-6">
                  <Plug className="w-3.5 h-3.5 text-text-tertiary" />
                </div>
                <span>
                  From coding agents and AI gateways to voice and durable
                  workflows (up from 88 guides at the end of 2025)
                </span>
              </div>
            </div>
            <Button
              variant="secondary"
              size="small"
              href="/integrations"
              wrapperClassName="w-auto shrink-0"
            >
              Browse all integrations
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {highlightIntegrations.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-2.5 rounded-[2px] border border-line-structure bg-surface-1 px-3.5 py-2.5 text-[13px] font-medium text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors no-underline"
              >
                <div className="h-5 w-5 shrink-0 flex items-center justify-center">
                  <img
                    src={item.logo}
                    alt={item.name}
                    className={cn(
                      "max-h-5 max-w-5 object-contain",
                      item.invertInDark && "dark:invert",
                    )}
                    loading="lazy"
                  />
                </div>
                <span className="truncate">{item.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </WrappedGridItem>
    </WrappedGrid>
  );
}
