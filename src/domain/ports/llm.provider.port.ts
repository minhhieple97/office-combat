import type { CardStyle, NpcType } from '../entities/scenario.entity';
import type { Locale } from '../value-objects/locale.vo';
import type { SurvivalStats } from '../value-objects/survival-stats.vo';

export interface CustomScenarioPrompt {
  userSituation: string;
  npcArchetype: NpcType;
  locale: Locale;
}

export interface GeneratedScenarioDraft {
  title: string;
  openingSpeech: string;
  openingXray: string;
  suggestedCards: Array<{ style: CardStyle; shortTitle: string; fullLine: string }>;
}

export interface CustomReplyPrompt {
  context: string;
  userReply: string;
  locale: Locale;
}

export interface ILLMProvider {
  readonly providerName: string;
  isAvailable(): boolean;
  generateScenarioDraft(input: CustomScenarioPrompt): Promise<GeneratedScenarioDraft>;
  critiqueCustomReply(input: CustomReplyPrompt): Promise<{ scoreDelta: SurvivalStats; coachTip: string }>;
}
