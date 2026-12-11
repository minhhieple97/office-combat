import { expect, test, type Page } from "@playwright/test";

const storageKey = "arena-support-tip";
const teaTitle = "Phiếu Mời Trà Đá";
const teaButton = "Mời trà đá";
const routes = {
  vi: { start: "Bắt đầu", cast: "Tung chiêu", result: "Biên bản đánh giá" },
  en: { start: "Start match", cast: "Play card", result: "Match report" },
} as const;

type SavedProgress = { completedMatchIds: string[]; nextPromptAt: number | null };

function readProgress(page: Page): Promise<SavedProgress | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), storageKey);
}

async function finishMatch(page: Page, locale: keyof typeof routes) {
  const labels = routes[locale];
  const dialog = page.getByRole("dialog", { name: teaTitle });
  await page.goto(`/${locale}/play/late-night-ping?rules=classic`);
  await page.getByRole("button", { name: labels.start, exact: true }).click();
  for (const style of ["tactical", "soft", "tactical"]) {
    await expect(dialog).toHaveCount(0);
    await page.locator(`button[data-style="${style}"]`).click();
    await page.getByRole("button", { name: labels.cast, exact: true }).click();
  }
  await expect(page.getByText(labels.result, { exact: true })).toBeVisible();
}

test("Vietnamese results show the invitation at 4–6 completions, snooze it, then honor opt-out", async ({ page, isMobile }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, value: {
      writeText: async (text: string) => {
        if (text !== "0000000000") throw new DOMException("Clipboard denied", "NotAllowedError");
        document.documentElement.dataset.clipboard = text;
      },
    } });
    document.execCommand = (command) => {
      if (command !== "copy") return false;
      document.documentElement.dataset.clipboardFallback = window.getSelection()?.toString();
      return true;
    };
  });

  const paymentRequests: string[] = [];
  const dialogRequests: string[] = [];
  let observingDialog = false;
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.includes("/payment") || /vietqr|sepay/i.test(url.hostname)) paymentRequests.push(url.pathname);
    if (observingDialog && url.pathname.startsWith("/api/")) dialogRequests.push(url.pathname);
  });

  const dialog = page.getByRole("dialog", { name: teaTitle });
  const close = dialog.getByRole("button", { name: "Đóng", exact: true });
  await finishMatch(page, "vi");
  await expect.poll(async () => (await readProgress(page))?.completedMatchIds.length).toBe(1);
  const threshold = (await readProgress(page))?.nextPromptAt ?? 0;
  expect([4, 5, 6]).toContain(threshold);
  await page.reload();
  await expect(page.getByText(routes.vi.result, { exact: true })).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await readProgress(page))?.completedMatchIds.length).toBe(1);

  for (let completed = 2; completed <= threshold; completed++) {
    await finishMatch(page, "vi");
    await expect.poll(async () => (await readProgress(page))?.completedMatchIds.length).toBe(completed);
    if (completed < threshold) await expect(dialog).toHaveCount(0);
  }

  await expect(dialog).toBeVisible();
  observingDialog = true;
  const image = dialog.locator("img");
  await expect(dialog.getByText("Nhấn giữ ảnh QR để lưu về máy")).toBeVisible();
  await expect(dialog.getByText("MB Bank", { exact: true })).toBeVisible();
  await expect(dialog.getByText("TAI KHOAN MAU", { exact: true })).toBeVisible();
  await expect(dialog.locator("canvas, input, textarea")).toHaveCount(0);
  for (const [label, file, note] of [
    [/5\.000đ\s*Trà đá/, "qr-5k.png", "MOI TRA DA"],
    [/10\.000đ\s*Nước mía/, "qr-10k.png", "MOI NUOC MIA"],
    [/^Tùy tâm$/, "qr-custom.png", "MOI NUOC"],
  ] as const) {
    const tab = dialog.getByRole("tab", { name: label });
    if (isMobile) await tab.tap();
    else await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect(image).toHaveAttribute("src", `/images/support/${file}`);
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await dialog.getByRole("button", { name: "Sao chép nội dung chuyển khoản" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-clipboard-fallback", note);
    await expect(dialog.getByRole("status").filter({ hasText: "Đã sao chép" })).toBeVisible();
  }
  await dialog.getByRole("button", { name: "Sao chép số tài khoản" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-clipboard", "0000000000");
  await expect(dialog.getByRole("status").filter({ hasText: "Đã sao chép" })).toHaveCount(2);
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("support-tip-light.png") });
  await close.click();
  expect(dialogRequests).toEqual([]);
  observingDialog = false;
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await readProgress(page))?.nextPromptAt).toBe(threshold + 10);
  await page.reload();
  await expect(dialog).toHaveCount(0);
  await finishMatch(page, "vi");
  await expect.poll(async () => (await readProgress(page))?.completedMatchIds.length).toBe(threshold + 1);
  await expect(dialog).toHaveCount(0);

  await page.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key) ?? "null");
    state.completedMatchIds.push(...Array.from({ length: 8 }, (_, index) => `intervening-match-${index}`));
    localStorage.setItem(key, JSON.stringify(state));
  }, storageKey);
  await finishMatch(page, "vi");
  await expect(dialog).toBeVisible();
  observingDialog = true;
  await dialog.getByRole("button", { name: "Tôi đã mời rồi 🧊" }).click();
  const thanks = dialog.getByText("Cảm ơn bạn đã mời trà đá!");
  await expect(thanks).toBeVisible();
  await expect(thanks).toHaveCSS("animation-name", "none");
  await expect.poll(async () => (await readProgress(page))?.nextPromptAt).toBeNull();
  await close.click();
  expect(dialogRequests).toEqual([]);
  observingDialog = false;

  await page.reload();
  await expect(dialog).toHaveCount(0);
  await finishMatch(page, "vi");
  await expect(dialog).toHaveCount(0);
  await page.goto("/vi");
  await page.getByRole("button", { name: teaButton }).click();
  await expect(dialog).toBeVisible();
  expect(paymentRequests).toEqual([]);

});

test("English stays silent and the Vietnamese lobby opens the sheet in dark Office mode", async ({ page }, info) => {
  await page.goto("/en");
  await expect(page.getByRole("button", { name: /Mời trà đá|Buy us a drink/ })).toHaveCount(0);
  await page.evaluate((key) => {
    localStorage.setItem("theme", "dark");
    localStorage.setItem("arena-audio-mode", "muted");
    localStorage.setItem(key, JSON.stringify({ completedMatchIds: ["one", "two", "three"], nextPromptAt: 4 }));
  }, storageKey);
  await finishMatch(page, "en");
  await expect.poll(async () => (await readProgress(page))?.completedMatchIds.length).toBe(4);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/en/collection");
  await expect(page.getByRole("button", { name: /Mời trà đá|Buy us a drink/ })).toHaveCount(0);
  await page.goto("/vi");
  await expect(page.getByRole("banner").getByRole("button", { name: teaButton })).toHaveCount(0);
  await page.getByRole("button", { name: teaButton }).click();
  const dialog = page.getByRole("dialog", { name: teaTitle });
  await expect(dialog).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({ path: info.outputPath("support-tip-dark.png") });
  await dialog.getByRole("button", { name: "Tôi đã mời rồi 🧊" }).click();
  await expect(dialog.getByRole("status")).toHaveCSS("animation-name", "none");
  await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(page.getByRole("button", { name: teaButton })).toBeFocused();
});
