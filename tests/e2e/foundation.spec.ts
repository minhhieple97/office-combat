import { expect, test } from "@playwright/test";

test.use({ locale: "fr-FR" });

test("Vietnamese is default and the scene slug and query survive a locale change", async ({ page, request }) => {
  const english = await request.get("/", { headers: { "accept-language": "en" }, maxRedirects: 0 });
  expect(english.headers().location).toMatch(/\/en$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/vi$/);
  await expect(page.getByRole("heading", { name: "Công Sở Thực Chiến" })).toBeVisible();
  await page.goto("/vi/arena/late-night-ping?from=lobby");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/arena\/late-night-ping\?from=lobby$/);
  await expect(page.getByRole("heading", { name: "The 10:30 PM Slack ping" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("theme colors and all three stealth modes persist", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/en");
  const html = page.locator("html");
  await expect(html).toHaveClass("light");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(251, 247, 238)");
  await page.getByRole("button", { name: "Switch theme" }).click();
  await expect(html).toHaveClass("dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(14, 15, 20)");
  await page.getByRole("button", { name: "Muted" }).click();
  await page.getByRole("button", { name: "Voice and sound effects" }).click();
  await page.reload();
  await expect(html).toHaveClass("dark");
  await page.getByRole("button", { name: "Sound effects only" }).click();
  await expect(page.getByRole("button", { name: "Muted" })).toBeVisible();
});
