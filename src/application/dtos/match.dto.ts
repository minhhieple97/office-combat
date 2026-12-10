import { z } from 'zod';
import { ArenaStateMachine } from '../../domain/engine/arena-state-machine';
import { evidenceHearing } from '../../domain/engine/evidence-rules';
import { evidenceIds, type EvidenceId, type FiledEvidence } from '../../domain/entities/evidence.entity';
import { arenaRulesets, type ActiveMatch, type ArenaRuleset, type EndingStamp } from '../../domain/entities/match.entity';
import { scenarioSummary, type Card, type CardStyle, type LootCard, type Scenario, type ScenarioSummary, type ScenarioTurn } from '../../domain/entities/scenario.entity';
import { locales, type Locale } from '../../domain/value-objects/locale.vo';
import { impactRisk, statChange, type SurvivalStats } from '../../domain/value-objects/survival-stats.vo';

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
  evidenceId: z.enum(evidenceIds).optional(),
});

export const xraySchema = z.object({ turnIndex: turnIndex.optional(), locale: z.enum(locales).optional() });

export type AudioUrl = (key: string, locale: Locale) => string | null | Promise<string | null>;

type Hearing = NonNullable<ReturnType<typeof evidenceHearing>>;

interface CardView extends Omit<Card, 'delta' | 'audioR2Key'> {
  audioUrl: string | null;
  impact?: SurvivalStats;
  attachedImpacts?: Partial<Record<EvidenceId, SurvivalStats>>;
}

export interface TurnView {
  turnIndex: number;
  npc: Omit<ScenarioTurn, 'xrayThought' | 'audioR2Key'> & { audioUrl: string | null };
  readStyle?: CardStyle;
  hearing?: Hearing;
  cards: CardView[];
}

export interface StartMatchResult {
  matchId: string;
  ruleset: ArenaRuleset;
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
  evidence?: { score: number; filed: FiledEvidence | null };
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
  evidenceId?: EvidenceId;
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
  return { matchId: match.id, ruleset: match.ruleset, scenario: scenarioSummary(scenario), introNarration: scenario.introNarration,
    introAudioUrl, stats: match.stats, turn };
}

export async function turnView(scenario: Scenario, match: ActiveMatch, audioUrl: AudioUrl): Promise<TurnView> {
  const { id, turnIndex, triggerStyle, mood, shouldShake, sfxTrigger, metaLabel, moodLabel, speechText, audioR2Key } =
    ArenaStateMachine.reaction(scenario, match);
  const readStyle = ArenaStateMachine.readStyle(scenario, match);
  const hearing = evidenceHearing(scenario.category, match.evidence, match.currentTurnIndex);
  const cards = ArenaStateMachine.hand(scenario, match).map((card) =>
    cardView(scenario, match, card, audioUrl, readStyle !== null || match.evidence !== null, hearing));
  const [npcAudio, hand] = await Promise.all([
    audioR2Key === null ? null : audioUrl(audioR2Key, scenario.locale), Promise.all(cards),
  ]);
  return {
    turnIndex: match.currentTurnIndex, cards: hand, ...(readStyle && { readStyle }), ...(hearing && { hearing }),
    npc: { id, turnIndex, triggerStyle, mood, shouldShake, sfxTrigger, metaLabel, moodLabel, speechText, audioUrl: npcAudio },
  };
}

async function cardView(scenario: Scenario, match: ActiveMatch, card: Card, audioUrl: AudioUrl, forecast: boolean, hearing?: Hearing): Promise<CardView> {
  const { id, turnIndex, style, voiceEmotion, risk, badgeLabel, shortTitle, fullLine, audioR2Key } = card;
  const impactOf = (id?: EvidenceId) => statChange(match.stats, ArenaStateMachine.project(scenario, match, card, id));
  const impact = forecast ? impactOf() : undefined;
  const attachedImpacts = hearing?.options.length
    ? Object.fromEntries(hearing.options.map(({ id }) => [id, impactOf(id)]))
    : undefined;
  return {
    id, turnIndex, style, voiceEmotion, risk: impact ? impactRisk(impact) : risk, badgeLabel, shortTitle, fullLine,
    audioUrl: audioR2Key === null ? null : await audioUrl(audioR2Key, scenario.locale),
    ...(impact && { impact }),
    ...(attachedImpacts && { attachedImpacts }),
  };
}
