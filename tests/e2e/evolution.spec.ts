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

test("the legacy 81-point share keeps its landing target and PNG", async ({ request }) => {
  const path = "/en/arena/late-night-ping";
  const query = "?challenge=pressure-v1.81";
  const shared = await request.get(`${path}${query}`);
  expect(shared.ok()).toBe(true);
  expect(await shared.text()).toContain(`${path}/share-image${query}`);
  const png = await request.get(`${path}/share-image${query}`);
  expect(png.ok()).toBe(true);
  const bytes = await png.body();
  expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
});

test("a legacy target compares the recipient's play across locale, reload and retry", async ({ page, isMobile }) => {
  await page.goto("/en/arena/late-night-ping?challenge=pressure-v1.81");
  await expect(page.getByRole("heading", { name: "Target to beat: 81/100" })).toBeVisible();
  await press(page.getByRole("link", { name: "Tiếng Việt", exact: true }), isMobile);
  await press(page.getByRole("link", { name: "Nhận lời thách" }), isMobile);
  await expect(page).toHaveURL(/\/vi\/play\/late-night-ping\?challenge=pressure-v1\.81$/);
  await press(page.getByRole("button", { name: "Bắt đầu", exact: true }), isMobile);
  await play(page, "tactical", "Tung chiêu", isMobile);
  await expect(page.getByText("Hiệp 2/3", { exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveClass("light");
  await checkLayout(page);
  await play(page, "soft", "Tung chiêu", isMobile);
  await play(page, "tactical", "Tung chiêu", isMobile);
  const score = page.getByRole("region", { name: "Điểm giữ thế" });
  await expect(score).toContainText("Bạn đã chạm đúng mốc.");
  await checkLayout(page);
  await press(page.getByRole("link", { name: "Đấu lại hồ sơ này" }), isMobile);
  await expect(page.getByRole("heading", { name: "Mốc cần vượt: 81/100" })).toBeVisible();
  await expect(page).toHaveURL(/\?challenge=pressure-v1\.81$/);
});
