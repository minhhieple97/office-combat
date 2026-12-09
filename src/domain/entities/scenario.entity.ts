import type { Locale } from '../value-objects/locale.vo';
import type { SurvivalStats } from '../value-objects/survival-stats.vo';
import type { VoiceEmotion } from '../value-objects/voice-emotion.vo';

export const scenarioCategories = ['boss', 'traxanh', 'salary'] as const;
export const npcTypes = ['boss', 'traxanh', 'hr'] as const;
export const cardStyles = ['hard', 'soft', 'tactical'] as const;
export const triggerStyles = ['initial', ...cardStyles] as const;
export const npcMoods = ['calm', 'smug', 'suspicious', 'angry', 'shocked', 'impressed'] as const;

export type ScenarioCategory = (typeof scenarioCategories)[number];
export type NpcType = (typeof npcTypes)[number];
export type CardStyle = (typeof cardStyles)[number];
export type TriggerStyle = (typeof triggerStyles)[number];
export type NpcMood = (typeof npcMoods)[number];

export interface ScenarioSummary {
  id: string;
  slug: string;
  code: string;
  category: ScenarioCategory;
  npcType: NpcType;
  isPremium: boolean;
  survivalRatePct: number;
  title: string;
  subtitle: string;
  npcName: string;
}

export interface LootCard {
  bookRef: string;
  title: string;
  bullets: readonly string[];
  copyTemplate: string;
  copyEmailTemplate: string;
}

export interface ScenarioTurn {
  id: string;
  turnIndex: number;
  triggerStyle: TriggerStyle;
  mood: NpcMood;
  shouldShake: boolean;
  sfxTrigger: string | null;
  metaLabel: string;
  moodLabel: string;
  speechText: string;
  xrayThought: string;
  audioR2Key: string | null;
}

export interface Card {
  id: string;
  turnIndex: number;
  style: CardStyle;
  voiceEmotion: VoiceEmotion;
  delta: SurvivalStats;
  risk: SurvivalStats;
  badgeLabel: string;
  shortTitle: string;
  fullLine: string;
  audioR2Key: string | null;
}

export interface Scenario extends ScenarioSummary {
  locale: Locale;
  initialStats: SurvivalStats;
  introNarration: string;
  introAudioKey: string | null;
  loot: LootCard;
  turns: readonly ScenarioTurn[];
  cards: readonly Card[];
}

export function scenarioSummary(scenario: Scenario): ScenarioSummary {
  const { id, slug, code, category, npcType, isPremium, survivalRatePct, title, subtitle, npcName } = scenario;
  return { id, slug, code, category, npcType, isPremium, survivalRatePct, title, subtitle, npcName };
}
