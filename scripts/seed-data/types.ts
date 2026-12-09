import type { scenarios, scenarioTurns, turnCards } from "../../src/infrastructure/db/schema";

export const seedLocales = ["vi", "en"] as const;
type Localized<T> = Record<(typeof seedLocales)[number], T>;
type ScenarioRow = typeof scenarios.$inferInsert;
type TurnRow = typeof scenarioTurns.$inferInsert;
type CardRow = typeof turnCards.$inferInsert;

type ScenarioCopy = {
  title: string;
  subtitle: string;
  npcName: string;
  introNarration: string;
  lootBookRef: string;
  lootTitle: string;
  lootBullets: readonly [string, string, string];
  copyTemplate: string;
  copyEmailTemplate: string;
};

type ReactionCopy = readonly [speechText: string, xrayThought: string];
type CardCopy = readonly [shortTitle: string, fullLine: string];

type Reaction = {
  mood: TurnRow["mood"];
  lines: Localized<ReactionCopy>;
  shouldShake?: boolean;
  sfxTrigger?: string;
};

type Card = {
  delta: readonly [goal: number, rapport: number, boundary: number];
  lines: Localized<CardCopy>;
};

export type CardStyle = CardRow["style"];

type Round<Trigger extends TurnRow["triggerStyle"]> = {
  meta: Localized<string>;
  reactions: Record<Trigger, Reaction>;
  cards: Record<CardStyle, Card>;
};

export type SeedScenario = {
  scenario: Pick<ScenarioRow, "slug" | "code" | "category" | "npcType" | "survivalRatePct">;
  copy: Localized<ScenarioCopy>;
  rounds: readonly [Round<"initial">, Round<CardStyle>, Round<CardStyle>];
};
