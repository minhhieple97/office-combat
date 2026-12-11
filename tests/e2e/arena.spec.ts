import { createHmac } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { flick } from "./flick";

async function noOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 375);
}

test("play three turns, reveal a thought, copy a reply and reopen durable loot", async ({ page, context, browserName }, info) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const errors: string[] = [];
  const turns: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (/hydrat(ion|ed)|server rendered html/i.test(message.text())) errors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.url().endsWith("/turn")) turns.push(`${response.status()}`);
  });
  await page.goto("/vi");
  await expect(page.getByRole("navigation", { name: "Hồ sơ đấu thủ" }).getByRole("link")).toHaveCount(2);
  await noOverflow(page);
  await page.getByRole("link", { name: "Vào trận ngay" }).click();
  await expect(page).toHaveURL(/\/vi\/play\/late-night-ping$/);
  await page.getByRole("link", { name: "Chơi theo luật gốc" }).click();
  await expect(page).toHaveURL(/rules=classic$/);
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await expect(page.getByText("Hiệp 1/3", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "X-Quang", exact: true }).click();
  await expect(page.getByText("Suy nghĩ thật", { exact: true })).toBeVisible();
  await expect(page.getByText(/khỏi phải hỏi khách/)).toBeVisible();
  await noOverflow(page);

  let card = page.locator('button[data-style="tactical"]');
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("img", { name: /Biến động/ }).first()).toBeAttached();
  const selectedBox = await card.boundingBox();
  if (!selectedBox) throw new Error("Selected card is missing");
  await page.mouse.move(selectedBox.x + selectedBox.width / 2, selectedBox.y + selectedBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(420);
  await page.mouse.up();
  await expect(page.getByText("Hiệp 1/3", { exact: true }).first()).toBeVisible();
  expect(turns).toEqual([]);
  await flick(page, card, info.project.name === "mobile");
  await expect(page.getByText("Hiệp 2/3", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Suy nghĩ thật", { exact: true })).toHaveCount(0);

  for (const round of [2, 3]) {
    card = page.locator('button[data-style="tactical"]');
    await card.click();
    const cast = page.getByRole("button", { name: "Tung chiêu", exact: true });
    await expect(cast).toBeEnabled();
    await cast.evaluate((button) => { if (button instanceof HTMLButtonElement) { button.click(); button.click(); } });
    if (round === 2) await expect(page.getByText("Hiệp 3/3", { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByText(/Cao thủ đàm phán · CỘP!/i)).toBeVisible();
  await expect(page.getByText("Đã mở khóa bí kíp")).toBeVisible();
  await expect.poll(() => turns).toEqual(["200", "200", "200"]);
  await page.getByRole("tab", { name: "Email" }).click();
  const reply = await page.locator("blockquote").innerText();
  await page.getByRole("button", { name: "Sao chép", exact: true }).click();
  await expect(page.getByText("Đã sao chép", { exact: true })).toBeVisible();
  if (browserName === "chromium") expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(reply);
  await noOverflow(page);

  await expect(page.getByRole("link", { name: "Chơi tiếp" })).toHaveAttribute("href", "/vi/play/credit-stealer?rules=classic");
  await page.getByRole("link", { name: "Về sảnh" }).filter({ visible: true }).first().click();
  await page.getByRole("link", { name: "Tủ bí kíp" }).click();
  await expect(page.getByText("Đã sưu tầm 1/8 bí kíp · 1/5 dấu mộc")).toBeVisible();
  await page.reload();
  await page.getByRole("tab", { name: "Dấu mộc" }).click();
  const stamp = page.getByRole("listitem").filter({ hasText: "Cao thủ đàm phán" });
  await expect(stamp).toBeVisible();
  await expect(stamp.getByText("Chưa mở khóa")).toHaveCount(0);
  await noOverflow(page);
  expect(errors).toEqual([]);
});

test("boss rage reacts in round two and a knockout ends the match early", async ({ page }) => {
  await page.goto("/en/play/late-night-ping?rules=classic");
  await page.getByRole("button", { name: "Start match" }).click();
  for (const round of [1, 2]) {
    await page.locator('button[data-style="hard"]').click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    if (round === 1) {
      const stage = page.getByRole("region", { name: "Opponent stage" });
      await expect(stage).toHaveClass(/arena-shake/);
      await page.getByRole("button", { name: "X-Ray", exact: true }).click();
      await expect(page.getByText("Inner thoughts")).toBeVisible();
    }
  }
  await expect(page.getByText(/Bridge burner · THUMP!/i)).toBeVisible();
  await noOverflow(page);
});

test("VietQR dialog uses the server order and the audio sheet is reachable afterwards", async ({ page, context }) => {
  await page.route("https://vietqr.app/**", (route) => route.abort());
  const navigation = await page.goto("/vi");
  const cookies = await navigation?.headerValues("set-cookie");
  expect(cookies?.some((header) => header.includes("arena_guest=") && /; SameSite=Lax/i.test(header))).toBe(true);
  const guest = (await context.cookies()).find(({ name }) => name === "arena_guest");
  expect(guest).toMatchObject({ httpOnly: true, path: "/" });
  const checkout = page.getByRole("article").getByRole("button", { name: "Mở khóa Pro" });
  if (await checkout.count() === 0) {
    expect(process.env.E2E_SEPAY_CONFIGURED).not.toBe("1");
    expect((await page.request.post("/api/v1/payment")).status()).toBe(503);
    await openAudioSettings(page);
    return;
  }
  const result = page.waitForResponse((res) => res.url().endsWith("/api/v1/payment") && res.request().method() === "POST");
  await checkout.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("49.000 ₫")).toBeVisible();
  const response = await result;
  expect((await context.cookies()).find(({ name }) => name === "arena_guest")).toEqual(guest);
  if (process.env.E2E_SEPAY_CONFIGURED === "1" || response.ok()) {
    expect(response.status()).toBe(200);
    await expect(dialog.getByText(/^CSTC[A-F0-9]{20}$/)).toBeVisible();
    await expect(dialog.getByText("Đang chờ thanh toán…")).toBeVisible();
    const secret = process.env.E2E_SEPAY_WEBHOOK_SECRET;
    if (secret) {
      const code = await dialog.getByText(/^CSTC[A-F0-9]{20}$/).innerText();
      const data = JSON.stringify({ id: Date.now(), accountNumber: "0000000000", code, transferType: "in", transferAmount: 49000 });
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = createHmac("sha256", secret).update(`${timestamp}.${data}`).digest("hex");
      const webhook = await page.request.post("/api/v1/webhooks/payment", {
        data, headers: { "Content-Type": "application/json", "X-SePay-Timestamp": timestamp, "X-SePay-Signature": `sha256=${signature}` },
      });
      expect(await webhook.json()).toEqual({ success: true });
      await expect(dialog.getByText("Đã kích hoạt Pro")).toBeVisible();
    }
  } else {
    expect(response.status()).toBe(503);
    await expect(dialog.getByText("Thanh toán chưa được cấu hình.")).toBeVisible();
  }
  await noOverflow(page);
  await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
  if (process.env.E2E_SEPAY_WEBHOOK_SECRET) {
    await expect(page.getByRole("link", { name: "Lương đóng băng, KPI vẫn chạy", exact: true })).toBeVisible();
  }
  await openAudioSettings(page);
});

async function openAudioSettings(page: Page) {
  await page.getByRole("button", { name: "Cài đặt âm thanh" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Chỉ hiệu ứng · SFX" })).toBeVisible();
}

test("reload and both locale switches retain the same match and round", async ({ page, browser, isMobile }) => {
  const starts: string[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith("/api/v1/matches") && response.request().method() === "POST") {
      starts.push(response.url());
    }
  });
  await page.goto("/vi/play/late-night-ping");
  const started = page.waitForResponse((response) => response.url().endsWith("/api/v1/matches") && response.request().method() === "POST");
  const start = page.getByRole("button", { name: "Bắt đầu", exact: true });
  if (isMobile) await start.tap();
  else await start.click();
  const response = await started;
  expect(response.status()).toBe(201);
  const { data: { matchId } } = await response.json();
  await page.getByRole("button", { name: "X-Quang", exact: true }).click();
  await expect(page.getByText("Suy nghĩ thật", { exact: true })).toBeVisible();
  await page.locator('button[data-style="tactical"]').click();
  await page.getByRole("button", { name: "Tung chiêu", exact: true }).click();
  await expect(page.getByText("Hiệp 2/3", { exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("Hiệp 2/3", { exact: true }).first()).toBeVisible();
  expect(new URL(page.url()).searchParams.get("match")).toBe(matchId);
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page.getByText("Round 2/3", { exact: true }).first()).toBeVisible();
  expect(new URL(page.url()).searchParams.get("match")).toBe(matchId);
  await page.getByRole("button", { name: "X-Ray", exact: true }).click();
  await expect(page.getByText("Inner thoughts")).toBeVisible();
  await page.getByRole("link", { name: "Tiếng Việt", exact: true }).click();
  await expect(page.getByText("Hiệp 2/3", { exact: true }).first()).toBeVisible();
  expect(new URL(page.url()).searchParams.get("match")).toBe(matchId);
  expect(starts).toHaveLength(1);
  await noOverflow(page);
  const secondGuest = await browser.newPage();
  try {
    await secondGuest.goto(page.url());
    await expect(secondGuest.getByText("Phiên chơi này không khả dụng trên thiết bị hiện tại.")).toBeVisible();
    await expect(secondGuest.getByText("Hiệp 2/3", { exact: true })).toHaveCount(0);
  } finally {
    await secondGuest.close();
  }
});

test("voice-free EN and an unavailable Opus codec leave combat usable at short viewport height", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 420 });
  await page.addInitScript(() => {
    const canPlayType = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function (type) {
      if (!type.includes("opus")) return canPlayType.call(this, type);
      document.documentElement.dataset.opusChecked = "true";
      return "";
    };
  });
  const media: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/media/voice") media.push(request.url());
  });
  await page.goto("/en/play/late-night-ping");
  await page.getByRole("button", { name: "Audio settings" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Full · Voice and SFX" }).click();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Start match" }).press("Enter");
  await page.locator('button[data-style="tactical"]').press("Enter");
  await page.getByRole("button", { name: "Play card", exact: true }).press("Enter");
  await expect(page.getByText("Round 2/3", { exact: true }).first()).toBeVisible();
  expect(media).toEqual([]);
  await page.getByRole("link", { name: "Tiếng Việt" }).click();
  await expect(page.getByText("Hiệp 2/3", { exact: true }).first()).toBeVisible();
  // Supply an Opus URL at the API boundary. The unsupported browser should never fetch it.
  await page.route("**/api/v1/matches/*/turn", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    body.data.turn.npc.audioUrl = "/media/voice?key=voices/vi/late-night-ping/t3-npc-tactical.opus";
    await route.fulfill({ response, json: body });
  }, { times: 1 });
  await page.locator('button[data-style="soft"]').press("Enter");
  await page.getByRole("button", { name: "Tung chiêu", exact: true }).press("Enter");
  await expect(page.getByText("Hiệp 3/3", { exact: true }).first()).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-opus-checked", "true");
  expect(media).toEqual([]);
  await expect(page.locator("input, textarea")).toHaveCount(0);
  await noOverflow(page);
});
