import { NextRequest, NextResponse } from "next/server";
import {
  buildDocsWebsiteFeedbackMessage,
  sendFeedbackToSlack,
} from "@/lib/feedback-slack";

export const runtime = "nodejs";

// PostHog distinct IDs are UUIDs or Langfuse user IDs; drop anything else so
// the client cannot inject arbitrary text into the Slack message.
const parseDistinctId = (value: unknown): string | undefined =>
  typeof value === "string" && /^[\w.@:+-]{1,200}$/.test(value)
    ? value
    : undefined;

// The widget sends the current pathname. Anything else is rejected so the
// Slack message cannot carry arbitrary text, links, or mentions.
const PAGE_PATTERN = /^\/[^\s<>&]{0,499}$/;
const MAX_COMMENT_LENGTH = 5_000;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      page?: unknown;
      feedback?: unknown;
      comment?: unknown;
      distinctId?: unknown;
    };

    const page =
      typeof body.page === "string" && PAGE_PATTERN.test(body.page)
        ? body.page
        : "";
    const rating = typeof body.feedback === "string" ? body.feedback : "";
    const comment =
      typeof body.comment === "string" && body.comment.trim().length > 0
        ? body.comment.slice(0, MAX_COMMENT_LENGTH)
        : undefined;
    const distinctId = parseDistinctId(body.distinctId);

    if (!page || !["positive", "negative"].includes(rating)) {
      return NextResponse.json({}, { status: 400, statusText: "Bad Request" });
    }

    await sendFeedbackToSlack(
      buildDocsWebsiteFeedbackMessage({ page, rating, comment, distinctId }),
    );

    return NextResponse.json({ status: "OK" });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {},
      { status: 500, statusText: "Internal Server Error" },
    );
  }
}
