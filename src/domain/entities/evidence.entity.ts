import type { SurvivalStats } from '../value-objects/survival-stats.vo';

export const playbookEvidence = {
  'late-night-ping': 'timestamp',
  'credit-stealer': 'revision',
  'salary-freeze': 'appointment',
} as const;

export const evidenceIds = ['notes', ...Object.values(playbookEvidence)] as const;
export type EvidenceId = (typeof evidenceIds)[number];

export interface FiledEvidence {
  readonly id: EvidenceId;
  readonly turnIndex: number;
}

export interface EvidenceState {
  readonly available: readonly EvidenceId[];
  readonly filed: FiledEvidence | null;
}

export interface EvidenceOption {
  readonly id: EvidenceId;
  readonly delta: SurvivalStats;
}
