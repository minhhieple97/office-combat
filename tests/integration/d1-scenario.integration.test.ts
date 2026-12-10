import { env } from "cloudflare:workers";
import { applyD1Migrations, reset } from "cloudflare:test";
import { expect, test } from "vitest";
import { GET as health } from "@/app/api/v1/health/route";
import { GET as listScenarios } from "@/app/api/v1/scenarios/route";
import { createDb } from "@/infrastructure/db/client";
import { D1ScenarioRepository } from "@/infrastructure/repositories/d1-scenario.repository";
import { D1MatchRepository } from "@/infrastructure/repositories/d1-match.repository";
import { ArenaStateMachine } from "@/domain/engine/arena-state-machine";
import { startEvidence } from "@/domain/engine/evidence-rules";
import { seedD1 } from "../../scripts/seed-d1";
import { expectError, origin } from "./api-requests";

function list(locale: string, category = "all") {
  return listScenarios(new Request(`${origin}/api/v1/scenarios?locale=${locale}&category=${category}`));
}

test("applies migrations, seeds all eight scenarios twice, and resolves complete localized branches", async () => {
  await seedD1(env.DB);
  const scenarios = new D1ScenarioRepository(createDb(env.DB));
  const summaries = await scenarios.list("vi", "all");
  expect(summaries.map(({ slug }) => slug)).toEqual([
    "late-night-ping", "credit-stealer", "salary-freeze", "cc-all", "pip-trap", "vip-deadline", "team-fund", "rubber-stamp",
  ]);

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
    if (vi.rulesetVersion === "evidence-v2") {
      expect(vi.twist?.text).toBeTruthy();
      expect(en.twist?.text).toBeTruthy();
      expect(vi.twist?.text).not.toBe(en.twist?.text);
      expect(Object.keys(vi.stampTitles ?? {})).toHaveLength(5);
      expect(Object.keys(en.stampTitles ?? {})).toHaveLength(5);
      for (const localized of [vi, en]) {
        expect(localized.cards.every((card) => [...card.shortTitle].length <= 22 && [...card.fullLine].length <= 90)).toBe(true);
      }
    }
  }
  const { results } = await env.DB.prepare("PRAGMA foreign_key_check").all();
  expect(results).toEqual([]);
});

test("health and category filters return the API envelope, with distinct KV payloads by locale", async () => {
  expect(await health().json()).toEqual({ ok: true, data: { status: "ok" } });
  expect(await env.APP_KV.get("scenarios:v2:vi:boss")).toBeNull();

  const first = await list("vi", "boss");
  expect(first.status).toBe(200);
  const localized: unknown = await first.json();
  expect(localized).toMatchObject({
    ok: true,
    data: expect.arrayContaining([expect.objectContaining({ title: "Tin nhắn Zalo lúc 22:30", slug: "late-night-ping" })]),
  });
  expect(await env.APP_KV.get("scenarios:v2:vi:boss", "json")).toEqual(
    expect.arrayContaining([expect.objectContaining({ slug: "late-night-ping" })]),
  );
  const englishMiss = await list("en", "boss");
  expect(await englishMiss.json()).toMatchObject({
    ok: true,
    data: expect.arrayContaining([expect.objectContaining({ title: "The 10:30 PM Slack ping", slug: "late-night-ping" })]),
  });

  await env.DB.prepare(
    "UPDATE scenario_translations SET title = ? WHERE scenario_id = ? AND locale = ?",
  ).bind("Changed in D1 only", "late-night-ping", "vi").run();
  expect(await (await list("vi", "boss")).json()).toEqual(localized);
  await env.APP_KV.delete("scenarios:v2:vi:boss");
  expect(await (await list("vi", "boss")).json()).toMatchObject({
    ok: true,
    data: expect.arrayContaining([expect.objectContaining({ title: "Changed in D1 only" })]),
  });
  await expectError(await list("es"), 400, "INVALID_INPUT");
});

test("the expansion migration keeps pre-expansion matches and their evidence readable", async () => {
  await reset();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, 3));
  await env.DB.prepare("INSERT INTO scenarios (id, slug, code, category, npc_type, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind("late-night-ping", "late-night-ping", "#01", "boss", "boss", 1).run();
  await env.DB.prepare(`INSERT INTO match_sessions (id, guest_token_hash, scenario_id, ruleset, evidence_json,
    goal_score, rapport_score, boundary_score, created_at, current_turn_index, history_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind("legacy", "fixture", "late-night-ping", "evidence-v1", JSON.stringify({ available: ["notes"], filed: null }),
      62, 59, 61, 1, 1, JSON.stringify(["late-night-ping-t1-card-tactical"])).run();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  await seedD1(env.DB);
  const legacy = await new D1MatchRepository(createDb(env.DB)).get("legacy", "guest:fixture");
  expect(legacy).toMatchObject({ ruleset: "evidence-v1", currentTurnIndex: 1,
    stats: { goal: 62, rapport: 59, boundary: 61 }, evidence: { available: ["notes"], filed: null } });
  expect(legacy).not.toHaveProperty("loadoutPerk");
});

test("an absent twist translation cannot change the turn forecast", async () => {
  await env.DB.prepare("UPDATE scenario_translations SET twist_text = NULL WHERE scenario_id = 'cc-all' AND locale = 'en'").run();
  const source = new D1ScenarioRepository(createDb(env.DB));
  const vi = await source.getById("cc-all", "vi");
  const en = await source.getById("cc-all", "en");
  const card = vi?.cards.find((entry) => entry.turnIndex === 1 && entry.style === "hard");
  if (!vi || !en || !card) throw new Error("Expected the bilingual CC scenario and its hard card.");
  expect(vi.twist?.text).toBeTruthy();
  expect(en.twist).toMatchObject({ focus: "boundary", style: "hard" });
  expect(en.twist?.text).toBeUndefined();
  const turn = { ruleset: "evidence-v2", currentTurnIndex: 1, stats: vi.initialStats,
    history: ["cc-all-t1-card-tactical"], evidence: startEvidence([]) } as const;
  expect(ArenaStateMachine.project(vi, turn, card)).toEqual(ArenaStateMachine.project(en, turn, card));
});
