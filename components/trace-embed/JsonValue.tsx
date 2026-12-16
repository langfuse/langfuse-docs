"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function Primitive({ value }: { value: unknown }) {
  if (value === null || value === undefined) {
    return <span className="text-text-code-orange">{String(value)}</span>;
  }
  if (typeof value === "string") {
    return (
      <span className="whitespace-pre-wrap break-words text-text-primary">
        {value}
      </span>
    );
  }
  if (typeof value === "number") {
    return <span className="text-text-code-blue">{value}</span>;
  }
  return <span className="text-text-code-orange">{String(value)}</span>;
}

const isContainer = (value: unknown): value is object =>
  !!value && typeof value === "object";

function summary(value: object) {
  if (Array.isArray(value)) {
    return `[${value.length} ${value.length === 1 ? "item" : "items"}]`;
  }
  const keys = Object.keys(value).length;
  return `{${keys} ${keys === 1 ? "key" : "keys"}}`;
}

function Entry({
  name,
  value,
  depth,
}: {
  name: string;
  value: unknown;
  depth: number;
}) {
  const container = isContainer(value) && Object.keys(value).length > 0;
  const [open, setOpen] = useState(depth < 1);

  return (
    <div className="min-w-0">
      <div className="grid grid-cols-[minmax(5rem,35%)_minmax(0,1fr)] gap-x-3 py-0.5">
        {container ? (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="flex min-w-0 items-start gap-0.5 text-left text-text-tertiary hover:text-text-primary"
          >
            <ChevronRight
              aria-hidden
              className={cn(
                "mt-0.5 size-3 shrink-0 transition-transform",
                open && "rotate-90",
              )}
            />
            <span className="break-all">{name}</span>
          </button>
        ) : (
          <span className="break-all pl-3.5 text-text-tertiary">{name}</span>
        )}
        <div className="min-w-0">
          {container ? (
            !open && (
              <span className="text-text-tertiary">{summary(value)}</span>
            )
          ) : isContainer(value) ? (
            <span className="text-text-tertiary">
              {Array.isArray(value) ? "[]" : "{}"}
            </span>
          ) : (
            <Primitive value={value} />
          )}
        </div>
      </div>
      {container && open && (
        <div className="ml-1.5 border-l border-line-structure pl-2">
          <Entries value={value} depth={depth + 1} />
        </div>
      )}
    </div>
  );
}

function Entries({ value, depth }: { value: object; depth: number }) {
  const entries = Array.isArray(value)
    ? value.map((v, i) => [String(i), v] as const)
    : Object.entries(value);
  return (
    <>
      {entries.map(([key, v]) => (
        <Entry key={key} name={key} value={v} depth={depth} />
      ))}
    </>
  );
}

export function JsonValue({ value }: { value: unknown }) {
  if (isContainer(value) && Object.keys(value).length > 0) {
    return (
      <div className="font-mono text-xs leading-5">
        <Entries value={value} depth={0} />
      </div>
    );
  }
  if (typeof value === "string") {
    return (
      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-text-primary">
        {value.trim()}
      </p>
    );
  }
  return (
    <div className="font-mono text-xs text-text-tertiary">
      {isContainer(value)
        ? Array.isArray(value)
          ? "[]"
          : "{}"
        : String(value)}
    </div>
  );
}

export function RawJson({ value }: { value: unknown }) {
  return (
    <pre className="m-0 whitespace-pre-wrap break-words bg-transparent p-0 font-mono text-xs leading-5 text-text-primary">
      {value === undefined ? "undefined" : JSON.stringify(value, null, 2)}
    </pre>
  );
}
