import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "fr-FR" });

async function expectNoOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 375);
}

test("Vietnamese fallback and arena language switch preserve the neutral slug and query", async ({ page, request }) => {
  const english = await request.get("/", { headers: { "accept-language": "en" }, maxRedirects: 0 });
  expect(english.headers().location).toMatch(/\/en$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/vi$/);
  await expect(page.getByRole("heading", { name: "Chọn hồ sơ đối đầu" })).toBeVisible();
  await expectNoOverflow(page);
  await page.goto("/vi/play/late-night-ping?from=lobby");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/play\/late-night-ping\?from=lobby$/);
  await expect(page.getByRole("heading", { name: "The 10:30 PM Slack ping", level: 1 })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("link", { name: "Tiếng Việt" }).click();
  await expect(page).toHaveURL(/\/vi\/play\/late-night-ping\?from=lobby$/);
});

test("both palettes and all three audio modes persist", async ({ page }) => {
  await page.goto("/en");
  const html = page.locator("html");
  await expect(html).toHaveClass("light");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(251, 247, 238)");
  await page.getByRole("button", { name: "Switch theme" }).click();
  await expect(html).toHaveClass("dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(14, 15, 20)");
  await expectNoOverflow(page);

  const settings = page.getByRole("button", { name: "Audio settings" });
  await settings.click();
  const sheet = page.getByRole("dialog");
  const modes = ["Office mode · Muted", "Full · Voice and SFX", "Sound effects only"];
  for (const name of modes) {
    const mode = sheet.getByRole("button", { name });
    await mode.click();
    await expect(mode).toHaveAttribute("aria-pressed", "true");
  }
  await sheet.getByRole("button", { name: "Close", exact: true }).click();
  await expect(settings).toBeFocused();
  await page.reload();
  await expect(html).toHaveClass("dark");
  await settings.click();
  await expect(sheet.getByRole("button", { name: "Sound effects only" })).toHaveAttribute("aria-pressed", "true");
  await sheet.getByRole("button", { name: "Office mode · Muted" }).click();
  await sheet.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Switch theme" }).click();
  await expect(html).toHaveClass("light");
});

test("dynamic Open Graph PNG renders for the same case in both locales", async ({ request }) => {
  for (const locale of ["vi", "en"]) {
    const png = await request.get(`/${locale}/arena/late-night-ping/opengraph-image`);
    expect(png.status()).toBe(200);
    expect(png.headers()["content-type"]).toContain("image/png");
    const bytes = await png.body();
    expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
    const sharePath = `/${locale}/arena/late-night-ping/share-image?stamp=MASTER_NEGOTIATOR`;
    const card = await request.get(sharePath);
    expect(card.status()).toBe(200);
    expect((await card.body()).subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    const challenge = await request.get(`/${locale}/arena/late-night-ping?stamp=MASTER_NEGOTIATOR`);
    expect(await challenge.text()).toContain(sharePath);
  }
});
