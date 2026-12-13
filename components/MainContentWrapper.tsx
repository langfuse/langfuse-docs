"use client";

import { usePathname } from "next/navigation";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  usePostHogClientCapture,
  usePostHogDistinctId,
} from "@/src/usePostHogClientCapture";
import { Button } from "./ui/button";
import { Link } from "./ui/link";
import {
  Copy as CopyIcon,
  LifeBuoy,
  ThumbsDown,
  ThumbsUp,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import { Textarea } from "./ui/textarea";
import { NotebookBanner } from "./NotebookBanner";
import { COOKBOOK_ROUTE_MAPPING } from "@/lib/cookbook_route_mapping";
import { cn } from "@/lib/utils";
import { Image } from "./ui/image";
import { Dialog, DialogContent } from "./ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import IconChatGPT from "./icons/chatgpt";
import IconClaude from "./icons/claude";
import IconMCP from "./icons/mcp";
import { HoverCorners } from "./ui/corner-box";

/** Paths where the page already shows feedback (DocBodyChrome); skip duplicate here. */
const pathsWithoutFooterWidgets = [
  "/blog",
  "/users",
  "/support",
  "/about",
  "/brand",
  "/careers",
  "/press",
  "/partners",
  "/watch-demo",
  "/enterprise",
  "/chat-agents",
  "/coding-agents",
  "/workflow-automation",
  "/financial-services",
  "/healthcare",
  "/events",
  "/changelog",
  "/resources",
  "/compare",
  "/cn",
  "/community",
  "/cookie-policy",
  "/find-us",
  "/india",
  "/japan",
  "/advent",
  "/kr",
  "/oss-friends",
  "/reinvent",
  "/privacy",
  "/research",
  "/terms",
  "/wrapped",
];
const pathsWithCopyAsMarkdownButton = [
  "/docs",
  "/self-hosting",
  "/guide",
  "/faq",
  "/integrations",
  "/handbook",
  "/security",
  "/enterprise",
  "/chat-agents",
  "/coding-agents",
  "/workflow-automation",
  "/financial-services",
  "/healthcare",
  "/resources",
  "/compare",
  "/academy",
];
const isCustomerStory = (pathname: string) => pathname.startsWith("/users/");

export const CopyMarkdownButton = () => {
  const pathname = usePathname();
  const capture = usePostHogClientCapture();
  const [copyState, setCopyState] = useState<
    "idle" | "loading" | "copied" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState<string>("Error Copying");
  const timeoutIdRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutIdRef.current) {
        clearTimeout(timeoutIdRef.current);
      }
    };
  }, []);

  const getMarkdownUrl = () => {
    let basePath = pathname ?? "";
    if (basePath.startsWith("/")) basePath = basePath.substring(1);
    if (basePath.endsWith("/")) basePath = basePath.slice(0, -1);
    if (!basePath) basePath = "index"; // Handle root index page
    return `/${basePath}.md`;
  };

  const getMarkdownFullUrl = () => {
    if (typeof window === "undefined") return "";
    const mdPath = getMarkdownUrl();
    return `${window.location.origin}${mdPath}`;
  };

  const handleCopy = async () => {
    // Clear any existing timeout before starting a new operation
    if (timeoutIdRef.current) {
      clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }

    setCopyState("loading");
    setErrorMessage("");

    capture("copy_page", { type: "copy" });

    const mdUrl = getMarkdownUrl();

    try {
      const response = await fetch(mdUrl, {
        headers: { Accept: "text/markdown" },
      });
      if (!response.ok) {
        if (response.status === 404) {
          setErrorMessage("Source Files Not Found");
        } else {
          setErrorMessage("Fetch Error");
        }
        setCopyState("error");
        timeoutIdRef.current = setTimeout(() => {
          setCopyState("idle");
          timeoutIdRef.current = null;
        }, 3000);
        return;
      }
      const markdown = await response.text();

      await navigator.clipboard.writeText(markdown);
      setCopyState("copied");
      timeoutIdRef.current = setTimeout(() => {
        setCopyState("idle");
        timeoutIdRef.current = null;
      }, 2000);
    } catch (error: any) {
      console.error("Failed to copy markdown:", error);
      if (
        error?.name === "NotAllowedError" ||
        error?.name === "SecurityError"
      ) {
        setErrorMessage("Clipboard Permission Denied");
      } else {
        setErrorMessage("Copy Error");
      }
      setCopyState("error");
      timeoutIdRef.current = setTimeout(() => {
        setCopyState("idle");
        timeoutIdRef.current = null;
      }, 3000);
    }
  };

  const getChatGPTUrl = () => {
    const mdUrl = getMarkdownFullUrl();
    const prompt = `Read from ${mdUrl} so I can ask questions about it.`;
    return `https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}`;
  };

  const getClaudeUrl = () => {
    const mdUrl = getMarkdownFullUrl();
    const prompt = `Read from ${mdUrl} so I can ask questions about it.`;
    return `https://claude.ai/new?q=${encodeURIComponent(prompt)}`;
  };

  const handleChatGPTClick = () => {
    capture("copy_page", { type: "chatgpt" });
  };

  const handleClaudeClick = () => {
    capture("copy_page", { type: "claude" });
  };

  const isDisabled = copyState === "loading" || copyState === "copied";
  const isError = copyState === "error";

  // Self-guard: only render on pages that should have the copy button.
  // All hooks are above so this conditional return is safe.
  const shouldShow = pathsWithCopyAsMarkdownButton.some((prefix) =>
    (pathname ?? "").startsWith(prefix),
  );
  if (!shouldShow) return null;

  let buttonText = "Copy page";
  if (copyState === "loading") {
    buttonText = "Copying...";
  } else if (copyState === "copied") {
    buttonText = "Copied!";
  } else if (copyState === "error") {
    buttonText = errorMessage;
  }

  return (
    <div className="group relative inline-flex items-center p-1 button-wrapper">
      <HoverCorners />
      <div
        className={cn(
          "inline-flex h-[26px] items-stretch overflow-hidden rounded-[1px] border border-line-structure dark:border-line-cta bg-surface-bg text-text-secondary [box-shadow:0_4px_8px_0_rgba(0,0,0,0.05),0_4px_4px_0_rgba(0,0,0,0.03)]",
          isDisabled || isError ? "opacity-70" : "",
          isError ? "border-destructive/50" : "",
        )}
      >
        <button
          type="button"
          disabled={isDisabled || isError}
          onClick={handleCopy}
          className={cn(
            "inline-flex items-center px-[8px] py-0.75 font-sans text-[12px] font-[450] leading-[150%] tracking-[-0.06px] [font-variant-numeric:ordinal] transition-colors min-w-[80px] max-w-[160px] overflow-hidden",
            isDisabled || isError
              ? "cursor-not-allowed"
              : "cursor-pointer hover:bg-surface-1/80",
          )}
        >
          <span className="truncate">{buttonText}</span>
        </button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Open copy options"
              disabled={isError}
              className={cn(
                "inline-flex w-[24px] items-center justify-center border-l border-line-structure transition-colors",
                isError
                  ? "cursor-not-allowed"
                  : "cursor-pointer hover:bg-surface-1/80",
              )}
            >
              <ChevronDown className="h-3 w-3" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[220px]">
            <DropdownMenuItem
              onClick={handleCopy}
              disabled={isDisabled}
              className="cursor-pointer"
            >
              <CopyIcon className="w-3.5 h-3.5 shrink-0" />
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-medium text-text-primary">Copy page</span>
                <span className="text-[11px] text-text-tertiary leading-[1.3]">
                  Copy page as Markdown for LLMs
                </span>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a
                href={getChatGPTUrl()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleChatGPTClick}
                className="cursor-pointer no-underline"
              >
                <IconChatGPT className="w-3.5 h-3.5 shrink-0" />
                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <span className="flex gap-1 items-center font-medium text-text-primary">
                    Open in ChatGPT
                    <ExternalLink
                      className="h-[1em] w-[1em] shrink-0"
                      strokeWidth={1.7}
                    />
                  </span>
                  <span className="text-[11px] text-text-tertiary leading-[1.3]">
                    Ask questions about this page
                  </span>
                </div>
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a
                href={getClaudeUrl()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleClaudeClick}
                className="cursor-pointer no-underline"
              >
                <IconClaude className="w-3.5 h-3.5 shrink-0" />
                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <span className="flex gap-1 items-center font-medium text-text-primary">
                    Open in Claude
                    <ExternalLink
                      className="h-[1em] w-[1em] shrink-0"
                      strokeWidth={1.7}
                    />
                  </span>
                  <span className="text-[11px] text-text-tertiary leading-[1.3]">
                    Ask questions about this page
                  </span>
                </div>
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link
                href="/docs/docs-mcp"
                onClick={() => {
                  capture("copy_page", { type: "mcp" });
                }}
                target="_blank"
                className="cursor-pointer no-underline"
              >
                <IconMCP className="w-3.5 h-3.5 shrink-0" />
                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <span className="flex gap-1 items-center font-medium text-text-primary">
                    Install Docs MCP server
                    <ExternalLink
                      className="h-[1em] w-[1em] shrink-0"
                      strokeWidth={1.7}
                    />
                  </span>
                  <span className="text-[11px] text-text-tertiary leading-[1.3]">
                    Add to Cursor, Claude Code, VS Code, etc
                  </span>
                </div>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

export const MainContentWrapper = ({
  children,
  showCopyButton,
}: {
  children?: ReactNode;
  /** Override the path-based copy button. Post pages render it in the header. */
  showCopyButton?: boolean;
}) => {
  const pathname = usePathname();
  const cookbook = COOKBOOK_ROUTE_MAPPING.find(
    (cookbook) => cookbook.path === pathname,
  );

  const shouldShowCopyButton =
    showCopyButton ??
    pathsWithCopyAsMarkdownButton.some((prefix) =>
      (pathname ?? "").startsWith(prefix),
    );

  return (
    <>
      {shouldShowCopyButton && (
        <div className="flex flex-wrap gap-2 items-center mt-5">
          <CopyMarkdownButton key={pathname} />
        </div>
      )}

      {cookbook ? (
        <NotebookBanner src={cookbook.ipynbPath} className="mt-4 mb-4" />
      ) : null}

      {children}
      {!pathsWithoutFooterWidgets.some(
        (path) => pathname === path || (pathname ?? "").startsWith(path + "/"),
      ) ? (
        <div
          className="flex flex-col gap-2 px-4 py-4 md:px-6 xl:px-8"
          id="docs-feedback"
        >
          <span className="text-sm font-medium">Was this page helpful?</span>
          <div className="flex items-center justify-between gap-2">
            <DocsFeedback key={pathname} showLabel={false} />
            <DocsSupport />
          </div>
        </div>
      ) : null}
    </>
  );
};

export const DocsSupport = () => {
  return (
    <div className="flex gap-3 items-center">
      <Button
        variant="secondary"
        size="small"
        href="/support"
        icon={<LifeBuoy className="w-3.25 h-3.25" />}
      >
        Support
      </Button>
    </div>
  );
};

export const DocsFeedback = ({ showLabel = true }: { showLabel?: boolean }) => {
  const pathname = usePathname();
  const capture = usePostHogClientCapture();
  const getDistinctId = usePostHogDistinctId();
  const [selected, setSelected] = useState<
    "positive" | "negative" | "submitted" | null
  >(null);
  const [feedbackComment, setFeedbackComment] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [commentSubmitting, setCommentSubmitting] = useState<boolean>(false);

  // Controls the prominent follow-up dialog shown after any rating
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);

  const handleFeedbackSelection = (newSelection: "positive" | "negative") => {
    // For both positive and negative feedback, open dialog immediately
    setSelected(newSelection);
    setDialogOpen(true);
    setFeedbackComment("");
    setSubmitting(true);

    capture("docs_feedback", {
      rating: newSelection,
      page: pathname ?? "",
    });

    fetch("/api/feedback", {
      method: "POST",
      body: JSON.stringify({
        page: pathname ?? "",
        feedback: newSelection,
        distinctId: getDistinctId(),
      }),
    })
      .then(() => {
        setSubmitting(false);
      })
      .catch(() => {
        setSelected(null);
        setDialogOpen(false);
        setSubmitting(false);
      });
  };

  const handleFeedbackCommentSubmit = () => {
    setCommentSubmitting(true);

    capture("docs_feedback_comment", {
      rating: selected,
      page: pathname ?? "",
    });

    fetch("/api/feedback", {
      method: "POST",
      body: JSON.stringify({
        page: pathname ?? "",
        feedback: selected,
        comment: feedbackComment,
        distinctId: getDistinctId(),
      }),
    })
      .then(() => {
        setSelected("submitted");
        setFeedbackComment("");
        setCommentSubmitting(false);
      })
      .catch(() => {
        setSelected(null);
        setDialogOpen(false);
        setCommentSubmitting(false);
      });
  };

  return (
    <div className="flex gap-2 items-center">
      {showLabel && (
        <span className="text-sm font-medium">Was this page helpful?</span>
      )}
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="small"
          onClick={() => handleFeedbackSelection("positive")}
          disabled={submitting}
          icon={<ThumbsUp className="w-3.25 h-3.25" />}
        >
          Good
        </Button>
        <Button
          variant="secondary"
          size="small"
          onClick={() => handleFeedbackSelection("negative")}
          disabled={submitting}
          icon={<ThumbsDown className="w-3.25 h-3.25" />}
        >
          Bad
        </Button>
      </div>

      {/* Dialog for feedback follow-up */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setSelected(null);
            setFeedbackComment("");
          }
        }}
      >
        <DialogContent className="max-w-lg">
          {selected === "submitted" ? (
            // Thank you view
            <div className="flex flex-col gap-4 items-center py-4 text-center">
              <ThumbsUp className="w-12 h-12 text-green-500" />
              <h4 className="text-lg font-semibold">
                Thank you for your feedback!
              </h4>
              <p className="text-sm text-muted-foreground">
                We appreciate you taking the time to help us improve.
              </p>
              <Button
                variant="outline"
                size="lg"
                className="mt-4"
                onClick={() => {
                  setDialogOpen(false);
                  setSelected(null);
                }}
              >
                Done
              </Button>
            </div>
          ) : selected === "positive" ? (
            // Positive feedback follow-up
            <div className="flex flex-col gap-6">
              <div className="flex gap-4 items-start">
                <ThumbsUp className="mt-1 w-8 h-8 text-green-500" />
                <div>
                  <h4 className="mb-2 text-lg font-semibold">
                    What was most helpful?
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Let us know what you found most useful (optional).
                  </p>
                </div>
              </div>
              <Textarea
                placeholder="What was most helpful about this page?"
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
              />
              <div className="flex justify-end">
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={commentSubmitting}
                  onClick={handleFeedbackCommentSubmit}
                >
                  {commentSubmitting ? "Submitting…" : "Send feedback"}
                </Button>
              </div>
            </div>
          ) : (
            // Negative feedback follow-up
            <div className="flex flex-col gap-6">
              <div className="flex gap-4 items-start">
                <Image
                  src="/images/people/marcklingen.jpg"
                  alt="Marc Klingen"
                  width={48}
                  height={48}
                  className="rounded-full aspect-square shrink-0"
                />
                <p className="text-sm leading-relaxed">
                  Documentation is super important to us and we genuinely want
                  to make it better. Could you share what was unclear or missing
                  on this page? Thank you for any hints! <br />
                  <span className="inline-block mt-2">
                    –{" "}
                    <Link
                      href="https://www.linkedin.com/in/marcklingen"
                      className="font-medium underline-offset-4 hover:underline"
                      target="_blank"
                    >
                      Marc Klingen
                    </Link>
                    , Co-founder &amp; Docs Lead
                  </span>
                </p>
              </div>

              <Textarea
                placeholder="Let us know how we can improve. Include your email if you'd like a reply."
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
              />

              <div className="flex justify-end">
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={
                    commentSubmitting || feedbackComment.trim().length === 0
                  }
                  onClick={handleFeedbackCommentSubmit}
                >
                  {commentSubmitting ? "Submitting…" : "Send feedback"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
