"use client";

import { Bot, UserRound, Wrench } from "lucide-react";
import type { TranscriptEntry } from "./model";
import { TextBlock } from "./IOPreview";
import { Icon, cn } from "./ui";

const PRESENTATION: Record<
  string,
  { label: string; icon: typeof Bot; wrapper: string; container: string }
> = {
  user: {
    label: "User",
    icon: UserRound,
    wrapper: "justify-end",
    container: "bg-message-user max-w-[min(85%,48rem)] rounded-2xl px-4 py-2.5",
  },
  assistant: {
    label: "Assistant",
    icon: Bot,
    wrapper: "justify-start",
    container: "bg-muted max-w-[min(85%,48rem)] rounded-2xl px-4 py-2.5",
  },
  tool: {
    label: "Tool",
    icon: Wrench,
    wrapper: "justify-start",
    container: "w-full",
  },
};

/** The app's Messages tab for a single trace. */
export function MessagesView({
  entries,
  onOpenObservation,
}: {
  entries: TranscriptEntry[];
  onOpenObservation: (observationId: string) => void;
}) {
  if (entries.length === 0) {
    return (
      <div className="text-muted-foreground p-3 text-sm">
        This trace has no messages.
      </div>
    );
  }
  return (
    <div className="scrollbar-visible h-full min-h-0 w-full overflow-y-auto">
      <div className="flex min-h-0 flex-col gap-3 p-4">
        {entries.map((entry, index) => {
          const presentation =
            PRESENTATION[entry.role] ?? PRESENTATION.assistant;
          const showSender =
            index === 0 || entries[index - 1].role !== entry.role;
          return (
            <div
              key={entry.key}
              className={cn("flex w-full", presentation.wrapper)}
            >
              <article
                data-session-message-role={entry.role}
                className={cn(
                  "group/bubble min-w-0 overflow-hidden",
                  presentation.container,
                )}
              >
                {showSender ? (
                  <div className="text-foreground mb-1 flex min-w-0 items-center gap-1.5 font-mono text-[11px]">
                    <Icon icon={presentation.icon} size="sm" />
                    <span className="text-foreground truncate">
                      {presentation.label}
                    </span>
                  </div>
                ) : null}
                <TextBlock text={entry.text} />
                <div
                  className={cn(
                    "text-muted-foreground text-2xs mt-2 flex items-center gap-3 font-mono",
                    entry.role === "user" ? "justify-end" : "justify-start",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onOpenObservation(entry.observationId)}
                    className={cn(
                      "hover:text-foreground decoration-muted-foreground/40 hover:decoration-foreground/40 invisible underline underline-offset-2 group-hover/bubble:visible group-has-[:focus-visible]/bubble:visible pointer-coarse:visible",
                      entry.role !== "user" && "order-1",
                    )}
                  >
                    Open observation
                  </button>
                  <time dateTime={new Date(entry.timestampMs).toISOString()}>
                    {new Date(entry.timestampMs).toLocaleTimeString()}
                  </time>
                </div>
              </article>
            </div>
          );
        })}
      </div>
    </div>
  );
}
