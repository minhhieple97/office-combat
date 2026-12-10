import type { Locale } from '../value-objects/locale.vo';
import type { SurvivalStats } from '../value-objects/survival-stats.vo';
import type { EvidenceState } from './evidence.entity';
import type { LoadoutPerk } from './scenario.entity';

export const endingStamps = [
  'EMPTY_HANDED',
  'BRIDGE_BURNER',
  'YES_MAN',
  'SURVIVOR',
  'MASTER_NEGOTIATOR',
] as const;
export type EndingStamp = (typeof endingStamps)[number];

export const arenaRulesets = ['classic', 'pressure-v1', 'evidence-v1', 'evidence-v2'] as const;
export type ArenaRuleset = (typeof arenaRulesets)[number];

export type MatchOwnerKey = `guest:${string}` | `user:${string}`;

interface MatchState {
  readonly id: string;
  readonly ownerKey: MatchOwnerKey;
  readonly scenarioId: string;
  readonly locale: Locale;
  readonly ruleset: ArenaRuleset;
  readonly evidence: EvidenceState | null;
  readonly loadoutPerk?: LoadoutPerk;
  readonly currentTurnIndex: number;
  readonly stats: SurvivalStats;
  readonly history: readonly string[];
  readonly xrayUsedCount: number;
  readonly createdAt: number;
}

export interface ActiveMatch extends MatchState {
  readonly status: 'in_progress';
  readonly endingStampCode: null;
  readonly completedAt: null;
}

export interface CompletedMatch extends MatchState {
  readonly status: 'completed';
  readonly endingStampCode: EndingStamp;
  readonly completedAt: number;
}

export type MatchSession = ActiveMatch | CompletedMatch;
