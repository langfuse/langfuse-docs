import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright";

// Run against a local docs server with node --test scripts/test-glossary-e2e.mjs.
const url = new URL(
  "/docs/glossary",
  process.env.BASE_URL ?? "http://localhost:3333",
);

test("glossary related links", async (t) => {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL,
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  t.beforeEach(async () => {
    await page.goto("about:blank");
    await page.goto(url.href);
  });
  page.setDefaultTimeout(5000);
  const search = page.getByPlaceholder("Search terms...");
  const observation = page.locator("#observation");
  const link = page.locator('#agent-graph a[href="#observation"]');

  await t.test("reveals a term hidden by search", async () => {
    await search.fill("Agent Graph");
    await observation.waitFor({ state: "detached", timeout: 3000 });
    await link.click();
    await page.waitForURL("**#observation");
    await observation.waitFor();
    assert.ok(
      await observation.evaluate(
        (el) => el.getBoundingClientRect().top < innerHeight,
      ),
    );
    assert.equal(await search.inputValue(), "");
  });

  await t.test("reveals a term hidden by category", async () => {
    await page
      .getByRole("button", { name: "Observability", exact: true })
      .first()
      .click();
    const target = page.locator("#llm-as-a-judge");
    await target.waitFor({ state: "detached" });
    await page
      .locator('#ai-engineering-loop a[href="#llm-as-a-judge"]')
      .click();
    await page.waitForURL("**#llm-as-a-judge");
    await target.waitFor();
    assert.ok(
      await target.evaluate(
        (el) => el.getBoundingClientRect().top < innerHeight,
      ),
    );
  });

  await t.test(
    "keeps a category that already includes the target",
    async () => {
      const filter = page
        .getByRole("button", { name: "Observability", exact: true })
        .first();
      await filter.click();
      await link.press("Enter");
      await page.waitForURL("**#observation");
      assert.equal(
        await page.getByText("Clear all", { exact: true }).count(),
        1,
      );
    },
  );
});
