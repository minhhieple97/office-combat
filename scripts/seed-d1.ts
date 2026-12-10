import { getTableColumns, sql } from "drizzle-orm";
import { createDb, type AppDatabase } from "../src/infrastructure/db/client";
import {
  scenarios,
  scenarioTranslations,
  scenarioTurns,
  scenarioTurnTranslations,
  turnCards,
  turnCardTranslations,
} from "../src/infrastructure/db/schema";
import { creditStealer } from "./seed-data/credit-stealer";
import { lateNightPing } from "./seed-data/late-night-ping";
import { salaryFreeze } from "./seed-data/salary-freeze";
import { seedLocales, type CardStyle, type SeedScenario } from "./seed-data/types";
import { expansionScenarios } from "./scenario-expansion";
import type { LoadoutPerk } from "../src/domain/entities/scenario.entity";

export const seedScenarios: readonly SeedScenario[] = [lateNightPing, creditStealer, salaryFreeze, ...expansionScenarios];
const legacyPerks = new Map<string, LoadoutPerk>([
  ["late-night-ping", "read-room"], ["credit-stealer", "cover"], ["salary-freeze", "paper-trail"],
]);
const styles = ["hard", "soft", "tactical"] as const satisfies readonly CardStyle[];

const cardStyle = {
  hard: { voiceEmotion: "angry", vi: "Cứng rắn", en: "Blunt" },
  soft: { voiceEmotion: "cheerful", vi: "Nhún nhường", en: "Accommodating" },
  tactical: { voiceEmotion: "tactical", vi: "Chiến thuật", en: "Tactical" },
} as const;

const moodLabels = {
  calm: { vi: "Bình thản", en: "Calm" },
  smug: { vi: "Đắc ý", en: "Smug" },
  suspicious: { vi: "Dè chừng", en: "Wary" },
  angry: { vi: "Nổi nóng", en: "Furious" },
  shocked: { vi: "Chột dạ", en: "Caught off guard" },
  impressed: { vi: "Nể phục", en: "Impressed" },
};

export function audioKey(locale: (typeof seedLocales)[number], slug: string, line: string): string {
  return `voices/${locale}/${slug}/${line}.opus`;
}

function excluded(columns: Record<string, { name: string }>, preserve: readonly string[] = []) {
  return Object.fromEntries(
    Object.entries(columns)
      .filter(([property]) => !preserve.includes(property))
      .map(([property, column]) => [property, sql`excluded.${sql.identifier(column.name)}`]),
  );
}

function seedScenarioCopy(db: AppDatabase, { scenario, copy, expansion }: SeedScenario) {
  const rows = seedLocales.map((locale) => {
    const { lootBullets, ...translation } = copy[locale];
    return {
      ...translation,
      scenarioId: scenario.slug,
      locale,
      introAudioKey: audioKey(locale, scenario.slug, "intro"),
      lootBulletsJson: JSON.stringify(lootBullets),
      witnessName: expansion?.witness?.name[locale] ?? null,
      twistText: expansion?.twist.text[locale] ?? null,
      stampTitlesJson: expansion ? JSON.stringify(expansion.stampTitles[locale]) : null,
    };
  });

  return db.insert(scenarioTranslations).values(rows).onConflictDoUpdate({
    target: [scenarioTranslations.scenarioId, scenarioTranslations.locale],
    set: excluded(getTableColumns(scenarioTranslations)),
  });
}

type Round = SeedScenario["rounds"][number];
type Reaction = SeedScenario["rounds"][0]["reactions"]["initial"];

function seedReaction(
  db: AppDatabase,
  slug: string,
  turnIndex: number,
  triggerStyle: "initial" | CardStyle,
  meta: Round["meta"],
  reaction: Reaction,
) {
  const line = `t${turnIndex + 1}-npc-${triggerStyle}`;
  const id = `${slug}-${line}`;
  return [
    db.insert(scenarioTurns).values({
      id,
      scenarioId: slug,
      turnIndex,
      triggerStyle,
      mood: reaction.mood,
      shouldShake: reaction.shouldShake ?? false,
      sfxTrigger: reaction.sfxTrigger ?? null,
    }).onConflictDoUpdate({
      target: scenarioTurns.id,
      set: excluded(getTableColumns(scenarioTurns)),
    }),
    db.insert(scenarioTurnTranslations).values(seedLocales.map((locale) => {
      const [speechText, xrayThought] = reaction.lines[locale];
      return {
        turnId: id, locale, metaLabel: meta[locale], moodLabel: moodLabels[reaction.mood][locale],
        speechText, xrayThought, audioR2Key: audioKey(locale, slug, line),
      };
    })).onConflictDoUpdate({
      target: [scenarioTurnTranslations.turnId, scenarioTurnTranslations.locale],
      set: excluded(getTableColumns(scenarioTurnTranslations)),
    }),
  ];
}

function risk(delta: number): 0 | 1 | 2 {
  return Math.abs(delta) >= 15 ? 2 : delta === 0 ? 0 : 1;
}

function seedCard(db: AppDatabase, slug: string, round: Round, turnIndex: number, style: CardStyle) {
  const card = round.cards[style];
  const line = `t${turnIndex + 1}-card-${style}`;
  const id = `${slug}-${line}`;
  const [deltaGoal, deltaRapport, deltaBoundary] = card.delta;
  return [
    db.insert(turnCards).values({
      id,
      scenarioId: slug,
      turnIndex,
      style,
      voiceEmotion: cardStyle[style].voiceEmotion,
      deltaGoal, deltaRapport, deltaBoundary,
      riskGoal: risk(deltaGoal), riskRapport: risk(deltaRapport), riskBoundary: risk(deltaBoundary),
    }).onConflictDoUpdate({
      target: turnCards.id,
      set: excluded(getTableColumns(turnCards)),
    }),
    db.insert(turnCardTranslations).values(seedLocales.map((locale) => {
      const [shortTitle, fullLine] = card.lines[locale];
      return {
        cardId: id, locale, badgeLabel: cardStyle[style][locale], shortTitle, fullLine,
        audioR2Key: audioKey(locale, slug, line),
      };
    })).onConflictDoUpdate({
      target: [turnCardTranslations.cardId, turnCardTranslations.locale],
      set: excluded(getTableColumns(turnCardTranslations)),
    }),
  ];
}

async function seedScenario(db: AppDatabase, story: SeedScenario, sortOrder: number) {
  const { scenario, expansion } = story;
  const { slug } = scenario;
  const [opening, ...followups] = story.rounds;
  await db.batch([
    db.insert(scenarios).values({
      ...story.scenario, id: slug, sortOrder, createdAt: Date.now(),
      rulesetVersion: expansion ? "evidence-v2" : "evidence-v1",
      format: expansion?.format ?? "duel",
      topic: expansion?.topic ?? null,
      loadoutPerk: expansion?.perk ?? legacyPerks.get(slug) ?? null,
      witnessNpcType: expansion?.witness?.npcType ?? null,
      twistFocus: expansion?.twist.focus ?? null,
      twistStyle: expansion?.twist.style ?? null,
    }).onConflictDoUpdate({
      target: scenarios.id,
      set: excluded(getTableColumns(scenarios), ["id", "createdAt"]),
    }),
    seedScenarioCopy(db, story),
    ...seedReaction(db, slug, 0, "initial", opening.meta, opening.reactions.initial),
    ...followups.flatMap((round, index) =>
      styles.flatMap((style) => seedReaction(db, slug, index + 1, style, round.meta, round.reactions[style])),
    ),
    ...story.rounds.flatMap((round, index) => styles.flatMap((style) => seedCard(db, slug, round, index, style))),
  ]);
}

export async function seedD1(binding: D1Database): Promise<void> {
  const db = createDb(binding);
  for (const [index, story] of seedScenarios.entries()) {
    await seedScenario(db, story, index);
  }
}
