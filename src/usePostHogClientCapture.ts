import { type CaptureResult, type CaptureOptions } from "posthog-js";
import { usePostHog } from "posthog-js/react";
import { readAnalyticsConsent } from "@/lib/cookie-consent";

// Event definitions: maps event names to their required properties
// This preserves existing PostHog event structure while adding type safety
interface EventDefinitions {
  copy_page: { type: "copy" | "chatgpt" | "claude" | "mcp" };
  docs_feedback: { rating: "positive" | "negative"; page: string };
  docs_feedback_comment: {
    rating: "positive" | "negative" | "submitted" | null;
    page: string;
  };
  copy_agent_prompt: {
    source: "agent_prompt_callout";
    path: string;
    prompt_char_count: number;
  };
  "demo:view_trace_in_langfuse_clicked": {
    source:
      | "qa_chatbot"
      | "image_generator"
      | "sentiment_classifier"
      | "voice_agent"
      | "rock_paper_scissors"
      | "jev_evals_blog";
    trace_url: string;
  };
  "demo:sentiment_analyze_submitted": {
    source: "jev_evals_blog" | "sentiment_classifier";
    /** Both engines run side-by-side on the blog compare widget. */
    mode: "compare" | "single";
    engine?: "jev" | "llm";
    from_example: boolean;
    text_char_count: number;
    classification_count?: number;
  };
  "home:start_free_clicked": {
    source: "home_hero";
    path: string;
  };
  "home:documentation_clicked": {
    source: "home_hero";
    path: string;
  };
  "home:onboard_with_ai_clicked": {
    source: "home_hero";
    path: string;
  };
  "home:watch_demo_clicked": {
    source: "home_feature_tabs";
    path: string;
  };
  "blog:sign_up_clicked": {
    placement: "sidebar" | "article";
    path: string;
  };
  "customer_story:sign_up_clicked": {
    placement: "sidebar" | "article";
    path: string;
  };
}

type EventName = keyof EventDefinitions;

export const usePostHogClientCapture = () => {
  const posthog = usePostHog();

  // Type-safe wrapper that enforces correct event names and properties
  function capture<E extends EventName>(
    eventName: E,
    properties: EventDefinitions[E],
    options?: CaptureOptions,
  ): CaptureResult | void {
    return posthog.capture(eventName, properties, options);
  }

  return capture;
};

// Lets server-side feedback be joined to the visitor's PostHog person. The
// cookie is shared across *.langfuse.com, so for signed-in Langfuse Cloud users
// this is the ID the app passed to posthog.identify().
export const usePostHogDistinctId = () => {
  const posthog = usePostHog();

  return (): string | undefined => {
    try {
      // Without analytics consent PostHog runs cookieless, and its ID must not
      // leave the browser.
      if (
        !posthog.__loaded ||
        readAnalyticsConsent() !== "granted" ||
        !posthog.has_opted_in_capturing()
      ) {
        return undefined;
      }
      const distinctId = posthog.get_distinct_id();
      return distinctId && distinctId !== "$posthog_cookieless"
        ? distinctId
        : undefined;
    } catch {
      return undefined;
    }
  };
};
