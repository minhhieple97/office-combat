import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { ArenaStateMachine } from "@/domain/engine/arena-state-machine";
import { startEvidence } from "@/domain/engine/evidence-rules";
import { challengeScore } from "@/domain/engine/pressure-rules";
import { endingStamps, type ArenaRuleset, type ActiveMatch } from "@/domain/entities/match.entity";
import { cardStyles, loadoutPerks, type CardStyle, type Scenario } from "@/domain/entities/scenario.entity";
import { createDb } from "@/infrastructure/db/client";
import { D1ScenarioRepository } from "@/infrastructure/repositories/d1-scenario.repository";

type Leaf = { styles: CardStyle[]; score: number; stamp: string; repeated: boolean };

function paths(scenario: Scenario, match: ActiveMatch, styles: CardStyle[] = []): Leaf[] {
  const exhibits = match.currentTurnIndex > 0 && !match.evidence?.filed ? match.evidence?.available ?? [] : [];
  return ArenaStateMachine.hand(scenario, match).flatMap((card) =>
    [undefined, ...exhibits].flatMap((evidenceId) => {
      const next = ArenaStateMachine.play(scenario, match, card, 2, evidenceId);
      const moves = [...styles, card.style];
      return next.status === "completed"
        ? [{ styles: moves, score: challengeScore(next.stats), stamp: next.endingStampCode,
          repeated: moves.every((style) => style === moves[0]) }]
        : paths(scenario, next, moves);
    }));
}

function enumerate(scenario: Scenario, ruleset: ArenaRuleset, loadoutPerk?: ActiveMatch["loadoutPerk"]) {
  const usesEvidence = ruleset === "evidence-v1" || ruleset === "evidence-v2";
  const evidence = usesEvidence ? startEvidence(["late-night-ping", "credit-stealer", "salary-freeze"]) : null;
  const leaves = paths(scenario, {
    id: "balance", ownerKey: "guest:balance", locale: scenario.locale, scenarioId: scenario.id,
    ruleset, evidence, loadoutPerk, currentTurnIndex: 0, stats: scenario.initialStats,
    history: [], xrayUsedCount: 0, createdAt: 1, status: "in_progress", endingStampCode: null, completedAt: null,
  }).sort((a, b) => a.score - b.score);
  const best = Math.max(...leaves.map((leaf) => leaf.score));
  return {
    paths: leaves.length,
    low: leaves[0]?.score,
    median: leaves[Math.floor(leaves.length / 2)]?.score,
    high: best,
    mono: Object.fromEntries(cardStyles.map((style) => [style, Math.max(...leaves
      .filter((leaf) => leaf.repeated && leaf.styles[0] === style).map((leaf) => leaf.score))])),
    stamps: [...new Set(leaves.map((leaf) => leaf.stamp))].sort(),
    winners: leaves.filter((leaf) => leaf.score === best).map((leaf) => leaf.styles.map((style) => style[0]).join("")),
  };
}

function measure(scenario: Scenario) {
  return {
    id: scenario.id,
    classic: enumerate(scenario, "classic"),
    pressure: enumerate(scenario, "pressure-v1"),
    before: enumerate(scenario, "evidence-v1"),
    standard: enumerate(scenario, "evidence-v2"),
    equipped: loadoutPerks.map((perk) => ({ perk, ...enumerate(scenario, "evidence-v2", perk) })),
  };
}

test("enumerates every reachable score for all eight D1 dossiers", async ({ task }) => {
  const source = new D1ScenarioRepository(createDb(env.DB));
  const rows = await source.list("en", "all");
  expect(rows).toHaveLength(8);
  const balance: ReturnType<typeof measure>[] = [];
  Object.assign(task.meta, { balance });
  for (const { id } of rows) {
    const scenario = await source.getById(id, "en");
    if (!scenario) throw new Error(`Missing scenario ${id}`);
    const report = measure(scenario);
    balance.push(report);
    const { classic, pressure, before, standard, equipped } = report;
    expect(pressure.high - (pressure.low ?? 0)).toBeGreaterThanOrEqual(35);
    for (const mode of [pressure, before, standard, ...equipped]) {
      expect(mode.high).toBeGreaterThan(Math.max(...Object.values(mode.mono)));
      expect(mode.stamps.length).toBeGreaterThanOrEqual(3);
    }
    if (scenario.rulesetVersion === "evidence-v2") {
      expect(Math.max(...Object.values(classic.mono))).toBeLessThan(70);
      expect(pressure.high).toBeLessThan(100);
      for (const mode of [classic, pressure, before, standard, ...equipped]) {
        expect(mode.stamps).toEqual([...endingStamps].sort());
      }
    }
  }
});
