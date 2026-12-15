import assert from "node:assert/strict";
import test from "node:test";
import { buildDocsWebsiteFeedbackMessage } from "./feedback-slack.ts";

test("adds the PostHog distinct_id to the footer of comment feedback", () => {
  const payload = buildDocsWebsiteFeedbackMessage({
    page: "/changelog/2026-10-13-redesigned-session-view",
    rating: "negative",
    comment: "Hard to find the root observation",
    distinctId: "cl123user",
  });

  const footer = payload.blocks?.at(-1);
  assert.equal(footer?.type, "context");
  assert.ok(
    footer?.type === "context" &&
      footer.elements.some(
        (e) => e.text === "👤 PostHog distinct_id: cl123user",
      ),
  );
});

test("marks the visitor as unknown when no distinct_id was sent", () => {
  const payload = buildDocsWebsiteFeedbackMessage({
    page: "/docs",
    rating: "positive",
    comment: "Nice",
  });

  assert.match(JSON.stringify(payload.blocks), /PostHog distinct_id: unknown/);
});

test("appends the distinct_id to bare ratings only when present", () => {
  assert.match(
    buildDocsWebsiteFeedbackMessage({
      page: "/docs",
      rating: "positive",
      distinctId: "abc",
    }).text,
    /, PostHog distinct_id: abc$/,
  );
  assert.doesNotMatch(
    buildDocsWebsiteFeedbackMessage({ page: "/docs", rating: "positive" }).text,
    /PostHog/,
  );
});

test("keeps Slack markup in a bare rating literal", () => {
  const { text } = buildDocsWebsiteFeedbackMessage({
    page: "/docs<!channel><https://example.com|Open>&",
    rating: "positive",
  });

  assert.doesNotMatch(text, /[<>]/);
  assert.match(
    text,
    /\/docs&lt;!channel&gt;&lt;https:\/\/example\.com\|Open&gt;&amp; /,
  );
});
