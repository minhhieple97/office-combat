import { expect, test, type Page } from "@playwright/test";

const dossiers = [
  "late-night-ping", "credit-stealer", "salary-freeze", "cc-all", "pip-trap", "vip-deadline", "team-fund", "rubber-stamp",
];

const labels = {
  vi: { format: "Thể thức", topic: "Chủ đề", start: "Bắt đầu", play: "Tung chiêu", twist: "Đổi kèo" },
  en: { format: "Format", topic: "Topic", start: "Start match", play: "Play card", twist: "Plot twist" },
} as const;

function card(page: Page, style: string) {
  return page.locator(`button[data-style="${style}"]`);
}

async function cast(page: Page, style: string, label: string = labels.en.play) {
  await card(page, style).click();
  await page.getByRole("button", { name: label, exact: true }).click();
}

async function expectNoOverflow(page: Page) {
  const width = page.viewportSize()?.width ?? 375;
  await expect.poll(() => page.evaluate((limit) => ({
    fits: document.documentElement.scrollWidth <= limit,
    typingFields: document.querySelectorAll("textarea, input[type=text]").length,
  }), width)).toEqual({ fits: true, typingFields: 0 });
}

for (const [locale, theme] of [["vi", "light"], ["en", "dark"]] as const) {
  test(`filters eight dossiers and fits expanded turns in ${locale} ${theme}`, async ({ baseURL, page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((theme) => {
      localStorage.setItem("arena-audio-mode", "full");
      localStorage.setItem("theme", theme);
    }, theme);
    const voiceRequests: string[] = [];
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (entry) => {
      if (entry.type() === "error") errors.push(entry.text());
    });
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.startsWith("/media/voice")) voiceRequests.push(request.url());
    });
    // This sweep opens each dossier directly. Leave click-triggered RSC and game requests live.
    await page.route((url) => url.origin === baseURL && url.searchParams.has("_rsc"), async (route) => {
      const headers = route.request().headers();
      if (headers.rsc === "1" && headers["next-router-prefetch"] === "1") {
        await route.fulfill({ status: 204 });
      } else {
        await route.fallback();
      }
    });
    const copy = labels[locale];
    const format = page.getByRole("combobox", { name: copy.format });
    const topic = page.getByRole("combobox", { name: copy.topic });
    const lobbyScript = /\/_next\/static\/chunks\/app\/[^/]+\/page-[^/]+\.js$/;
    const hydration = Promise.withResolvers<void>();
    await page.route(lobbyScript, async (route) => {
      await hydration.promise;
      await route.continue();
    }, { times: 1 });
    try {
      await page.goto(`/${locale}`, { waitUntil: "domcontentloaded" });
      await expect(format).toBeDisabled();
    } finally {
      hydration.resolve();
    }
    await expect(page.locator("html")).toHaveClass(theme);
    const cards = page.locator("main article");
    await expect(cards).toHaveCount(8);
    await expect(topic).toBeEnabled();
    await format.selectOption("group-chat");
    await expect(cards).toHaveCount(1);
    await topic.selectOption("deadline");
    await expect(cards).toHaveCount(0);
    await format.selectOption("plot-twist");
    await expect(cards).toHaveCount(1);
    await expectNoOverflow(page);

    for (const [index, slug] of dossiers.entries()) {
      expect((await page.goto(`/${locale}/play/${slug}`, { waitUntil: "domcontentloaded" }))?.ok()).toBe(true);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoOverflow(page);
      if (index < 3) continue;
      await page.getByRole("button", { name: copy.start, exact: true }).click();
      await cast(page, "tactical", copy.play);
      await expect(page.getByRole("note", { name: copy.twist })).toBeVisible();
      for (const style of ["hard", "soft", "tactical"]) {
        await card(page, style).click();
        await expectNoOverflow(page);
      }
    }
    expect(voiceRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("an earned playbook reveals testimony and preserves the group-chat turn across locale and reload", async ({ page, isMobile }, info) => {
  await page.addInitScript(() => {
    localStorage.setItem("arena-audio-mode", "sfx_only");
    localStorage.setItem("theme", "dark");
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (args[0] === "PLOT TWIST!" || args[0] === "PLAYBOOK IN PLAY!") {
        document.documentElement.dataset[args[0] === "PLOT TWIST!" ? "twistFx" : "loadoutFx"] = "seen";
      }
      return fillText.apply(this, args);
    };
  });
  await page.goto("/en/play/late-night-ping?rules=classic");
  await page.getByRole("button", { name: labels.en.start, exact: true }).click();
  for (const style of ["tactical", "tactical", "tactical"]) await cast(page, style);
  await expect(page.locator(".result-stamp")).toBeVisible();

  await page.goto("/en/play/cc-all");
  const options = page.getByRole("region", { name: "Bring a playbook" });
  const loadout = options.getByRole("button", { name: /Keep your weekend/ });
  if (isMobile) await loadout.tap();
  else await loadout.click();
  await expect(loadout).toHaveAttribute("aria-pressed", "true");
  const start = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/v1/matches" && response.ok());
  await page.getByRole("button", { name: labels.en.start, exact: true }).click();
  expect((await start).request().postDataJSON()).toMatchObject({ ruleset: "evidence-v2", loadoutId: "late-night-ping" });
  await cast(page, "tactical");
  await expect(page.getByRole("note", { name: "Plot twist" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Witness" })).toContainText("Lan, the director");
  await expect(page.getByText("Playbook reveal", { exact: true })).toBeVisible();
  await expect(page.getByText(/Sales hasn.t picked anyone/)).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-twist-fx", "seen");
  await expect(page.locator("html")).toHaveAttribute("data-loadout-fx", "seen");
  await expectNoOverflow(page);
  await page.screenshot({ path: info.outputPath("cc-english-dark.png"), fullPage: true });

  const matchId = new URL(page.url()).searchParams.get("match");
  await page.reload();
  await expect(page.getByText("Playbook reveal", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Tiếng Việt" }).click();
  await expect(page.getByRole("group", { name: "Chứng kiến" })).toContainText("Giám đốc Lan");
  await expect(page.getByText("Bí Kíp lật tẩy", { exact: true })).toBeVisible();
  expect(new URL(page.url()).searchParams.get("match")).toBe(matchId);

  await cast(page, "hard", labels.vi.play);
  await cast(page, "soft", labels.vi.play);
  await expect(page.locator(".result-stamp")).toBeVisible();
  await page.goto("/vi/play/cc-all");
  const picker = page.getByRole("region", { name: "Mang một Bí Kíp" });
  const first = picker.getByRole("button", { name: /Chốt việc, giữ giờ nghỉ/ });
  const paperTrail = picker.getByRole("button", { name: /Bảng giao việc có tên/ });
  await first.click();
  await paperTrail.click();
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(paperTrail).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: labels.vi.start, exact: true }).click();
  await cast(page, "tactical", labels.vi.play);
  await card(page, "hard").click();
  await page.getByRole("button", { name: /Ghi chú đối chiếu/ }).click();
  await page.getByRole("button", { name: "Tung kèm bằng chứng", exact: true }).click();
  await expect(page.getByText("Bí Kíp đã cộng điểm khi nộp bằng chứng.", { exact: true }).first()).toBeVisible();

  await page.goto("/vi/play/late-night-ping?challenge=pressure-v1.81");
  await expect(picker).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Mốc cần vượt: 81/100" })).toBeVisible();
});

test("a reduced-motion office match retains its twist and witness without audio", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem("arena-audio-mode", "muted");
    if (typeof AudioContext === "undefined") return;
    const original = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      document.documentElement.dataset.oscillator = "started";
      return original.call(this);
    };
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/play/pip-trap");
  await expect(page.locator(".arena-layout")).toHaveAttribute("data-arena-motion", "reduced");
  await page.getByRole("button", { name: labels.en.start, exact: true }).click();
  await cast(page, "tactical");
  await expect(page.getByRole("note", { name: "Plot twist" })).toBeVisible();
  const witness = page.getByRole("group", { name: "Witness" });
  await expect(witness).toBeVisible();
  await expect(witness.locator("svg").first()).toHaveCSS("animation-name", "none");
  expect(await page.locator("html").getAttribute("data-oscillator")).toBeNull();
  expect(errors).toEqual([]);
  await expectNoOverflow(page);
});
