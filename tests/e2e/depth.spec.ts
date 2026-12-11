import { expect, test, type Page } from "@playwright/test";

const ghostQuery = "?challenge=ghost-v1.tst";
const landing = `/en/arena/late-night-ping${ghostQuery}`;

test.use({ reducedMotion: "reduce" });

async function cast(page: Page, style: string, label = "Play card") {
  await page.locator(`button[data-style="${style}"]`).click();
  await page.getByRole("button", { name: label, exact: true }).click();
}

async function expectZeroTyping(page: Page) {
  const width = page.viewportSize()?.width ?? 375;
  await expect.poll(() => page.evaluate((limit) => ({
    fits: document.documentElement.scrollWidth <= limit,
    typingFields: document.querySelectorAll("textarea, input[type=text]").length,
  }), width)).toEqual({ fits: true, typingFields: 0 });
}

test("a finished pressure match shares a Ghost Duel and compares a different reply", async ({ page, baseURL }, info) => {
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    localStorage.setItem("arena-audio-mode", "muted");
    Object.defineProperty(Navigator.prototype, "share", { configurable: true, value: undefined });
    Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, get: () => ({
      writeText: async (text: string) => { document.documentElement.dataset.copiedLink = text; },
    }) });
  });
  await page.goto("/en/play/late-night-ping?rules=pressure-v1");
  await page.getByRole("button", { name: "Start match", exact: true }).click();
  for (const style of ["tactical", "soft", "tactical"]) await cast(page, style);
  await page.getByRole("button", { name: "Challenge a coworker" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-copied-link", new URL(landing, baseURL).href);
  await expect(page.getByRole("region", { name: "Nerve score" })).toContainText("81/100");

  await page.getByText("What if I played a different card?", { exact: true }).click();
  const option = page.getByRole("button", { name: "Split the request", exact: true });
  await option.click();
  await expect(option).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("details").getByRole("status").locator("dd")).toHaveText(["-51", "-47", "-41"]);
  await expect(page.locator(".arena-layout")).toHaveAttribute("data-arena-motion", "reduced");
  await expect(page.locator("html")).toHaveClass("dark");
  await expectZeroTyping(page);
  await page.screenshot({ path: info.outputPath("what-if-dark.png"), fullPage: true, animations: "disabled" });
});

test("a Ghost Duel reveals only settled moves and survives reload and locale", async ({ page }, info) => {
  await page.goto(landing);
  await expect(page.getByRole("heading", { name: "Target to beat: 81/100" })).toBeVisible();
  await page.getByRole("link", { name: "Take the challenge" }).click();
  await page.getByRole("button", { name: "Start match", exact: true }).click();
  const ghost = page.getByRole("status", { name: "Ghost Duel" });
  await expect(ghost).toBeEmpty();
  await page.locator('button[data-style="hard"]').click();
  await expect(ghost).toBeEmpty();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(ghost).toContainText("Ghost round 1 · Find the deadline");
  await expect(ghost).toContainText("-36");
  await expect(page.getByText("Take the appendix too", { exact: true })).toHaveCount(1);

  const matchId = new URL(page.url()).searchParams.get("match");
  await page.reload();
  await expect(ghost).toContainText("Ghost round 1");
  await page.getByRole("link", { name: "Tiếng Việt" }).click();
  await expect(page.getByRole("status", { name: "Đấu Bóng" })).toContainText("Bóng hiệp 1 · Hỏi hạn thật");
  expect(new URL(page.url()).searchParams.get("match")).toBe(matchId);
  expect(new URL(page.url()).searchParams.get("challenge")).toBe("ghost-v1.tst");
  await cast(page, "tactical", "Tung chiêu");
  await expect(page.getByRole("status", { name: "Đấu Bóng" })).toContainText("Bóng hiệp 2 · Nhận cả phụ lục");
  await expectZeroTyping(page);
  await page.screenshot({ path: info.outputPath("ghost-light.png"), fullPage: true, animations: "disabled" });
  await cast(page, "soft", "Tung chiêu");
  const trace = page.getByRole("region", { name: "Đấu Bóng" });
  await expect(trace.getByRole("listitem")).toHaveCount(3);
  await expect(trace).toContainText("Bóng hiệp 3 · Nhắn lại cam kết");
  await expect(page.getByRole("link", { name: "Đấu lại hồ sơ này" }))
    .toHaveAttribute("href", `/vi/play/late-night-ping${ghostQuery}`);
});

test("the Ghost Duel link keeps its versioned path in metadata and a renderable QR preview", async ({ request }) => {
  const imageURL = `/en/arena/late-night-ping/share-image${ghostQuery}`;
  const page = await request.get(landing);
  expect(page.ok()).toBe(true);
  expect(await page.text()).toContain(imageURL);
  const image = await request.get(imageURL);
  expect(image.ok()).toBe(true);
  expect((await image.body()).subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect((await request.get(imageURL.replace("tst", "t"))).status()).toBe(404);
  if (process.env.E2E_SEPAY_CONFIGURED === "1") {
    const pro = await request.get("/en/play/salary-freeze?challenge=ghost-v1.tht");
    expect(pro.ok()).toBe(true);
    expect(await pro.text()).not.toContain("Clarify the freeze");
    expect((await request.get("/en/arena/salary-freeze/share-image?challenge=ghost-v1.tht")).status()).toBe(404);
  }
});

test("the result records when the ghost ran out of moves", async ({ page }) => {
  await page.goto("/en/play/late-night-ping?challenge=ghost-v1.hh");
  await page.getByRole("button", { name: "Start match", exact: true }).click();
  for (const style of ["tactical", "soft", "tactical"]) await cast(page, style);
  const trace = page.getByRole("region", { name: "Ghost Duel" });
  await expect(trace).toContainText("The ghost dropped out in round 2.");
  await expect(trace).not.toContainText("Ghost round 3");
});
