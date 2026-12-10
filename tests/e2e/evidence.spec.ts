import { expect, test, type Locator, type Page } from "@playwright/test";
import { flick } from "./flick";

function press(control: Locator, mobile: boolean) {
  return mobile ? control.tap() : control.click();
}

function card(page: Page, style: "hard" | "soft" | "tactical") {
  return page.locator(`button[data-style="${style}"]`);
}

async function checkLayout(page: Page) {
  const width = page.viewportSize()?.width ?? 375;
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await expect(page.locator("input, textarea")).toHaveCount(0);
  const columns = await page.locator(".arena-layout").evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(" ").length);
  expect(columns).toBe(width >= 1000 ? 3 : 1);
  await expect(page.locator("canvas")).toHaveCSS("pointer-events", "none");
}

test("files one exhibit with a reply and keeps its exact forecast across reload and VI/EN", async ({ page, isMobile }, info) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  const media: string[] = [];
  const moves: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname === "/media/voice") media.push(pathname);
    if (pathname.endsWith("/turn") && request.method() === "POST") moves.push(request.postData() ?? "");
  });
  await page.addInitScript(() => {
    localStorage.setItem("arena-audio-mode", "full");
    const strokeRect = CanvasRenderingContext2D.prototype.strokeRect;
    CanvasRenderingContext2D.prototype.strokeRect = function (...bounds) {
      if (bounds[2] > 56 && bounds[3] > 36) document.documentElement.dataset.fileFx = "true";
      return strokeRect.apply(this, bounds);
    };
  });
  await page.goto("/vi");
  await expect(page.getByText("Vào biên bản", { exact: true })).toBeVisible();
  await press(page.getByRole("link", { name: "Vào trận ngay" }), isMobile);
  await expect(page.getByRole("heading", { name: "Vào biên bản" })).toBeInViewport();
  await checkLayout(page);
  await page.screenshot({ path: info.outputPath("evidence-opening-vi-light.png"), fullPage: true });
  await press(page.getByRole("button", { name: "Đổi giao diện" }), isMobile);
  await expect(page.locator("html")).toHaveClass("dark");
  await press(page.getByRole("button", { name: "Bắt đầu", exact: true }), isMobile);
  await press(card(page, "tactical"), isMobile);
  await press(page.getByRole("button", { name: "Tung chiêu", exact: true }), isMobile);

  const hearing = page.getByRole("region", { name: "Vào biên bản" });
  await expect(hearing.getByText("Vị thế −13", { exact: true })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-file-fx", "true");
  const notes = hearing.getByRole("button", { name: /Ghi chú đối chiếu/ });
  await press(card(page, "soft"), isMobile);
  const forecast = page.getByLabel("Điểm dự kiến").locator("dd");
  await expect(forecast).toHaveText(["+21", "+12", "-4"]);
  await press(notes, isMobile);
  await expect(notes).toHaveAttribute("aria-pressed", "true");
  await expect(forecast).toHaveText(["+18", "+12", "+5"]);
  await checkLayout(page);
  await page.screenshot({ path: info.outputPath("evidence-armed-vi-dark.png"), fullPage: true });

  const matchId = new URL(page.url()).searchParams.get("match");
  await page.reload();
  await expect(notes).toHaveAttribute("aria-pressed", "false");
  await press(notes, isMobile);
  await press(page.getByRole("link", { name: "English", exact: true }), isMobile);
  const enNotes = page.getByRole("button", { name: /Meeting notes/ });
  await expect(enNotes).toHaveAttribute("aria-pressed", "false");
  expect(new URL(page.url()).searchParams.get("match")).toBe(matchId);
  await press(enNotes, isMobile);
  await press(card(page, "soft"), isMobile);
  const file = page.getByRole("button", { name: "Play with exhibit" });
  await file.evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  await expect(page.getByText("Filed Meeting notes · Round 2", { exact: true })).toBeVisible();
  expect(moves.map((body) => JSON.parse(body))).toMatchObject([{ turnIndex: 0 }, { turnIndex: 1, evidenceId: "notes" }]);

  await page.reload();
  await expect(page.getByText("Filed Meeting notes · Round 2", { exact: true })).toBeVisible();
  await expect(enNotes).toHaveCount(0);
  const guest = await page.context().browser()?.newPage();
  try {
    if (!guest) throw new Error("Could not open an independent guest.");
    await guest.goto(page.url());
    await expect(guest.getByText("This match is unavailable on this device.")).toBeVisible();
    await expect(guest.getByText("Filed Meeting notes · Round 2")).toHaveCount(0);
  } finally {
    await guest?.close();
  }
  await press(card(page, "tactical"), isMobile);
  await press(page.getByRole("button", { name: "Play card", exact: true }), isMobile);
  const result = page.getByRole("region", { name: "On the Record result" });
  await expect(result).toContainText("65/100");
  await expect(moves).toHaveLength(3);
  await checkLayout(page);
  expect(media).toEqual([]);
  expect(errors).toEqual([]);
});

test("the playbook unlocks a new exhibit and the final-round flick files it", async ({ page, isMobile, browserName }) => {
  test.setTimeout(60_000);
  await page.goto("/en/play/late-night-ping");
  const start = page.getByRole("button", { name: "Start match", exact: true });
  const cast = page.getByRole("button", { name: "Play card", exact: true });
  await press(start, isMobile);
  for (const style of ["hard", "hard"] as const) {
    await press(card(page, style), isMobile);
    await press(cast, isMobile);
  }
  const result = page.getByRole("region", { name: "On the Record result" });
  await expect(result).toContainText("0/100");
  await press(page.getByRole("link", { name: "Replay this case" }), isMobile);
  await press(start, isMobile);
  await press(card(page, "tactical"), isMobile);
  await press(cast, isMobile);
  const timestamp = page.getByRole("button", { name: /Send timestamp/ });
  await expect(timestamp).toBeVisible();
  await press(card(page, "soft"), isMobile);
  await press(cast, isMobile);
  await expect(page.getByText("Round 3/3", { exact: true }).first()).toBeVisible();
  await press(timestamp, isMobile);
  const accepted = page.waitForResponse((response) => response.url().endsWith("/turn") && response.ok());
  await flick(page, card(page, "tactical"), isMobile && browserName === "chromium");
  expect((await accepted).request().postDataJSON()).toMatchObject({ turnIndex: 2, evidenceId: "timestamp" });
  await expect(result).toContainText("Filed Send timestamp · Round 3");
  await expect(result).toContainText("77/100");
  await page.reload();
  await expect(result).toContainText("77/100");
  await checkLayout(page);
  await press(page.getByRole("link", { name: "Back to lobby", exact: true }).filter({ visible: true }).first(), isMobile);
  await press(page.getByRole("link", { name: "Collection", exact: true }), isMobile);
  await expect(page.getByText("Available in On the Record · Send timestamp")).toBeVisible();
});
