"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Globe,
  Calendar,
  Users,
  UserCircle2,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import chartsData from "./data/community-charts-2026.json";
import { getWorldLandRings } from "./data/world-land-paths";
import { cn } from "@/lib/utils";

interface RegionDatum {
  region: string;
  contributors: number;
  prs: number;
  countries: number;
  center: { lat: number; lon: number };
}

interface RegionHubDatum {
  id: string;
  label: string;
  region: string;
  lat: number;
  lon: number;
  contributors: number;
  prs: number;
}

interface ShippingMonthDatum {
  month: string;
  fullMonth: string;
  prs: number;
  contributors: number;
}

interface FirstNameMember {
  login: string;
  name: string;
  avatarUrl: string;
  prs: number;
}

interface SharedFirstNameDatum {
  firstName: string;
  count: number;
  totalPrs: number;
  members: FirstNameMember[];
}

interface AvatarSample {
  login: string;
  avatarUrl: string;
  prs: number;
}

interface CommunityChartsData {
  regions: RegionDatum[];
  regionHubs: RegionHubDatum[];
  locatedContributors: number;
  totalCountries: number;
  shippingMonths: ShippingMonthDatum[];
  sharedFirstNames: SharedFirstNameDatum[];
  namedContributors: number;
  profilePics: {
    totalContributors: number;
    withPhoto: {
      count: number;
      prs: number;
      samples: AvatarSample[];
    };
    defaultIdenticon: {
      count: number;
      prs: number;
      top10Count: number;
      samples: AvatarSample[];
    };
  };
}

const data = chartsData as CommunityChartsData;

const DEG = Math.PI / 180;
const GLOBE_SIZE = 240;
const GLOBE_CX = GLOBE_SIZE / 2;
const GLOBE_CY = GLOBE_SIZE / 2;
const GLOBE_R = 106;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function projectToSphere(
  lon: number,
  lat: number,
  centerLon: number,
  centerLat: number,
): Vec3 {
  const dLam = (lon - centerLon) * DEG;
  const phi = lat * DEG;
  const phi0 = centerLat * DEG;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const cosPhi0 = Math.cos(phi0);
  const sinPhi0 = Math.sin(phi0);
  const cosDLam = Math.cos(dLam);
  return {
    x: cosPhi * Math.sin(dLam),
    y: cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosDLam,
    z: sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosDLam,
  };
}

function projectRingToPath(
  ring: Array<[number, number]>,
  centerLon: number,
  centerLat: number,
): string | null {
  const projected = ring.map(([lon, lat]) =>
    projectToSphere(lon, lat, centerLon, centerLat),
  );
  if (!projected.some((p) => p.z > 0)) return null;

  const clipped: Array<{ x: number; y: number; horizon?: boolean }> = [];
  const n = projected.length;
  for (let i = 0; i < n; i++) {
    const a = projected[i];
    const b = projected[(i + 1) % n];
    const aIn = a.z >= 0;
    const bIn = b.z >= 0;

    if (aIn && bIn) {
      clipped.push({ x: b.x, y: b.y });
    } else if (aIn && !bIn) {
      const t = a.z / (a.z - b.z);
      const ix = a.x + t * (b.x - a.x);
      const iy = a.y + t * (b.y - a.y);
      const len = Math.hypot(ix, iy) || 1;
      clipped.push({ x: ix / len, y: iy / len, horizon: true });
    } else if (!aIn && bIn) {
      const t = a.z / (a.z - b.z);
      const ix = a.x + t * (b.x - a.x);
      const iy = a.y + t * (b.y - a.y);
      const len = Math.hypot(ix, iy) || 1;
      const entry = { x: ix / len, y: iy / len, horizon: true };
      const prev = clipped[clipped.length - 1];
      if (prev?.horizon) {
        const a1 = Math.atan2(prev.y, prev.x);
        const a2 = Math.atan2(entry.y, entry.x);
        let diff = a2 - a1;
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        const steps = Math.max(1, Math.ceil(Math.abs(diff) / 0.2));
        for (let s = 1; s < steps; s++) {
          const ang = a1 + (diff * s) / steps;
          clipped.push({ x: Math.cos(ang), y: Math.sin(ang) });
        }
      }
      clipped.push(entry);
      clipped.push({ x: b.x, y: b.y });
    }
  }

  if (clipped.length < 3) return null;
  let d = "";
  for (let i = 0; i < clipped.length; i++) {
    const sx = (GLOBE_CX + clipped[i].x * GLOBE_R).toFixed(1);
    const sy = (GLOBE_CY - clipped[i].y * GLOBE_R).toFixed(1);
    d += i === 0 ? `M${sx},${sy}` : `L${sx},${sy}`;
  }
  return `${d}Z`;
}

function buildGraticulePaths(centerLon: number, centerLat: number): string[] {
  const paths: string[] = [];

  const pushPolyline = (points: Array<[number, number]>) => {
    let seg = "";
    for (const [lon, lat] of points) {
      const p = projectToSphere(lon, lat, centerLon, centerLat);
      if (p.z >= 0) {
        const sx = (GLOBE_CX + p.x * GLOBE_R).toFixed(1);
        const sy = (GLOBE_CY - p.y * GLOBE_R).toFixed(1);
        seg += seg ? `L${sx},${sy}` : `M${sx},${sy}`;
      } else if (seg) {
        paths.push(seg);
        seg = "";
      }
    }
    if (seg) paths.push(seg);
  };

  for (const lat of [-30, 0, 30, 60]) {
    const pts: Array<[number, number]> = [];
    for (let lon = -180; lon <= 180; lon += 10) pts.push([lon, lat]);
    pushPolyline(pts);
  }
  for (let lon = -150; lon <= 180; lon += 30) {
    const pts: Array<[number, number]> = [];
    for (let lat = -75; lat <= 75; lat += 10) pts.push([lon, lat]);
    pushPolyline(pts);
  }
  return paths;
}

function RegionsGlobePanel() {
  const rawClipId = useId();
  const clipId = `wrapped-globe-${rawClipId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [selectedRegion, setSelectedRegion] = useState<string>(
    data.regions[0]?.region ?? "Europe",
  );
  const initialCenter = data.regions[0]?.center ?? { lat: 46, lon: 14 };
  const [viewCenter, setViewCenter] = useState(initialCenter);
  const currentRef = useRef(initialCenter);
  const animFrameRef = useRef<number | null>(null);
  const [focusTarget, setFocusTarget] = useState<{
    lat: number;
    lon: number;
    seq: number;
  } | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startLon: number;
    startLat: number;
  } | null>(null);
  const lastDragEndRef = useRef<number>(0);
  const [isDragging, setIsDragging] = useState(false);

  const activeRegion =
    data.regions.find((r) => r.region === selectedRegion) ?? data.regions[0];

  const flyToRegion = (reg: RegionDatum, fromHover = false) => {
    if (dragRef.current) return;
    if (fromHover && performance.now() - lastDragEndRef.current < 100) return;
    setSelectedRegion(reg.region);
    setFocusTarget((prev) => ({
      lat: reg.center.lat,
      lon: reg.center.lon,
      seq: (prev?.seq ?? 0) + 1,
    }));
  };

  useEffect(() => {
    if (!focusTarget || dragRef.current) return;
    const start = { ...currentRef.current };
    let dLon = focusTarget.lon - start.lon;
    if (dLon > 180) dLon -= 360;
    if (dLon < -180) dLon += 360;
    const dLat = focusTarget.lat - start.lat;
    if (Math.abs(dLon) < 0.1 && Math.abs(dLat) < 0.1) return;

    const duration = 420;
    const t0 = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const rawLon = start.lon + dLon * eased;
      const next = {
        lon: ((((rawLon + 180) % 360) + 360) % 360) - 180,
        lat: start.lat + dLat * eased,
      };
      currentRef.current = next;
      setViewCenter(next);
      if (p < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [focusTarget]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startLon: currentRef.current.lon,
      startLat: currentRef.current.lat,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const degPerPx = 180 / Math.max(rect.width, 1);
    const rawLon = drag.startLon - (e.clientX - drag.startX) * degPerPx;
    const lon = ((((rawLon + 180) % 360) + 360) % 360) - 180;
    const lat = Math.max(
      -75,
      Math.min(75, drag.startLat + (e.clientY - drag.startY) * degPerPx),
    );
    const next = { lon, lat };
    currentRef.current = next;
    setViewCenter(next);

    let closest = data.regions[0];
    let bestZ = -Infinity;
    for (const reg of data.regions) {
      const p = projectToSphere(reg.center.lon, reg.center.lat, lon, lat);
      if (p.z > bestZ) {
        bestZ = p.z;
        closest = reg;
      }
    }
    if (closest) {
      setSelectedRegion(closest.region);
    }
  };

  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    lastDragEndRef.current = performance.now();
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const landRings = useMemo(() => getWorldLandRings(), []);

  const landPath = useMemo(() => {
    const parts: string[] = [];
    for (const ring of landRings) {
      const seg = projectRingToPath(ring, viewCenter.lon, viewCenter.lat);
      if (seg) parts.push(seg);
    }
    return parts.join("");
  }, [landRings, viewCenter.lon, viewCenter.lat]);

  const graticules = useMemo(
    () => buildGraticulePaths(viewCenter.lon, viewCenter.lat),
    [viewCenter.lon, viewCenter.lat],
  );

  const projectedHubs = useMemo(() => {
    return data.regionHubs
      .map((hub) => {
        const p = projectToSphere(
          hub.lon,
          hub.lat,
          viewCenter.lon,
          viewCenter.lat,
        );
        return {
          ...hub,
          sx: GLOBE_CX + p.x * GLOBE_R,
          sy: GLOBE_CY - p.y * GLOBE_R,
          z: p.z,
          visible: p.z > 0.22,
        };
      })
      .filter((h) => h.visible);
  }, [viewCenter.lon, viewCenter.lat]);

  const maxRegionContributors = Math.max(
    ...data.regions.map((r) => r.contributors),
    1,
  );

  return (
    <div className="py-4 flex-1 flex flex-col justify-between gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <h4 className="text-[18px] sm:text-[19px] font-medium font-analog text-text-primary leading-tight">
            Where they ship from
          </h4>
          <p className="mt-0.5 text-[12.5px] text-text-tertiary">
            {data.locatedContributors} external builders with public GitHub
            locations across {data.totalCountries} countries
          </p>
        </div>
        <span className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-text-primary">
          {activeRegion.contributors} in{" "}
          {activeRegion.region === "Middle East & Central Asia"
            ? "MENA & CA"
            : activeRegion.region}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 flex items-center justify-center">
          <svg
            viewBox={`0 0 ${GLOBE_SIZE} ${GLOBE_SIZE}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            className={cn(
              "w-[188px] h-[188px] sm:w-[200px] sm:h-[200px] select-none touch-none",
              isDragging ? "cursor-grabbing" : "cursor-grab",
            )}
            role="img"
            aria-label={`Interactive globe centered on ${activeRegion.region} showing ${activeRegion.contributors} community contributors. Drag to rotate.`}
          >
            <defs>
              <clipPath id={clipId}>
                <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R} />
              </clipPath>
            </defs>

            <circle
              cx={GLOBE_CX}
              cy={GLOBE_CY}
              r={GLOBE_R}
              fill="var(--surface-1)"
              stroke="var(--line-structure)"
              strokeWidth={1.25}
            />

            <g clipPath={`url(#${clipId})`}>
              {graticules.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill="none"
                  stroke="var(--line-structure)"
                  strokeWidth={0.6}
                  opacity={0.7}
                />
              ))}

              <path
                d={landPath}
                fill="var(--surface-bg)"
                stroke="var(--line-cta)"
                strokeOpacity={0.38}
                strokeWidth={0.75}
                strokeLinejoin="round"
              />

              {projectedHubs
                .filter(
                  (hub) => hub.region === activeRegion.region || hub.z > 0.45,
                )
                .map((hub) => {
                  const inActive = hub.region === activeRegion.region;
                  const r = Math.min(
                    2.8 + Math.sqrt(hub.contributors) * 1.4,
                    7.5,
                  );
                  const limbFade = inActive
                    ? Math.min(1, (hub.z - 0.22) / 0.25)
                    : Math.min(0.6, (hub.z - 0.45) / 0.3);
                  return (
                    <g key={hub.id} opacity={limbFade.toFixed(2)}>
                      {inActive && (
                        <circle
                          cx={hub.sx.toFixed(1)}
                          cy={hub.sy.toFixed(1)}
                          r={(r + 3.2).toFixed(1)}
                          fill="var(--text-primary)"
                          opacity={0.16}
                        />
                      )}
                      <circle
                        cx={hub.sx.toFixed(1)}
                        cy={hub.sy.toFixed(1)}
                        r={r.toFixed(1)}
                        fill={
                          inActive ? "var(--text-primary)" : "var(--line-cta)"
                        }
                        fillOpacity={inActive ? 0.92 : 0.35}
                        stroke="var(--surface-bg)"
                        strokeWidth={0.9}
                      />
                    </g>
                  );
                })}
            </g>

            <circle
              cx={GLOBE_CX}
              cy={GLOBE_CY}
              r={GLOBE_R}
              fill="none"
              stroke="var(--line-structure)"
              strokeWidth={1.25}
            />
          </svg>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-1.5">
          {data.regions.map((reg) => {
            const isActive = reg.region === activeRegion.region;
            const pct = Math.round(
              (reg.contributors / data.locatedContributors) * 100,
            );
            const barPct = (reg.contributors / maxRegionContributors) * 100;
            return (
              <button
                key={reg.region}
                type="button"
                onMouseEnter={() => flyToRegion(reg, true)}
                onFocus={() => flyToRegion(reg)}
                onClick={() => flyToRegion(reg)}
                className={cn(
                  "relative text-left rounded-[2px] border px-3 py-1.5 transition-colors cursor-pointer",
                  isActive
                    ? "border-line-structure bg-surface-1 corner-box-corners"
                    : "border-transparent hover:border-line-structure hover:bg-surface-1/50 corner-box-corners--hover",
                )}
              >
                <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
                  <span
                    className={cn(
                      "font-medium truncate",
                      isActive ? "text-text-primary" : "text-text-secondary",
                    )}
                  >
                    {reg.region}
                  </span>
                  <div className="flex items-baseline gap-2.5 font-mono text-[11px] tabular-nums text-text-tertiary shrink-0">
                    <span className="hidden sm:inline">
                      {reg.countries}{" "}
                      {reg.countries === 1 ? "country" : "countries"}, {reg.prs}{" "}
                      PRs
                    </span>
                    <span>
                      <span className="text-text-primary font-medium">
                        {reg.contributors}
                      </span>{" "}
                      ({pct}%)
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-[1px] bg-surface-1 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-[1px] transition-all duration-300",
                      isActive ? "bg-text-primary" : "bg-line-cta/45",
                    )}
                    style={{ width: `${Math.max(barPct, 4)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2.5 border-t border-line-structure flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-text-tertiary">
        <span>
          <span className="font-medium text-text-primary">
            {activeRegion.region}
          </span>
          : {activeRegion.contributors} builders across {activeRegion.countries}{" "}
          {activeRegion.countries === 1 ? "country" : "countries"} (
          {activeRegion.prs} PRs)
        </span>
        <span className="font-mono text-[11px]">
          Hover or tap a region to spin the globe
        </span>
      </div>
    </div>
  );
}

function ShippingMonthsPanel() {
  const maxPrs = Math.max(...data.shippingMonths.map((m) => m.prs), 1);
  const peakMonths = data.shippingMonths.filter((m) => m.prs === maxPrs);
  const defaultIdx = data.shippingMonths.findIndex((m) => m.prs === maxPrs);
  const [activeIdx, setActiveIdx] = useState<number>(
    defaultIdx >= 0 ? defaultIdx : 0,
  );
  const active = data.shippingMonths[activeIdx] ?? data.shippingMonths[0];
  const chartCeiling = Math.ceil(maxPrs / 10) * 10;

  return (
    <div className="py-4 flex-1 flex flex-col justify-between gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <h4 className="text-[18px] sm:text-[19px] font-medium font-analog text-text-primary leading-tight">
            Favorite shipping months
          </h4>
          <p className="mt-0.5 text-[12.5px] text-text-tertiary">
            External community PRs merged each month across 8 core repos
          </p>
        </div>
        <span className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-text-primary">
          Peak: {peakMonths.map((m) => m.month).join(" & ")} ({maxPrs} PRs)
        </span>
      </div>

      <div className="pt-3">
        <div className="relative pl-8 h-[168px]">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {[chartCeiling, Math.round(chartCeiling / 2), 0].map((tick) => {
              const bottomPct = (tick / chartCeiling) * 100;
              return (
                <div
                  key={tick}
                  className="absolute inset-x-0 flex items-center translate-y-1/2"
                  style={{ bottom: `${bottomPct}%` }}
                >
                  <span className="w-6 pr-2 text-right font-mono text-[11px] leading-none tabular-nums text-text-tertiary">
                    {tick}
                  </span>
                  <span className="flex-1 border-b border-dashed border-line-structure/80" />
                </div>
              );
            })}
          </div>

          <div className="relative grid grid-cols-12 gap-2 sm:gap-3 items-end h-full">
            {data.shippingMonths.map((m, idx) => {
              const isPeak = m.prs === maxPrs;
              const isActive = idx === activeIdx;
              const heightPct = (m.prs / chartCeiling) * 100;
              return (
                <button
                  key={m.month}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`${m.fullMonth}: ${m.prs} merged PRs by ${m.contributors} contributors`}
                  className="group relative flex items-end justify-center h-full cursor-pointer focus:outline-none"
                >
                  <div
                    className={cn(
                      "relative w-full max-w-[44px] rounded-t-[2px] transition-all duration-200",
                      isActive || isPeak
                        ? "bg-text-primary"
                        : "bg-line-cta/45 group-hover:bg-text-secondary",
                    )}
                    style={{ height: `${Math.max(heightPct, 3)}%` }}
                  >
                    <span
                      className={cn(
                        "pointer-events-none absolute left-1/2 -translate-x-1/2 -top-5 font-mono text-[11px] tabular-nums leading-none transition-opacity",
                        isActive || isPeak
                          ? "opacity-100 font-medium text-text-primary"
                          : "opacity-70 group-hover:opacity-100 text-text-tertiary",
                      )}
                    >
                      {m.prs}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pl-8 mt-2.5 grid grid-cols-12 gap-2 sm:gap-3">
          {data.shippingMonths.map((m, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={m.month}
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onFocus={() => setActiveIdx(idx)}
                onClick={() => setActiveIdx(idx)}
                className={cn(
                  "text-center font-mono text-[11px] leading-none cursor-pointer",
                  isActive
                    ? "text-text-primary font-medium"
                    : "text-text-tertiary hover:text-text-secondary",
                )}
              >
                {m.month}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-line-structure flex flex-wrap items-center justify-between gap-2 text-[12px] text-text-tertiary">
        <span>
          <span className="font-medium text-text-primary">
            {active.fullMonth}
          </span>
          : {active.prs} merged PRs by {active.contributors} external builders
        </span>
        <span className="font-mono text-[11px]">Dec through Dec 17</span>
      </div>
    </div>
  );
}

function SharedFirstNamesPanel({
  onSelectContributor,
}: {
  onSelectContributor?: (login: string) => void;
}) {
  const [selectedName, setSelectedName] = useState<string>(
    data.sharedFirstNames[0]?.firstName ?? "David",
  );
  const maxCount = Math.max(...data.sharedFirstNames.map((n) => n.count), 1);
  const active =
    data.sharedFirstNames.find((n) => n.firstName === selectedName) ??
    data.sharedFirstNames[0];

  return (
    <div className="py-4 flex-1 flex flex-col justify-between gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <h4 className="text-[18px] sm:text-[19px] font-medium font-analog text-text-primary leading-tight">
            Shared first names
          </h4>
          <p className="mt-0.5 text-[12.5px] text-text-tertiary">
            Most common first names among Langfuse OSS contributors
          </p>
        </div>
        <span className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-text-primary">
          {active.firstName} ({active.count} builders)
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 flex flex-col gap-0.5">
          {data.sharedFirstNames.map((entry) => {
            const isActive = entry.firstName === active.firstName;
            const widthPct = (entry.count / maxCount) * 100;
            return (
              <button
                key={entry.firstName}
                type="button"
                onMouseEnter={() => setSelectedName(entry.firstName)}
                onFocus={() => setSelectedName(entry.firstName)}
                onClick={() => setSelectedName(entry.firstName)}
                className={cn(
                  "relative grid grid-cols-12 items-center gap-2 rounded-[2px] border px-2.5 py-1 text-left transition-colors cursor-pointer",
                  isActive
                    ? "border-line-structure bg-surface-1 corner-box-corners"
                    : "border-transparent hover:border-line-structure hover:bg-surface-1/50 corner-box-corners--hover",
                )}
              >
                <span
                  className={cn(
                    "col-span-3 text-[12.5px] font-medium truncate",
                    isActive ? "text-text-primary" : "text-text-secondary",
                  )}
                >
                  {entry.firstName}
                </span>
                <div className="col-span-5 h-1.5 rounded-[1px] bg-surface-1 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-[1px] transition-all duration-200",
                      isActive ? "bg-text-primary" : "bg-line-cta/45",
                    )}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <div className="col-span-4 flex items-center justify-end gap-2">
                  <div className="flex -space-x-1.5">
                    {entry.members.slice(0, 4).map((m) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={m.login}
                        src={m.avatarUrl}
                        alt={m.login}
                        className="h-4.5 w-4.5 rounded-full object-cover border border-surface-bg"
                        loading="lazy"
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] font-medium tabular-nums text-text-primary w-4 text-right">
                    {entry.count}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-5 rounded-[2px] bg-surface-1/60 p-3 flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-line-structure">
            <span className="font-analog text-[16px] font-medium text-text-primary">
              Team {active.firstName}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-text-tertiary">
              {active.count} builders, {active.totalPrs} PRs
            </span>
          </div>
          <div className="flex flex-col gap-1.5 max-h-[205px] overflow-y-auto pr-0.5">
            {active.members.map((m) => (
              <button
                key={m.login}
                type="button"
                onClick={() => onSelectContributor?.(m.login)}
                className="group flex items-center justify-between gap-2 rounded-[2px] border border-line-structure bg-surface-bg px-2.5 py-1.5 text-left hover:border-line-cta transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={m.avatarUrl}
                    alt={m.login}
                    className="h-6 w-6 rounded-full object-cover border border-line-structure shrink-0"
                    loading="lazy"
                  />
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-text-primary truncate leading-tight">
                      {m.name}
                    </div>
                    <div className="font-mono text-[10.5px] text-text-tertiary truncate leading-tight">
                      @{m.login}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-mono text-[10.5px] tabular-nums text-text-secondary">
                    {m.prs} {m.prs === 1 ? "PR" : "PRs"}
                  </span>
                  <ArrowUpRight className="w-3 h-3 text-text-tertiary group-hover:text-text-primary transition-colors" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-2.5 border-t border-line-structure flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-text-tertiary">
        <span>
          Click any builder to open their 2026 contributor trace card.
        </span>
        <span className="font-mono text-[11px]">
          {data.sharedFirstNames.length} repeated first names
        </span>
      </div>
    </div>
  );
}

function ProfilePicPanel({
  onSelectContributor,
}: {
  onSelectContributor?: (login: string) => void;
}) {
  const { totalContributors, withPhoto, defaultIdenticon } = data.profilePics;
  const photoPct = ((withPhoto.count / totalContributors) * 100).toFixed(1);
  const identiconPct = (
    (defaultIdenticon.count / totalContributors) *
    100
  ).toFixed(1);
  const photoAvg = (withPhoto.prs / withPhoto.count).toFixed(2);
  const identiconAvg = (defaultIdenticon.prs / defaultIdenticon.count).toFixed(
    2,
  );

  return (
    <div className="py-4 flex-1 flex flex-col justify-between gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <h4 className="text-[18px] sm:text-[19px] font-medium font-analog text-text-primary leading-tight">
            Profile pic vs default identicon
          </h4>
          <p className="mt-0.5 text-[12.5px] text-text-tertiary">
            Custom GitHub avatars vs untouched default 5x5 pixel identicons
            across {totalContributors} external builders
          </p>
        </div>
        <span className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-text-primary">
          {identiconPct}% no pic
        </span>
      </div>

      <div className="flex flex-col gap-3.5">
        <div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-text-tertiary mb-1.5">
            <span>Custom avatar ({photoPct}%)</span>
            <span>Default identicon ({identiconPct}%)</span>
          </div>
          <div className="h-3.5 w-full rounded-[2px] border border-line-structure bg-surface-1 overflow-hidden flex">
            <div
              className="h-full bg-text-primary transition-all"
              style={{ width: `${photoPct}%` }}
            />
            <div
              className="h-full bg-text-secondary/50 transition-all"
              style={{ width: `${identiconPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-[2px] bg-surface-1/60 p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[12.5px] font-medium text-text-secondary">
                <span className="h-2.5 w-2.5 rounded-[1px] bg-text-primary shrink-0" />
                Has profile pic
              </div>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-sans font-semibold text-[30px] leading-none tracking-tight tabular-nums text-text-primary">
                  {withPhoto.count}
                </span>
                <span className="font-mono text-[11.5px] tabular-nums text-text-tertiary">
                  {photoPct}% of builders
                </span>
              </div>
              <div className="mt-1.5 text-[12px] text-text-tertiary tabular-nums">
                {withPhoto.prs} merged PRs ({photoAvg} PRs/builder)
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[10.5px] font-mono text-text-tertiary">
                Top shippers
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {withPhoto.samples.map((s) => (
                  <button
                    key={s.login}
                    type="button"
                    onClick={() => onSelectContributor?.(s.login)}
                    title={`@${s.login} (${s.prs} PRs)`}
                    className="group flex items-center gap-1.5 rounded-[2px] border border-line-structure bg-surface-bg pr-2 pl-1 py-0.5 hover:border-line-cta transition-colors cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.avatarUrl}
                      alt={s.login}
                      className="h-5 w-5 rounded-full object-cover"
                      loading="lazy"
                    />
                    <span className="font-mono text-[10.5px] text-text-secondary group-hover:text-text-primary">
                      @{s.login}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[2px] bg-surface-1/60 p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[12.5px] font-medium text-text-secondary">
                <span className="h-2.5 w-2.5 rounded-[1px] bg-text-secondary/50 shrink-0" />
                Default identicon
              </div>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-sans font-semibold text-[30px] leading-none tracking-tight tabular-nums text-text-primary">
                  {defaultIdenticon.count}
                </span>
                <span className="font-mono text-[11.5px] tabular-nums text-text-tertiary">
                  {identiconPct}% of builders
                </span>
              </div>
              <div className="mt-1.5 text-[12px] text-text-tertiary tabular-nums">
                {defaultIdenticon.prs} merged PRs ({identiconAvg} PRs/builder)
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[10.5px] font-mono text-text-tertiary">
                Top shippers
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {defaultIdenticon.samples.map((s) => (
                  <button
                    key={s.login}
                    type="button"
                    onClick={() => onSelectContributor?.(s.login)}
                    title={`@${s.login} (${s.prs} PRs)`}
                    className="group flex items-center gap-1.5 rounded-[2px] border border-line-structure bg-surface-bg pr-2 pl-1 py-0.5 hover:border-line-cta transition-colors cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.avatarUrl}
                      alt={s.login}
                      className="h-5 w-5 rounded-full object-cover"
                      loading="lazy"
                    />
                    <span className="font-mono text-[10.5px] text-text-secondary group-hover:text-text-primary">
                      @{s.login}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-2.5 border-t border-line-structure text-[11.5px] text-text-tertiary">
        <span className="font-medium text-text-primary">
          No photo, still shipping:
        </span>{" "}
        {defaultIdenticon.top10Count} of the top 10 community contributors use a
        default GitHub identicon.
      </div>
    </div>
  );
}

interface StatTab {
  id: "regions" | "months" | "names" | "avatars";
  label: string;
  icon: LucideIcon;
}

const STAT_TABS: StatTab[] = [
  { id: "regions", label: "Regions", icon: Globe },
  { id: "months", label: "Shipping months", icon: Calendar },
  { id: "names", label: "Shared first names", icon: Users },
  { id: "avatars", label: "Profile pics", icon: UserCircle2 },
];

export function CommunityContributorCharts({
  onSelectContributor,
  standalone = false,
}: {
  onSelectContributor?: (login: string) => void;
  standalone?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const total = STAT_TABS.length;
  const activeTab = STAT_TABS[activeIndex];

  const selectTab = (nextIndex: number, moveFocus = false) => {
    setActiveIndex(nextIndex);
    if (moveFocus) {
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const goPrev = () => selectTab((activeIndex - 1 + total) % total);
  const goNext = () => selectTab((activeIndex + 1) % total);

  const handleTabListKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      selectTab((activeIndex - 1 + total) % total, true);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      selectTab((activeIndex + 1) % total, true);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectTab(0, true);
    } else if (e.key === "End") {
      e.preventDefault();
      selectTab(total - 1, true);
    }
  };

  return (
    <div
      role="region"
      aria-label="Community in helpful charts"
      className="flex flex-col"
    >
      <div className="border-y border-line-structure py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {!standalone && (
            <h3 className="text-[17px] sm:text-[18px] font-medium font-analog text-text-primary leading-[120%] mr-1">
              Community in helpful charts
            </h3>
          )}

          <div
            role="tablist"
            aria-label="Community stats views"
            onKeyDown={handleTabListKeyDown}
            className="flex flex-wrap items-center gap-1"
          >
            {STAT_TABS.map((tab, idx) => {
              const Icon = tab.icon;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  tabIndex={isActive ? 0 : -1}
                  aria-selected={isActive}
                  aria-controls={`community-stat-panel-${tab.id}`}
                  id={`community-stat-tab-${tab.id}`}
                  onClick={() => selectTab(idx)}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-[11.5px] font-medium transition-colors cursor-pointer",
                    isActive
                      ? "border-line-structure bg-surface-1 text-text-primary corner-box-corners"
                      : "border-line-structure bg-surface-bg text-text-tertiary hover:text-text-primary hover:bg-surface-1 corner-box-corners--hover",
                  )}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <span className="text-[12px] font-mono tabular-nums text-text-tertiary mr-1">
            {activeIndex + 1} / {total}
          </span>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous community stat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next community stat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        key={activeTab.id}
        id={`community-stat-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`community-stat-tab-${activeTab.id}`}
        className={cn(
          "flex flex-col overflow-hidden",
          standalone ? "lg:h-[440px]" : "lg:h-[404px]",
        )}
      >
        {activeTab.id === "regions" && <RegionsGlobePanel />}
        {activeTab.id === "months" && <ShippingMonthsPanel />}
        {activeTab.id === "names" && (
          <SharedFirstNamesPanel onSelectContributor={onSelectContributor} />
        )}
        {activeTab.id === "avatars" && (
          <ProfilePicPanel onSelectContributor={onSelectContributor} />
        )}
      </div>
    </div>
  );
}
