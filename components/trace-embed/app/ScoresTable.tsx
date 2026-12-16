"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Rows3,
  Search,
} from "lucide-react";
import { useState } from "react";
import type { TraceEmbedScore } from "@/lib/trace-embed/public-trace";
import { formatScoreValue, formatTimestamp } from "./model";
import { Icon, cn } from "./ui";

const th =
  "text-muted-foreground bg-surface h-10 border-b px-2 text-left align-middle font-bold";
const td = "border-b px-2 py-1.5 align-top text-xs";
const pagerButton =
  "border-input inline-flex h-8 w-8 items-center justify-center rounded-md border text-sm opacity-50";

/** The app's scores table for the selected trace or observation. */
export function ScoresTable({ scores }: { scores: TraceEmbedScore[] }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const rows = needle
    ? scores.filter((s) =>
        [s.name, s.source, s.comment ?? "", formatScoreValue(s)]
          .join(" ")
          .toLowerCase()
          .includes(needle),
      )
    : scores;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2 px-3 py-2">
        <div className="border-input relative flex h-8 min-w-0 flex-1 items-center rounded-md border">
          <Icon
            icon={Search}
            className="absolute top-1/2 left-2 -translate-y-1/2 opacity-50"
          />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, value, source, or comment"
            aria-label="Search scores"
            className="placeholder:text-muted-foreground h-full w-full min-w-0 truncate rounded-md bg-transparent pr-2 pl-7 text-xs outline-hidden placeholder:font-mono"
          />
        </div>
        <button
          type="button"
          title="Show/hide columns"
          className="hover:bg-accent hover:text-accent-foreground hidden h-8 items-center justify-center rounded-md px-3 py-1 text-sm whitespace-nowrap @md/detail:inline-flex"
        >
          <span>Columns</span>
          <span className="bg-input ml-1 rounded-sm px-1 text-xs">5/14</span>
        </button>
        <button
          type="button"
          title="Row height"
          aria-label="Row height"
          className="hover:bg-accent hover:text-accent-foreground inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
        >
          <Icon icon={Rows3} />
        </button>
      </div>
      <div className="scrollbar-visible min-h-0 flex-1 overflow-auto border-t">
        <table className="w-full min-w-[34rem] table-fixed border-separate border-spacing-0 text-sm">
          <colgroup>
            <col style={{ width: "11rem" }} />
            <col style={{ width: "8rem" }} />
            <col style={{ width: "5rem" }} />
            <col />
          </colgroup>
          <thead className="sticky top-0 z-10">
            <tr>
              <th scope="col" className={cn(th, "pl-3")}>
                <span className="inline-flex items-center gap-1">
                  Timestamp
                  <Icon icon={ChevronDown} size="sm" />
                </span>
              </th>
              <th scope="col" className={th}>
                Name
              </th>
              <th scope="col" className={th}>
                Value
              </th>
              <th scope="col" className={th}>
                Comment
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="text-muted-foreground h-24 text-center text-sm"
                >
                  No results.
                </td>
              </tr>
            ) : (
              rows.map((score) => (
                <tr
                  key={score.id}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <td className={cn(td, "pl-3 font-mono whitespace-nowrap")}>
                    <span
                      title={
                        formatTimestamp(new Date(score.timestamp).getTime())
                          .title
                      }
                    >
                      {
                        formatTimestamp(new Date(score.timestamp).getTime())
                          .text
                      }
                    </span>
                  </td>
                  <td className={cn(td, "truncate")} title={score.name}>
                    {score.name}
                  </td>
                  <td className={cn(td, "font-mono")}>
                    {formatScoreValue(score)}
                  </td>
                  <td
                    className={cn(
                      td,
                      "text-foreground-secondary whitespace-normal",
                    )}
                  >
                    {score.comment}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="bg-surface flex shrink-0 items-center justify-end gap-4 border-t py-2 pr-2 font-bold">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold whitespace-nowrap">Rows per page</p>
          <span className="border-input bg-background flex h-8 w-[70px] items-center justify-between gap-1 rounded-md border px-3 text-sm">
            50
            <Icon icon={ChevronDown} className="opacity-50" />
          </span>
        </div>
        <div className="text-sm font-bold whitespace-nowrap">Page 1 of 1</div>
        <div className="hidden items-center gap-2 @lg/detail:flex">
          {[ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight].map(
            (icon, i) => (
              <span key={i} aria-hidden="true" className={pagerButton}>
                <Icon icon={icon} />
              </span>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
