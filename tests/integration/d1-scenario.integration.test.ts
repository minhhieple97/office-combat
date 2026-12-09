import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { GET as health } from "@/app/api/v1/health/route";
import { GET as listScenarios } from "@/app/api/v1/scenarios/route";
import { createDb } from "@/infrastructure/db/client";
import { D1ScenarioRepository } from "@/infrastructure/repositories/d1-scenario.repository";
import { seedD1 } from "../../scripts/seed-d1";
import { expectError, origin } from "./api-requests";

function list(locale: string, category = "all") {
  return listScenarios(new Request(`${origin}/api/v1/scenarios?locale=${locale}&category=${category}`));
}

test("applies migrations, seeds all three scenarios twice, and resolves complete localized branches", async () => {
  await seedD1(env.DB);
  const scenarios = new D1ScenarioRepository(createDb(env.DB));
  const summaries = await scenarios.list("vi", "all");
  expect(summaries.map(({ slug }) => slug)).toEqual(["late-night-ping", "credit-stealer", "salary-freeze"]);

  for (const { id } of summaries) {
    const vi = await scenarios.getById(id, "vi");
    const en = await scenarios.getById(id, "en");
    if (!vi || !en) throw new Error(`Seed omitted a locale for ${id}.`);
    expect(vi.id).toBe(en.id);
    expect(vi.title).not.toBe(en.title);
    expect(vi.introNarration).not.toBe(en.introNarration);
    expect(vi.introAudioKey).toBe(`voices/vi/${id}/intro.opus`);
    expect(en.introAudioKey).toBe(`voices/en/${id}/intro.opus`);
    expect(vi.loot.bullets).toHaveLength(3);
    expect(en.loot.bullets).toHaveLength(3);
    expect(vi.loot.copyTemplate).not.toBe(vi.loot.copyEmailTemplate);
    expect(en.loot.copyTemplate).not.toBe(en.loot.copyEmailTemplate);
    expect(vi.turns.map(({ id: turnId }) => turnId)).toEqual(en.turns.map(({ id: turnId }) => turnId));
    expect(vi.turns).toHaveLength(7);
    expect(vi.turns.map(({ xrayThought }) => xrayThought))
      .not.toEqual(en.turns.map(({ xrayThought }) => xrayThought));
    expect(vi.cards.map(({ id: cardId }) => cardId)).toEqual(en.cards.map(({ id: cardId }) => cardId));
    expect(vi.cards).toHaveLength(9);
    expect(vi.cards.map(({ fullLine }) => fullLine)).not.toEqual(en.cards.map(({ fullLine }) => fullLine));
  }
  const { results } = await env.DB.prepare("PRAGMA foreign_key_check").all();
  expect(results).toEqual([]);
});

test("health and category filters return the API envelope, with distinct KV payloads by locale", async () => {
  expect(await health().json()).toEqual({ ok: true, data: { status: "ok" } });
  expect(await env.APP_KV.get("scenarios:vi:boss")).toBeNull();

  const first = await list("vi", "boss");
  expect(first.status).toBe(200);
  const localized: unknown = await first.json();
  expect(localized).toMatchObject({
    ok: true,
    data: [{ title: "Tin nhắn Zalo lúc 22:30", slug: "late-night-ping" }],
  });
  expect(await env.APP_KV.get("scenarios:vi:boss", "json")).toEqual(
    expect.arrayContaining([expect.objectContaining({ slug: "late-night-ping" })]),
  );
  const englishMiss = await list("en", "boss");
  expect(await englishMiss.json()).toMatchObject({
    ok: true,
    data: [{ title: "The 10:30 PM Slack ping", slug: "late-night-ping" }],
  });

  await env.DB.prepare(
    "UPDATE scenario_translations SET title = ? WHERE scenario_id = ? AND locale = ?",
  ).bind("Changed in D1 only", "late-night-ping", "vi").run();
  expect(await (await list("vi", "boss")).json()).toEqual(localized);
  await env.APP_KV.delete("scenarios:vi:boss");
  expect(await (await list("vi", "boss")).json()).toMatchObject({
    ok: true,
    data: [{ title: "Changed in D1 only" }],
  });
  await expectError(await list("es"), 400, "INVALID_INPUT");
});
