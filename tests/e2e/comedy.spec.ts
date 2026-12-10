import { expect, test, type Page } from "@playwright/test";
import { flick } from "./flick";

async function observeEffects(page: Page, mode: "muted" | "sfx_only", theme = "light") {
  await page.addInitScript(({ mode, theme }) => {
    localStorage.setItem("arena-audio-mode", mode);
    localStorage.setItem("theme", theme);
    const labels = new Set<string>();
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (!labels.has(args[0])) {
        labels.add(args[0]);
        document.documentElement.dataset.stickers = [...labels].join("|");
      }
      fillText.apply(this, args);
    };
    if (typeof AudioBufferSourceNode === "function") {
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const root = document.documentElement;
        root.dataset.noiseCues = String(Number(root.dataset.noiseCues ?? 0) + 1);
        start.apply(this, args);
      };
    }
  }, { mode, theme });
}

test("comic stickers, stapling and a winning stamp run in the dark Arena", async ({ page, isMobile, browserName }, info) => {
  await observeEffects(page, "sfx_only", "dark");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/vi/play/late-night-ping");
  const root = page.locator("html");
  const hasWebAudio = await page.evaluate(() => "AudioContext" in window || "webkitAudioContext" in window);
  await expect(root).toHaveClass("dark");
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await page.getByRole("button", { name: "X-Quang", exact: true }).click();
  await expect(root).toHaveAttribute("data-stickers", /LỘ TẨY!/);
  await flick(page, page.locator('button[data-style="tactical"]'), isMobile && browserName === "chromium");
  await expect(root).toHaveAttribute("data-stickers", /QUAY XE!/);

  const choice = page.getByRole("button", { name: /Ghi chú đối chiếu/ });
  await page.locator('button[data-style="soft"]').click();
  await choice.click();
  await expect(page.locator(".arena-card[aria-pressed=true] .evidence-clip")).toBeVisible();
  if (hasWebAudio) await expect(root).toHaveAttribute("data-noise-cues", "1");
  await expect(root).toHaveAttribute("data-stickers", /GIM ĐẦU!/);
  await page.getByRole("button", { name: "Tung kèm bằng chứng" }).click();
  await expect(root).toHaveAttribute("data-stickers", /VÀO BIÊN BẢN!/);
  await page.locator('button[data-style="tactical"]').click();
  await page.getByRole("button", { name: "Tung chiêu", exact: true }).click();
  await expect(page.locator('.result-stamp[data-outcome="win"]')).toBeVisible();
  if (hasWebAudio) await expect(root).toHaveAttribute("data-noise-cues", "2");
  await expect(page.locator("canvas")).toHaveCSS("pointer-events", "none");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 375);
  await page.screenshot({ path: info.outputPath("comedy-result-vi-dark.png"), fullPage: true });
  expect(errors).toEqual([]);
});

test("Office mute softens pressure, then reduced motion keeps the English reaction readable", async ({ page }) => {
  await observeEffects(page, "muted");
  await page.goto("/en/play/late-night-ping?rules=classic");
  const arena = page.locator(".arena-layout");
  await expect(arena).toHaveAttribute("data-arena-motion", "gentle");
  await page.getByRole("button", { name: "Start match" }).click();
  await page.locator('button[data-style="hard"]').click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  const stage = page.getByRole("region", { name: "Opponent stage" });
  await expect(stage.locator('[data-mood="angry"]')).toBeVisible();
  await expect(stage).toHaveCSS("animation-name", "none");
  await expect(page.locator("html")).toHaveAttribute("data-stickers", /CC THE CEO!/);
  expect(await page.locator("html").getAttribute("data-noise-cues")).toBeNull();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(arena).toHaveAttribute("data-arena-motion", "reduced");
  await expect(stage.locator(".boss-steam path").first()).toHaveCSS("animation-name", "none");
  await page.getByRole("button", { name: "X-Ray", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-stickers", /BUSTED!/);
  await page.locator('button[data-style="hard"]').click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(page.locator('.result-stamp[data-outcome="loss"]')).toHaveCSS("animation-name", "none");
});
