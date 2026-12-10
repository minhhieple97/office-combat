import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { endingStamps } from '@/domain/entities/match.entity';

import type { Scenario, ScenarioCategory, ScenarioSummary } from '@/domain/entities/scenario.entity';
import type { IScenarioRepository } from '@/domain/ports/scenario.repository.port';
import type { Locale } from '@/domain/value-objects/locale.vo';
import type { AppDatabase } from '@/infrastructure/db/client';
import {
  scenarios, scenarioTranslations, scenarioTurns, scenarioTurnTranslations, turnCards, turnCardTranslations,
} from '@/infrastructure/db/schema';

const summaryColumns = {
  id: scenarios.id,
  slug: scenarios.slug,
  code: scenarios.code,
  category: scenarios.category,
  npcType: scenarios.npcType,
  rulesetVersion: scenarios.rulesetVersion,
  format: scenarios.format,
  topic: scenarios.topic,
  isPremium: scenarios.isPremium,
  survivalRatePct: scenarios.survivalRatePct,
  title: scenarioTranslations.title,
  subtitle: scenarioTranslations.subtitle,
  npcName: scenarioTranslations.npcName,
};

const lootBulletsSchema = z.array(z.string()).length(3);
const stampTitlesSchema = z.record(z.enum(endingStamps), z.string());

function summary({ topic, ...row }: Omit<ScenarioSummary, 'topic'> & { topic: ScenarioSummary['topic'] | null }): ScenarioSummary {
  return { ...row, ...(topic && { topic }) };
}

export class D1ScenarioRepository implements IScenarioRepository {
  constructor(private readonly db: AppDatabase) {}

  async list(locale: Locale, category: ScenarioCategory | 'all'): Promise<ScenarioSummary[]> {
    const rows = await this.db.select(summaryColumns).from(scenarios)
      .innerJoin(scenarioTranslations, and(eq(scenarios.id, scenarioTranslations.scenarioId), eq(scenarioTranslations.locale, locale)))
      .where(and(eq(scenarios.published, true), category === 'all' ? undefined : eq(scenarios.category, category)))
      .orderBy(scenarios.sortOrder, scenarios.id);
    return rows.map(summary);
  }

  async getById(id: string, locale: Locale): Promise<Scenario | null> {
    const [row] = await this.db.select({
      summary: summaryColumns,
      scenario: scenarios,
      translation: scenarioTranslations,
    }).from(scenarios)
      .innerJoin(scenarioTranslations, and(eq(scenarios.id, scenarioTranslations.scenarioId), eq(scenarioTranslations.locale, locale)))
      .where(and(eq(scenarios.published, true), eq(scenarios.id, id)))
      .limit(1);

    if (!row) return null;

    const [turns, cards] = await Promise.all([this.getTurns(id, locale), this.getCards(id, locale)]);
    const { scenario, translation } = row;
    const bullets: unknown = JSON.parse(translation.lootBulletsJson);
    return {
      ...summary(row.summary),
      locale,
      initialStats: { goal: scenario.initialGoal, rapport: scenario.initialRapport, boundary: scenario.initialBoundary },
      introNarration: translation.introNarration,
      introAudioKey: translation.introAudioKey,
      loot: {
        bookRef: translation.lootBookRef,
        title: translation.lootTitle,
        bullets: lootBulletsSchema.parse(bullets),
        copyTemplate: translation.copyTemplate,
        copyEmailTemplate: translation.copyEmailTemplate,
      },
      turns,
      cards,
      ...(scenario.loadoutPerk && { perk: scenario.loadoutPerk }),
      ...(scenario.witnessNpcType && translation.witnessName && {
        witness: { name: translation.witnessName, npcType: scenario.witnessNpcType },
      }),
      ...(scenario.twistFocus && scenario.twistStyle && {
        twist: { focus: scenario.twistFocus, style: scenario.twistStyle, text: translation.twistText ?? undefined },
      }),
      ...(translation.stampTitlesJson && { stampTitles: stampTitlesSchema.parse(JSON.parse(translation.stampTitlesJson)) }),
    };
  }

  private getTurns(id: string, locale: Locale) {
    return this.db.select({
      id: scenarioTurns.id,
      turnIndex: scenarioTurns.turnIndex,
      triggerStyle: scenarioTurns.triggerStyle,
      mood: scenarioTurns.mood,
      shouldShake: scenarioTurns.shouldShake,
      sfxTrigger: scenarioTurns.sfxTrigger,
      metaLabel: scenarioTurnTranslations.metaLabel,
      moodLabel: scenarioTurnTranslations.moodLabel,
      speechText: scenarioTurnTranslations.speechText,
      xrayThought: scenarioTurnTranslations.xrayThought,
      audioR2Key: scenarioTurnTranslations.audioR2Key,
    }).from(scenarioTurns)
      .innerJoin(scenarioTurnTranslations, and(eq(scenarioTurns.id, scenarioTurnTranslations.turnId), eq(scenarioTurnTranslations.locale, locale)))
      .where(eq(scenarioTurns.scenarioId, id))
      .orderBy(scenarioTurns.turnIndex, scenarioTurns.triggerStyle);
  }

  private getCards(id: string, locale: Locale) {
    return this.db.select({
      id: turnCards.id,
      turnIndex: turnCards.turnIndex,
      style: turnCards.style,
      voiceEmotion: turnCards.voiceEmotion,
      delta: { goal: turnCards.deltaGoal, rapport: turnCards.deltaRapport, boundary: turnCards.deltaBoundary },
      risk: { goal: turnCards.riskGoal, rapport: turnCards.riskRapport, boundary: turnCards.riskBoundary },
      badgeLabel: turnCardTranslations.badgeLabel,
      shortTitle: turnCardTranslations.shortTitle,
      fullLine: turnCardTranslations.fullLine,
      audioR2Key: turnCardTranslations.audioR2Key,
    }).from(turnCards)
      .innerJoin(turnCardTranslations, and(eq(turnCards.id, turnCardTranslations.cardId), eq(turnCardTranslations.locale, locale)))
      .where(eq(turnCards.scenarioId, id))
      .orderBy(turnCards.turnIndex, turnCards.style);
  }
}
