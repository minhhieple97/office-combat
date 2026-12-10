import { expect, test, vi } from "vitest";
import { GetCollectionUseCase } from "@/application/use-cases/get-collection.usecase";
import { OpenCheckoutUseCase } from "@/application/use-cases/open-checkout.usecase";
import type { ICheckoutRepository } from "@/domain/ports/payment.repository.port";
import { InMemoryScenarioRepository } from "@/infrastructure/repositories/memory/in-memory-scenario.repository";
import { seedScenarios } from "../../scripts/seed-d1";
import { makeScenario } from "./scenario.fixture";

const ownerKey = "guest:fixture";
const payment = (paidAt: number | null, alreadyPaid = false) => ({
  settle: vi.fn<ICheckoutRepository["settle"]>(),
  hasAccess: vi.fn().mockResolvedValue(alreadyPaid),
  openOrder: vi.fn().mockResolvedValue({ paidAt }),
});

test("checkout only provides a QR when payment is configured and assigns a stable order to one owner", async () => {
  const repo = payment(null);
  const scenarios = new InMemoryScenarioRepository([makeScenario({ isPremium: true })]);
  const settings = { bank: "MB", account: "0000000000" };
  const flow = new OpenCheckoutUseCase(repo, scenarios, settings);
  const first = await flow.execute(ownerKey);
  expect(await flow.execute(ownerKey)).toEqual(first);
  expect(await flow.execute("guest:another")).not.toEqual(first);
  expect(repo.openOrder).toHaveBeenCalledWith({ code: expect.stringMatching(/^CSTC[A-F0-9]{20}$/), ownerKey, amount: 49_000 });
  await expect(new OpenCheckoutUseCase(repo, scenarios).execute(ownerKey)).rejects.toMatchObject({ code: "PAYMENT_DISABLED" });
  const noInventory = new InMemoryScenarioRepository([makeScenario()]);
  await expect(new OpenCheckoutUseCase(repo, noInventory, settings).execute(ownerKey)).rejects.toMatchObject({ code: "PAYMENT_DISABLED" });
  await expect(new OpenCheckoutUseCase(payment(1), scenarios, settings).execute(ownerKey)).resolves.toEqual({ status: "paid" });
  await expect(new OpenCheckoutUseCase(payment(null, true), noInventory).execute(ownerKey)).resolves.toEqual({ status: "paid" });
});

test("collection reads only the owner, keeps earned stamp codes and uses locale-specific content", async () => {
  const story = seedScenarios[0];
  if (!story) throw new Error("Missing seed story");
  const localized = story.copy.en;
  const scenarios = new InMemoryScenarioRepository([]);
  const { slug, ...summary } = story.scenario;
  const lookup = vi.spyOn(scenarios, "getById").mockResolvedValueOnce({
    ...summary, survivalRatePct: summary.survivalRatePct ?? 0, slug, id: slug, locale: "en", isPremium: false, title: localized.title, subtitle: localized.subtitle,
    npcName: localized.npcName, introNarration: localized.introNarration, introAudioKey: null, cards: [], turns: [],
    initialStats: { goal: 19, rapport: 19, boundary: 19 },
    loot: {
      title: localized.lootTitle, bookRef: localized.lootBookRef, bullets: localized.lootBullets,
      copyTemplate: localized.copyTemplate, copyEmailTemplate: localized.copyEmailTemplate,
    },
  }).mockResolvedValue(null);
  const progress = {
    listLoot: vi.fn().mockResolvedValue([
      { scenarioId: slug, bestStampCode: "SURVIVOR", ownerKey, unlockedAt: 1 },
      { scenarioId: "removed", bestStampCode: "SURVIVOR", ownerKey, unlockedAt: 2 },
    ]),
    listStamps: vi.fn().mockResolvedValue(["SURVIVOR"]),
  };
  const collection = new GetCollectionUseCase(progress, scenarios, payment(null, true));
  await expect(collection.execute("en")).resolves.toEqual({ cards: [], stamps: [], hasPro: false });
  expect(progress.listLoot).not.toHaveBeenCalled();
  await expect(collection.execute("en", ownerKey)).resolves.toMatchObject({
    cards: [{ scenarioId: slug, scenarioTitle: localized.title, stamp: "SURVIVOR" }], stamps: ["SURVIVOR"], hasPro: true,
  });
  expect(progress.listLoot).toHaveBeenCalledWith(ownerKey);
  expect(lookup).toHaveBeenCalledWith(slug, "en");
  lookup.mockResolvedValueOnce(makeScenario({ perk: "cover", stampTitles: {
    EMPTY_HANDED: "No deal", BRIDGE_BURNER: "Call ended", YES_MAN: "Signed anyway",
    SURVIVOR: "Kept the file", MASTER_NEGOTIATOR: "Terms signed",
  } }));
  await expect(collection.execute("en", ownerKey)).resolves.toMatchObject({
    cards: [{ perk: "cover", stampTitle: "Kept the file", stamp: "SURVIVOR" }],
  });
});
