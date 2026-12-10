import { z } from 'zod';
import { ArenaStateMachine } from '../../domain/engine/arena-state-machine';
import { pressureDelta } from '../../domain/engine/pressure-rules';
import { arenaRulesets, type ActiveMatch, type EndingStamp } from '../../domain/entities/match.entity';
import { scenarioSummary, type Card, type CardStyle, type LootCard, type Scenario, type ScenarioSummary, type ScenarioTurn } from '../../domain/entities/scenario.entity';
import { locales, type Locale } from '../../domain/value-objects/locale.vo';
import { applyDelta, statChange, type SurvivalStats } from '../../domain/value-objects/survival-stats.vo';

const contentId = z.string().min(1).max(120).regex(/^[\w-]+$/);
const turnIndex = z.number().int().min(0).max(3);

export const matchIdSchema = z.uuid();

export const startMatchSchema = z.object({
  scenarioId: contentId,
  locale: z.enum(locales).default('vi'),
  ruleset: z.enum(arenaRulesets).optional(),
  turnstileToken: z.string().min(1).max(2048).optional(),
});

export const playCardSchema = z.object({
  cardId: contentId,
  turnIndex,
  locale: z.enum(locales).optional(),
});

export const xraySchema = z.object({ turnIndex: turnIndex.optional(), locale: z.enum(locales).optional() });

export type AudioUrl = (key: string, locale: Locale) => string | null | Promise<string | null>;

export interface TurnView {
  turnIndex: number;
  npc: Omit<ScenarioTurn, 'xrayThought' | 'audioR2Key'> & { audioUrl: string | null };
  readStyle?: CardStyle;
  cards: Array<Omit<Card, 'delta' | 'audioR2Key'> & { audioUrl: string | null; impact?: SurvivalStats }>;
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
  challengeScore?: number;
  loot: LootCard;
}

export type PlayCardResult = CompletedMatchResult | {
  matchId: string;
  stats: SurvivalStats;
  status: 'in_progress';
  turn: TurnView;
};

export interface MatchJournalEntry {
  index: number;
  title: string;
  stats: SurvivalStats;
}

export type ResumedMatch = { journal: MatchJournalEntry[] } & (
  { status: 'active'; match: StartMatchResult } |
  { status: 'completed'; result: CompletedMatchResult }
);

export async function activeMatchView(scenario: Scenario, match: ActiveMatch, audioUrl: AudioUrl): Promise<StartMatchResult> {
  const [introAudioUrl, turn] = await Promise.all([
    scenario.introAudioKey === null ? null : audioUrl(scenario.introAudioKey, scenario.locale),
    turnView(scenario, match, audioUrl),
  ]);
  return { matchId: match.id, scenario: scenarioSummary(scenario), introNarration: scenario.introNarration,
    introAudioUrl, stats: match.stats, turn };
}

export async function turnView(scenario: Scenario, match: ActiveMatch, audioUrl: AudioUrl): Promise<TurnView> {
  const { id, turnIndex, triggerStyle, mood, shouldShake, sfxTrigger, metaLabel, moodLabel, speechText, audioR2Key } =
    ArenaStateMachine.reaction(scenario, match);
  const readStyle = ArenaStateMachine.readStyle(scenario, match);
  const cards = ArenaStateMachine.hand(scenario, match).map(async (card) => {
    const { id, turnIndex, style, voiceEmotion, risk, badgeLabel, shortTitle, fullLine, audioR2Key } = card;
    const impact = readStyle === null ? undefined : statChange(match.stats, applyDelta(match.stats, pressureDelta(card, readStyle)));
    return {
      id, turnIndex, style, voiceEmotion, risk: impact ? pressureRisk(impact) : risk, badgeLabel, shortTitle, fullLine,
      audioUrl: audioR2Key === null ? null : await audioUrl(audioR2Key, scenario.locale),
      ...(impact && { impact }),
    };
  });
  const [npcAudio, hand] = await Promise.all([
    audioR2Key === null ? null : audioUrl(audioR2Key, scenario.locale), Promise.all(cards),
  ]);
  return { turnIndex: match.currentTurnIndex, cards: hand, ...(readStyle && { readStyle }), npc: {
    id, turnIndex, triggerStyle, mood, shouldShake, sfxTrigger, metaLabel, moodLabel, speechText, audioUrl: npcAudio,
  } };
}

function pressureRisk({ goal, rapport, boundary }: SurvivalStats): SurvivalStats {
  const magnitude = (value: number) => Math.abs(value) >= 15 ? 2 : Number(value !== 0);
  return { goal: magnitude(goal), rapport: magnitude(rapport), boundary: magnitude(boundary) };
}
