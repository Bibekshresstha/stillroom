import { expect, test } from "@playwright/test";

const priceOf = (text: string) => Number(text.replace(/[^\d.]/g, ""));

test("the price slider: the label rides with the thumb, and the filter applies on release", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "mouse drag; phones use the same inputs by touch");
  await page.goto("/collections/all");
  const slider = page.locator('[data-testid="price-range"]:visible').first();
  const min = slider.getByRole("slider", { name: "Minimum price" });
  const tag = slider.locator(".price-tag").first();
  await expect(tag).toHaveText("$36");

  const box = (await min.boundingBox())!;
  const before = (await tag.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 11, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + 11 + box.width * 0.3 * (i / 8), y);

  // Mid-drag: a new price, further right, and nothing applied yet.
  await expect(tag).not.toHaveText("$36");
  expect((await tag.boundingBox())!.x).toBeGreaterThan(before.x + 20);
  expect(page.url()).not.toMatch(/min=/);

  await page.mouse.up();
  await expect(page).toHaveURL(/min=\d+/);
  const applied = Number(new URL(page.url()).searchParams.get("min"));
  expect(priceOf(await tag.innerText())).toBe(applied);
  await expect(min).toHaveAttribute("aria-valuetext", (await tag.innerText()).trim());
});

test("the price slider works from the keyboard", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "keyboard");
  await page.goto("/collections/all");
  const max = page
    .locator('[data-testid="price-range"]:visible')
    .first()
    .getByRole("slider", { name: "Maximum price" });
  await max.focus();
  for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowLeft");
  await expect(page).toHaveURL(/max=\d+/);
  expect(Number(new URL(page.url()).searchParams.get("max"))).toBeLessThan(17800);
});
