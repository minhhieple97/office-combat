import { expect, test, type Locator, type Page } from "@playwright/test";

function press(control: Locator, touch: boolean) {
  return touch ? control.tap() : control.click();
}

async function play(page: Page, style: "hard" | "soft" | "tactical", name: string, touch: boolean) {
  await press(page.locator(`button[data-style="${style}"]`), touch);
  await press(page.getByRole("button", { name, exact: true }), touch);
}

async function checkLayout(page: Page) {
  const width = page.viewportSize()?.width ?? 375;
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await expect(page.locator("input, textarea")).toHaveCount(0);
  const columns = await page.locator(".arena-layout").evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(" ").length);
  expect(columns).toBe(width >= 1000 ? 3 : 1);
}

test("pressure forecasts match the committed score across reload, locale and replay", async ({ page, isMobile }, info) => {
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await page.goto("/vi/play/late-night-ping?rules=pressure-v1");
  const html = page.locator("html");
  await expect(html).toHaveClass("light");
  await press(page.getByRole("button", { name: "Đổi giao diện", exact: true }), isMobile);
  await expect(html).toHaveClass("dark");
  await expect(page.getByRole("heading", { name: "Bắt bài", exact: true })).toBeVisible();
  await press(page.getByRole("button", { name: "Bắt đầu", exact: true }), isMobile);
  await play(page, "tactical", "Tung chiêu", isMobile);
  const notice = page.getByRole("region", { name: "Đối thủ đã bắt bài" });
  await expect(notice.getByText(/kéo giám đốc vào nhóm/)).toBeVisible();
  const tactical = page.locator('button[data-style="tactical"]');
  await expect(tactical).toContainText("Lộ bài");
  await press(tactical, isMobile);
  await expect(page.getByLabel("Điểm dự kiến").locator("dd")).toHaveText(["-8", "-13", "-10"]);
  await checkLayout(page);
  await page.screenshot({ path: info.outputPath("pressure-vi-dark.png"), fullPage: true });

  const matchId = new URL(page.url()).searchParams.get("match");
  expect(matchId).toBeTruthy();
  await page.reload();
  await expect(notice).toBeVisible();
  await press(page.getByRole("link", { name: "English", exact: true }), isMobile);
  await expect(page.getByRole("region", { name: "They read your last move" })).toContainText("Tactical");
  await expect(html).toHaveClass("dark");
  expect(new URL(page.url()).searchParams.get("match")).toBe(matchId);
  await press(page.locator('button[data-style="soft"]'), isMobile);
  await expect(page.getByLabel("Projected change").locator("dd")).toHaveText(["+21", "+12", "+9"]);
  await press(page.getByRole("button", { name: "Play card", exact: true }), isMobile);
  await expect(page.getByRole("region", { name: "They read your last move" })).toContainText("Accommodating");
  await play(page, "tactical", "Play card", isMobile);
  const score = page.getByRole("region", { name: "Nerve score" });
  await expect(score).toContainText("81/100");
  await page.reload();
  await expect(score).toContainText("81/100");
  await checkLayout(page);
  await press(page.getByRole("link", { name: "Replay this case" }), isMobile);
  await expect(page.getByRole("button", { name: "Start match" })).toBeVisible();
  await expect(page).toHaveURL(/\/en\/play\/late-night-ping\?rules=pressure-v1$/);
  expect(errors).toEqual([]);
});

test("a shared target opens a new match and compares the recipient's play", async ({ page, browser, baseURL, isMobile }, info) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "share", { configurable: true, value: undefined });
    Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, get: () => ({
      writeText: async (text: string) => { document.documentElement.dataset.copiedLink = text; },
    }) });
  });
  await page.goto("/en/play/late-night-ping?rules=pressure-v1");
  await press(page.getByRole("button", { name: "Start match" }), isMobile);
  for (const style of ["tactical", "soft", "tactical"] as const) await play(page, style, "Play card", isMobile);
  await press(page.getByRole("button", { name: "Challenge a coworker" }), isMobile);
  const expected = new URL("/en/arena/late-night-ping?challenge=pressure-v1.81", baseURL).href;
  await expect(page.locator("html")).toHaveAttribute("data-copied-link", expected);
  await expect(page.getByText("Link copied", { exact: true })).toBeVisible();

  const recipient = await browser.newPage({ baseURL, viewport: page.viewportSize() ?? undefined, isMobile, hasTouch: isMobile });
  try {
    await recipient.goto(expected);
    const image = recipient.locator('meta[property="og:image"]').first();
    await expect(image).toHaveAttribute("content", /share-image\?challenge=pressure-v1\.81$/);
    const imageURL = await image.getAttribute("content");
    if (!imageURL) throw new Error("Challenge is missing its preview.");
    const png = await recipient.request.get(imageURL);
    expect(png.status()).toBe(200);
    const bytes = await png.body();
    expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
    await expect(recipient.getByRole("heading", { name: "Target to beat: 81/100" })).toBeVisible();
    await press(recipient.getByRole("link", { name: "Tiếng Việt", exact: true }), isMobile);
    await press(recipient.getByRole("link", { name: "Nhận lời thách" }), isMobile);
    await expect(recipient).toHaveURL(/\/vi\/play\/late-night-ping\?challenge=pressure-v1\.81$/);
    await press(recipient.getByRole("button", { name: "Bắt đầu", exact: true }), isMobile);
    await play(recipient, "tactical", "Tung chiêu", isMobile);
    await expect(recipient.getByText("Hiệp 2/3", { exact: true }).first()).toBeVisible();
    await recipient.reload();
    await expect(recipient.locator("html")).toHaveClass("light");
    await checkLayout(recipient);
    await recipient.screenshot({ path: info.outputPath("pressure-vi-light.png"), fullPage: true });
    await play(recipient, "soft", "Tung chiêu", isMobile);
    await play(recipient, "tactical", "Tung chiêu", isMobile);
    const score = recipient.getByRole("region", { name: "Điểm giữ thế" });
    await expect(score).toContainText("Bạn đã chạm đúng mốc.");
    await checkLayout(recipient);
    await recipient.screenshot({ path: info.outputPath("challenge-result.png"), fullPage: true });
    await press(recipient.getByRole("link", { name: "Đấu lại hồ sơ này" }), isMobile);
    await expect(recipient.getByRole("heading", { name: "Mốc cần vượt: 81/100" })).toBeVisible();
    await expect(recipient).toHaveURL(/\?challenge=pressure-v1\.81$/);
    expect(new URL(recipient.url()).searchParams.has("match")).toBe(false);
  } finally {
    await recipient.close();
  }
});
