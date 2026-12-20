import { expect, test } from "@playwright/test";

/** The motion layer is an enhancement: these guard the rules it must keep. */

test("with reduced motion the page is static and fully visible", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1366, height: 900 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/\bmotion\b/);
  await expect(page.locator("h1:visible")).toBeVisible();
  await expect(page.locator("[data-hero-door]").first()).toBeHidden();
  await page.locator("[data-study-stage]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  // No WebGL: the CSS finish chips stay, links work.
  await expect(page.locator("[data-study-stage] canvas")).toHaveCount(0);
  await expect(page.locator("[data-study-chip]").first()).toBeVisible();
  await expect(page.locator("[data-study-link]")).toHaveCount(3);
  await context.close();
});

test("with motion on, the headline splits into lines and smooth scroll starts", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes("reduced-motion"), "motion is off in this project");
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bmotion\b/);
  await expect(page.locator("[data-hero-title]")).toHaveAttribute("data-split", "true");
  await expect(page.locator("html")).toHaveClass(/\blenis\b/);
  // Screen readers get the whole headline, not split fragments.
  await expect(page.locator("[data-hero-title]")).toHaveAttribute("aria-label", /long dinners/);
});
