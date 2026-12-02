"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { CornerBox } from "@/components/ui/corner-box";
import { cn } from "@/lib/utils";
import gatewayStyles from "@/components/gateway/Gateway.module.css";
import { valueProps, type GovValueProp } from "./content";

// Value drivers on /government, in the /gateway value prop layout: a tab
// list on the left and an evidence window on the right.

const TONE: Record<
  NonNullable<GovValueProp["evidence"]["lines"][number]["tone"]>,
  string
> = {
  comment: "text-text-tertiary",
  ok: "text-[color:var(--color-green-600)]",
  error: "text-[color:var(--text-code-pink)]",
};

function EvidencePanel({ prop }: { prop: GovValueProp }) {
  return (
    <>
      <div className={gatewayStyles.appHeader}>
        <div className={gatewayStyles.appTitle}>{prop.evidence.title}</div>
        <span className="truncate font-mono text-[12px] text-text-tertiary">
          {prop.evidence.note}
        </span>
      </div>
      <pre className="m-0 min-h-[300px] overflow-hidden whitespace-pre-wrap break-words bg-transparent px-5 py-4 font-mono text-[12.5px] leading-[1.7] text-text-secondary">
        {prop.evidence.lines.map((line, i) => (
          <span key={i} className={cn("block", line.tone && TONE[line.tone])}>
            {line.text || " "}
          </span>
        ))}
      </pre>
    </>
  );
}

export function GovernmentValueProps() {
  const [active, setActive] = useState(0);
  // Clicking the open prop folds it, so only the titles show.
  const [open, setOpen] = useState(true);

  const select = useCallback(
    (index: number) => {
      if (index === active && open) {
        setOpen(false);
        return;
      }
      setActive(index);
      setOpen(true);
    },
    [active, open],
  );

  return (
    <div className="grid items-start gap-10 @3xl:grid-cols-5">
      <div
        className="flex flex-col border-t border-line-structure @3xl:col-span-2"
        role="tablist"
        aria-orientation="vertical"
      >
        {valueProps.map((prop, i) => {
          const isActive = i === active;
          const isOpen = isActive && open;
          return (
            <div key={prop.title} className="border-b border-line-structure">
              <button
                type="button"
                role="tab"
                id={`government-value-tab-${i}`}
                aria-selected={isActive}
                aria-expanded={isOpen}
                aria-controls="government-value-panel"
                onClick={() => select(i)}
                className={cn(
                  "block w-full cursor-pointer py-5 pr-4 text-left font-analog text-[22px] leading-[1.2] transition-colors",
                  isOpen
                    ? "pb-2 text-text-primary"
                    : "text-text-tertiary hover:text-text-secondary",
                )}
              >
                {prop.title}
              </button>
              {isOpen && (
                // Every prop's details share one grid cell, so the open row is as
                // tall as the longest one and the page doesn't jump on a switch.
                <div className="grid max-w-[440px] pb-5">
                  {valueProps.map((detail, j) => (
                    <p
                      key={detail.title}
                      aria-hidden={j !== i || undefined}
                      className={cn(
                        "col-start-1 row-start-1 text-[15px] leading-[1.5] text-text-secondary",
                        j !== i && "invisible",
                      )}
                    >
                      {detail.body.map((part) =>
                        typeof part === "string" ? (
                          part
                        ) : (
                          <Link
                            key={part.href}
                            href={part.href}
                            className="text-text-primary underline decoration-line-structure underline-offset-4 hover:decoration-text-primary"
                          >
                            {part.text}
                          </Link>
                        ),
                      )}
                    </p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <CornerBox
        id="government-value-panel"
        role="tabpanel"
        aria-labelledby={`government-value-tab-${active}`}
        className="@container/panel min-w-0 rounded-[2px] @3xl:col-span-3 shadow-[-8px_18px_12px_rgba(0,0,0,0.02),-4px_8px_9px_rgba(0,0,0,0.03),-1px_2px_5px_rgba(0,0,0,0.04)]"
      >
        <div className={gatewayStyles.screen}>
          {/* Panels share one grid cell, so the window keeps its size. */}
          <div className={gatewayStyles.appWindow}>
            {valueProps.map((prop, i) => (
              <div
                key={prop.title}
                className={cn(
                  "min-w-0 [grid-area:1/1]",
                  i === active ? "visible" : "invisible",
                )}
                aria-hidden={i !== active}
              >
                <EvidencePanel prop={prop} />
              </div>
            ))}
          </div>
        </div>
      </CornerBox>
    </div>
  );
}
