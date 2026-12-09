import { z } from 'zod';
import { ArenaStateMachine } from '../../domain/engine/arena-state-machine';
import type { ActiveMatch, EndingStamp } from '../../domain/entities/match.entity';
import type { Card, LootCard, Scenario, ScenarioSummary, ScenarioTurn } from '../../domain/entities/scenario.entity';
import { locales } from '../../domain/value-objects/locale.vo';
import type { SurvivalStats } from '../../domain/value-objects/survival-stats.vo';

const contentId = z.string().min(1).max(120).regex(/^[\w-]+$/);
const turnIndex = z.number().int().min(0).max(3);

export const matchIdSchema = z.uuid();

export const startMatchSchema = z.object({
  scenarioId: contentId,
  locale: z.enum(locales).default('vi'),
  turnstileToken: z.string().min(1).max(2048).optional(),
});

export const playCardSchema = z.object({
  cardId: contentId,
  turnIndex,
});

export const xraySchema = z.object({ turnIndex: turnIndex.optional() });

export type AudioUrl = (key: string) => string;

export interface TurnView {
  turnIndex: number;
  npc: Omit<ScenarioTurn, 'xrayThought' | 'audioR2Key'> & { audioUrl: string | null };
  cards: Array<Omit<Card, 'delta' | 'audioR2Key'> & { audioUrl: string | null }>;
}

export interface StartMatchResult {
  matchId: string;
  scenario: ScenarioSummary;
  introNarration: string;
  introAudioUrl: string | null;
  stats: SurvivalStats;
  turn: TurnView;
}

export interface CompletedMatchResult {
  matchId: string;
  stats: SurvivalStats;
  status: 'completed';
  endingStampCode: EndingStamp;
  loot: LootCard;
}

export type PlayCardResult = CompletedMatchResult | {
  matchId: string;
  stats: SurvivalStats;
  status: 'in_progress';
  turn: TurnView;
};

export function turnView(scenario: Scenario, match: ActiveMatch, audioUrl: AudioUrl): TurnView {
  const { id, turnIndex, triggerStyle, mood, shouldShake, sfxTrigger, metaLabel, moodLabel, speechText, audioR2Key } =
    ArenaStateMachine.reaction(scenario, match);
  const npc = {
    id, turnIndex, triggerStyle, mood, shouldShake, sfxTrigger, metaLabel, moodLabel, speechText,
    audioUrl: audioR2Key === null ? null : audioUrl(audioR2Key),
  };
  const cards = ArenaStateMachine.hand(scenario, match).map(({
    id, turnIndex, style, voiceEmotion, risk, badgeLabel, shortTitle, fullLine, audioR2Key,
  }) => ({
    id, turnIndex, style, voiceEmotion, risk, badgeLabel, shortTitle, fullLine,
    audioUrl: audioR2Key === null ? null : audioUrl(audioR2Key),
  }));
  return { turnIndex: match.currentTurnIndex, npc, cards };
}
