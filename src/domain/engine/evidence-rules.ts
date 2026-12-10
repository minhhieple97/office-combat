import {
  evidenceIds, playbookEvidence, type EvidenceId, type EvidenceOption, type EvidenceState,
} from '../entities/evidence.entity';
import type { ScenarioCategory } from '../entities/scenario.entity';
import type { SurvivalStats } from '../value-objects/survival-stats.vo';

export const scrutinyPenalty = 13;
const scrutiny = { boss: 'boundary', traxanh: 'rapport', salary: 'goal' } as const;
const collateral = { goal: 'rapport', rapport: 'boundary', boundary: 'goal' } as const;
const specialists = {
  timestamp: { goal: 0, rapport: -4, boundary: 24 },
  revision: { goal: -6, rapport: 24, boundary: 0 },
  appointment: { goal: 24, rapport: -5, boundary: 0 },
} satisfies Record<Exclude<EvidenceId, 'notes'>, SurvivalStats>;

export function startEvidence(unlockedScenarioIds: readonly string[]): EvidenceState {
  const unlocked = new Set(unlockedScenarioIds);
  const earned = Object.entries(playbookEvidence).filter(([scenarioId]) => unlocked.has(scenarioId)).map(([, id]) => id);
  const available = evidenceIds.filter((id) => id === 'notes' || earned.includes(id));
  return { available, filed: null };
}

export function evidenceTrade(id: EvidenceId, focus: keyof SurvivalStats): SurvivalStats {
  if (id !== 'notes') return specialists[id];
  return { goal: 0, rapport: 0, boundary: 0, [focus]: 9, [collateral[focus]]: -3 };
}

export function evidenceHearing(category: ScenarioCategory, state: EvidenceState | null, turnIndex: number) {
  if (!state || turnIndex === 0) return undefined;
  const focus = scrutiny[category];
  const options: EvidenceOption[] = state.filed ? [] : state.available.map((id) => ({ id, delta: evidenceTrade(id, focus) }));
  return { focus, penalty: scrutinyPenalty, options, filed: state.filed };
}
