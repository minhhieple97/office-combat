import type { Card, CardStyle } from '../entities/scenario.entity';
import type { SurvivalStats } from '../value-objects/survival-stats.vo';

export const repeatPenalty = 22;
const pivots = {
  hard: { goal: 12, rapport: 33, boundary: 0 },
  soft: { goal: 12, rapport: 0, boundary: 35 },
  tactical: { goal: 0, rapport: 0, boundary: 0 },
} satisfies Record<CardStyle, SurvivalStats>;

export function pressureDelta({ style, delta }: Card, readStyle: CardStyle | null): SurvivalStats {
  if (readStyle === null) return delta;
  const modifier = style === readStyle
    ? { goal: -repeatPenalty, rapport: -repeatPenalty, boundary: -repeatPenalty }
    : pivots[style];
  return {
    goal: delta.goal + modifier.goal,
    rapport: delta.rapport + modifier.rapport,
    boundary: delta.boundary + modifier.boundary,
  };
}

export function challengeScore({ goal, rapport, boundary }: SurvivalStats): number {
  return Math.min(goal, rapport, boundary);
}

export function compareChallengeScore(score: number, target: number): 'beat' | 'tie' | 'miss' {
  if (score === target) return 'tie';
  return score > target ? 'beat' : 'miss';
}
