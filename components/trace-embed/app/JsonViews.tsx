"use client";

import { ChevronDown, ChevronRight, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Icon, cn } from "./ui";

type Row = {
  path: string;
  key: string;
  level: number;
  value: unknown;
  expandable: boolean;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const isContainer = (value: unknown) =>
  (Array.isArray(value) && value.length > 0) ||
  (isObject(value) && Object.keys(value).length > 0);

function entriesOf(value: unknown): [string, unknown][] {
  if (Array.isArray(value)) return value.map((item, i) => [String(i), item]);
  if (isObject(value)) return Object.entries(value);
  return [];
}

/** Top-level objects start expanded, arrays and deeper levels collapsed. */
function initiallyExpanded(value: unknown) {
  const expanded = new Set<string>();
  for (const [key, child] of entriesOf(value)) {
    if (isObject(child) && isContainer(child)) expanded.add(key);
  }
  return expanded;
}

function allPaths(value: unknown, prefix = ""): string[] {
  return entriesOf(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return isContainer(child) ? [path, ...allPaths(child, path)] : [];
  });
}

function buildRows(value: unknown, expanded: Set<string>) {
  const rows: Row[] = [];
  const visit = (current: unknown, prefix: string, level: number) => {
    for (const [key, child] of entriesOf(current)) {
      const path = prefix ? `${prefix}.${key}` : key;
      const expandable = isContainer(child);
      rows.push({ path, key, level, value: child, expandable });
      if (expandable && expanded.has(path)) visit(child, path, level + 1);
    }
  };
  visit(value, "", 0);
  return rows;
}

function preview(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function ScalarValue({ value }: { value: unknown }) {
  if (typeof value === "string") {
    if (value === "")
      return <span className="text-json-value-nullish">empty string</span>;
    return (
      <span className="text-json-value-string whitespace-pre-line">
        {value}
      </span>
    );
  }
  if (typeof value === "number")
    return <span className="text-json-value-number">{String(value)}</span>;
  if (typeof value === "boolean")
    return <span className="text-json-value-boolean">{String(value)}</span>;
  if (value === null)
    return <span className="text-json-value-nullish">null</span>;
  if (value === undefined)
    return <span className="text-json-value-nullish">undefined</span>;
  if (Array.isArray(value) && value.length === 0)
    return <span className="text-json-value-nullish">empty list</span>;
  if (isObject(value) && Object.keys(value).length === 0)
    return <span className="text-json-value-nullish">empty object</span>;
  return null;
}

/** The app's formatted (table) JSON view. */
export function JsonTable({
  value,
  expanded,
  onExpandedChange,
}: {
  value: unknown;
  expanded: Set<string>;
  onExpandedChange: (next: Set<string>) => void;
}) {
  const rows = buildRows(value, expanded);
  const toggle = (path: string) => {
    const next = new Set(expanded);
    if (next.has(path)) next.delete(path);
    else next.add(path);
    onExpandedChange(next);
  };
  return (
    <div className="@container flex w-full overflow-clip rounded-md p-0 text-xs wrap-break-word whitespace-pre-wrap">
      <div className="w-full">
        <table className="w-full table-auto caption-bottom border-separate border-spacing-0 overflow-auto text-sm">
          <thead className="sr-only">
            <tr>
              <th scope="col">Path</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {rows.map((row, index) => {
              const isOpen = row.expandable && expanded.has(row.path);
              const last = index === rows.length - 1;
              const cell = cn(
                "border-border/60 h-full py-1 pr-2 pl-1 align-top whitespace-normal",
                !last && "border-b",
              );
              return (
                <tr
                  key={row.path}
                  onClick={row.expandable ? () => toggle(row.path) : undefined}
                  className={cn(
                    "hover:bg-muted/50 border-b transition-colors",
                    row.expandable && "cursor-pointer",
                  )}
                >
                  <td className={cell} style={{ width: "1%" }}>
                    <div className="flex w-max max-w-[40cqw] min-w-40 items-start gap-1 text-xs/5 wrap-break-word">
                      <div
                        className="flex h-[1lh] shrink-0 items-center justify-end"
                        style={{ width: row.level * 16 + 12 }}
                      >
                        {row.expandable ? (
                          <button
                            type="button"
                            aria-label={`${isOpen ? "Collapse" : "Expand"} ${row.key}`}
                            aria-expanded={isOpen}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggle(row.path);
                            }}
                            className="text-muted-foreground hover:text-foreground inline-flex h-4 w-4 items-center justify-center rounded-md p-0 hover:bg-transparent"
                          >
                            <Icon icon={isOpen ? ChevronDown : ChevronRight} />
                          </button>
                        ) : null}
                      </div>
                      <span className="text-muted-foreground min-w-0 font-mono text-xs/5 wrap-break-word">
                        {row.key}
                      </span>
                    </div>
                  </td>
                  <td
                    className={cn(cell, "[&>div]:wrap-anywhere")}
                    style={{ width: "99%" }}
                  >
                    <div
                      className={cn(
                        "relative max-w-full font-mono text-xs/5 wrap-break-word",
                        row.expandable && !isOpen && "w-0 min-w-full",
                      )}
                    >
                      {row.expandable ? (
                        isOpen ? null : (
                          <span
                            className="text-muted-foreground block truncate"
                            title={preview(row.value)}
                          >
                            {preview(row.value)}
                          </span>
                        )
                      ) : (
                        <ScalarValue value={row.value} />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function useJsonTableState(value: unknown) {
  const [expanded, setExpanded] = useState(() => initiallyExpanded(value));
  return {
    expanded,
    setExpanded,
    expandAll: () => setExpanded(new Set(allPaths(value))),
    collapseAll: () => setExpanded(new Set()),
    isFullyExpanded: allPaths(value).every((path) => expanded.has(path)),
  };
}

const Chevron = () => (
  <svg
    width="16"
    height="16"
    fill="none"
    viewBox="0 0 16 16"
    className="jv-chevron"
  >
    <path
      fill="currentColor"
      d="M12.473 5.806a.666.666 0 0 0-.946 0L8.473 8.86a.667.667 0 0 1-.946 0L4.473 5.806a.667.667 0 1 0-.946.94l3.06 3.06a2 2 0 0 0 2.826 0l3.06-3.06a.667.667 0 0 0 0-.94Z"
    />
  </svg>
);

function RawNode({ value }: { value: unknown }): ReactNode {
  const [open, setOpen] = useState(true);
  if (Array.isArray(value) || isObject(value)) {
    const entries = entriesOf(value);
    const [openBrace, closeBrace] = Array.isArray(value)
      ? ["[", "]"]
      : ["{", "}"];
    return (
      <>
        <span>{openBrace}</span>
        <span className="jv-size-chevron" onClick={() => setOpen((o) => !o)}>
          <span className="jv-size">{entries.length} Items</span>
          <Chevron />
        </span>
        {open ? (
          <div className="jv-indent">
            {entries.map(([key, child]) => (
              <div key={key} className="json-view--pair">
                <span
                  className={
                    Array.isArray(value)
                      ? "json-view--index"
                      : "json-view--property"
                  }
                >
                  {key}
                </span>
                : <RawNode value={child} />
              </div>
            ))}
          </div>
        ) : (
          <button
            type="button"
            className="jv-button"
            onClick={() => setOpen(true)}
          >
            ...
          </button>
        )}
        <span>{closeBrace}</span>
      </>
    );
  }
  if (typeof value === "string")
    return <span className="json-view--string">&quot;{value}&quot;</span>;
  if (typeof value === "number")
    return <span className="json-view--number">{String(value)}</span>;
  if (typeof value === "boolean")
    return <span className="json-view--boolean">{String(value)}</span>;
  return <span className="json-view--null">null</span>;
}

/** The app's raw view (react18-json-view, github theme). */
export function JsonRaw({ value }: { value: unknown }) {
  return (
    <div className="flex max-w-full min-w-0 gap-2 text-xs wrap-break-word whitespace-pre-wrap">
      <div className="max-w-full min-w-0 flex-1">
        <code className="json-view json-view_github w-full max-w-full min-w-0">
          {value === undefined ? (
            <span className="json-view--null">undefined</span>
          ) : (
            <RawNode value={value} />
          )}
        </code>
      </div>
    </div>
  );
}

export function CopyButton({ value }: { value: unknown }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={copied ? "Copied" : "Copy to clipboard"}
      aria-label="Copy to clipboard"
      onClick={(event) => {
        event.stopPropagation();
        const text =
          typeof value === "string" ? value : JSON.stringify(value, null, 2);
        void navigator.clipboard?.writeText(text ?? "").then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="text-muted-foreground hover:text-foreground inline-flex h-6 w-6 items-center justify-center rounded-md text-sm whitespace-nowrap transition-colors hover:bg-transparent"
    >
      <Icon icon={Copy} />
    </button>
  );
}
