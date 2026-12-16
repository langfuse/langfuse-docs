"use client";

import { ChevronDown, FoldVertical, UnfoldVertical } from "lucide-react";
import { useState, type ReactNode } from "react";
import { isEmptyValue, messageText, toChatView } from "./model";
import { CopyButton, JsonRaw, JsonTable, useJsonTableState } from "./JsonViews";
import { Icon, cn } from "./ui";

export type ViewMode = "formatted" | "raw";

const hoverButton =
  "text-muted-foreground hover:text-foreground inline-flex h-6 w-6 items-center justify-center rounded-md text-sm whitespace-nowrap transition-colors hover:bg-transparent";

export function IOSection({
  title,
  actions,
  dense = false,
  children,
}: {
  title: string;
  actions?: ReactNode;
  dense?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="group/iosection flex max-h-full min-h-0 max-w-full min-w-0 flex-col">
      <div className="io-message-header flex h-8 items-center justify-between px-0 text-sm font-bold capitalize">
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${open ? "Collapse" : "Expand"} ${title}`}
          onClick={() => setOpen((o) => !o)}
          className="focus-visible:ring-ring flex h-full min-w-0 shrink cursor-pointer items-center gap-2 rounded-sm text-left capitalize focus-visible:ring-2 focus-visible:outline-hidden"
        >
          <span className="min-w-0 truncate" title={title}>
            {title}
          </span>
          <span className="-ml-1 flex shrink-0 translate-y-px">
            <Icon
              icon={ChevronDown}
              className={cn("transition-transform", !open && "-rotate-90")}
            />
          </span>
        </button>
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => setOpen((o) => !o)}
          className="h-full min-w-0 flex-1 cursor-pointer"
        />
        <div className="mr-1 flex shrink-0 flex-row items-center gap-1 opacity-0 transition-opacity group-hover/iosection:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
          {actions}
        </div>
      </div>
      {open ? (
        <div className="pt-1">
          <div
            className={cn(
              "bg-surface-section overflow-hidden rounded-md px-3",
              dense ? "py-1" : "py-2",
            )}
          >
            {children}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function TextBlock({ text }: { text: string }) {
  const paragraphs = text
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <div className="group/markdown text-foreground-secondary grid gap-2">
      <div className="space-y-2 overflow-x-auto text-sm wrap-break-word">
        {paragraphs.map((paragraph, index) => (
          <p key={index} className="mb-2 whitespace-pre-wrap last:mb-0">
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  );
}

/** A labeled value: text renders as paragraphs, everything else as the JSON table. */
export function ValueSection({
  title,
  value,
}: {
  title: string;
  value: unknown;
}) {
  const table = useJsonTableState(value);
  const text = typeof value === "string" ? value : null;
  const isTable =
    text === null && !isEmptyValue(value) && typeof value === "object";
  return (
    <IOSection
      title={title}
      dense={isTable}
      actions={
        <>
          {isTable ? (
            <button
              type="button"
              title={
                table.isFullyExpanded ? "Collapse all rows" : "Expand all rows"
              }
              aria-label={
                table.isFullyExpanded ? "Collapse all rows" : "Expand all rows"
              }
              onClick={
                table.isFullyExpanded ? table.collapseAll : table.expandAll
              }
              className={hoverButton}
            >
              <Icon
                icon={table.isFullyExpanded ? FoldVertical : UnfoldVertical}
              />
            </button>
          ) : null}
          <CopyButton value={value} />
        </>
      }
    >
      {text !== null ? (
        <TextBlock text={text} />
      ) : isTable ? (
        <JsonTable
          value={value}
          expanded={table.expanded}
          onExpandedChange={table.setExpanded}
        />
      ) : (
        <div className="font-mono text-xs/5">
          <span className="text-json-value-nullish">
            {value === null ? "null" : String(value)}
          </span>
        </div>
      )}
    </IOSection>
  );
}

export function RawSection({
  title,
  value,
}: {
  title: string;
  value: unknown;
}) {
  return (
    <IOSection title={title} actions={<CopyButton value={value} />}>
      <JsonRaw value={value} />
    </IOSection>
  );
}

export function IOPreview({
  input,
  output,
  mode,
}: {
  input: unknown;
  output: unknown;
  mode: ViewMode;
}) {
  if (mode === "raw") {
    return (
      <>
        <RawSection title="Input" value={input} />
        <RawSection title="Output" value={output} />
      </>
    );
  }

  const chat = toChatView(input, output);
  if (chat) {
    return (
      <>
        {chat.messages.map((message, index) => {
          const text = messageText(message.content);
          return text !== null ? (
            <ValueSection key={index} title={message.role} value={text} />
          ) : (
            <ValueSection
              key={index}
              title={message.role}
              value={message.content}
            />
          );
        })}
        {!isEmptyValue(chat.additionalInput) ? (
          <ValueSection title="Additional Input" value={chat.additionalInput} />
        ) : null}
        {!isEmptyValue(chat.additionalOutput) ? (
          <ValueSection
            title="Additional Output"
            value={chat.additionalOutput}
          />
        ) : null}
      </>
    );
  }

  return (
    <>
      <ValueSection title="Input" value={input} />
      <ValueSection title="Output" value={output} />
    </>
  );
}
