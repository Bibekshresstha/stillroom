import { expect, test } from "@playwright/test";

/**
 * The main customer journey:
 * home -> room -> product -> choose Walnut -> add to cart -> drawer shows the
 * line -> change quantity -> subtotal updates -> checkout link is present.
 */
test("a shopper can pick a finish, add it to the cart and reach checkout", async ({ page, browserName }) => {
  await page.goto("/");
  await expect(page.locator("h1:visible")).toContainText("Furniture for long dinners");

  // Home -> Dining (room tiles are links named after the room).
  await page
    .getByRole("link", { name: /^Dining\b/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/collections\/the-communal-hearth/);
  await expect(page.locator("h1:visible")).toHaveText("Dining");

  // Collection -> product.
  const card = page.getByRole("link", { name: "Oak Timber Dining Chair" });
  await card.click();
  await expect(page).toHaveURL(/\/products\/oak-timber-dining-chair/);
  await expect(page.locator("h1:visible")).toHaveText("Oak Timber Dining Chair");

  // Choose Walnut: the URL follows the selection.
  await page.locator("label:visible", { hasText: /^Walnut$/ }).click();
  await expect(page).toHaveURL(/wood-finish=walnut/);
  await expect(page.getByRole("radio", { name: "Walnut" })).toBeChecked();

  await page.getByTestId("add-to-cart").click();

  const drawer = page.getByTestId("cart-drawer");
  await expect(drawer).toBeVisible();
  const line = drawer.getByTestId("cart-line");
  await expect(line).toHaveCount(1);
  await expect(line).toContainText("Oak Timber Dining Chair");
  await expect(line).toContainText("Wood Finish: Walnut");
  await expect(drawer.getByTestId("checkout-link")).toBeVisible();

  const subtotal = drawer.getByTestId("cart-subtotal");
  await expect(subtotal).toHaveText("$229");

  await drawer.getByRole("button", { name: "Increase quantity of Oak Timber Dining Chair" }).click();
  await expect(drawer.getByTestId("line-quantity")).toHaveText("2");
  await expect(subtotal).toHaveText("$458");

  // The checkout link appears again once Shopify confirms the update.
  const checkout = drawer.getByTestId("checkout-link");
  await expect(checkout).toBeVisible();
  await expect(checkout).toHaveAttribute("href", /^https:\/\//);

  // Escape closes the drawer and returns focus to the button that opened it.
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  // Safari doesn't focus a button on mouse click, so there's no opener to return to there.
  if (browserName !== "webkit") await expect(page.getByTestId("add-to-cart")).toBeFocused();
});
