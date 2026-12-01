import { NextRequest, NextResponse } from "next/server";
import {
  buildDocsWebsiteFeedbackMessage,
  sendFeedbackToSlack,
} from "@/lib/feedback-slack";
import { rateLimit } from "@/lib/rateLimit";

const MAX_PAGE_LENGTH = 300;
const MAX_COMMENT_LENGTH = 3000;

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!rateLimit(request, { limit: 10, windowMs: 60_000 }).success) {
    return NextResponse.json({}, { status: 429 });
  }

  try {
    const body = (await request.json()) as {
      page?: unknown;
      feedback?: unknown;
      comment?: unknown;
    };

    const page = typeof body.page === "string" ? body.page : "";
    const rating = typeof body.feedback === "string" ? body.feedback : "";
    const comment =
      typeof body.comment === "string" && body.comment.trim().length > 0
        ? body.comment
        : undefined;

    // `page` is the pathname of the rated page, sent by the feedback widget.
    if (
      !page.startsWith("/") ||
      page.length > MAX_PAGE_LENGTH ||
      (comment?.length ?? 0) > MAX_COMMENT_LENGTH ||
      !["positive", "negative"].includes(rating)
    ) {
      return NextResponse.json({}, { status: 400, statusText: "Bad Request" });
    }

    await sendFeedbackToSlack(
      buildDocsWebsiteFeedbackMessage({ page, rating, comment }),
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
