export interface SurvivalStats {
  readonly goal: number;
  readonly rapport: number;
  readonly boundary: number;
}

function clamp(score: number): number {
  return Math.max(0, Math.min(100, score));
}

export function clampStats({ goal, rapport, boundary }: SurvivalStats): SurvivalStats {
  return { goal: clamp(goal), rapport: clamp(rapport), boundary: clamp(boundary) };
}

export function applyDelta(stats: SurvivalStats, delta: SurvivalStats): SurvivalStats {
  return clampStats({
    goal: stats.goal + delta.goal,
    rapport: stats.rapport + delta.rapport,
    boundary: stats.boundary + delta.boundary,
  });
}

export function statChange(before: SurvivalStats, after: SurvivalStats): SurvivalStats {
  return { goal: after.goal - before.goal, rapport: after.rapport - before.rapport, boundary: after.boundary - before.boundary };
}

export function impactRisk({ goal, rapport, boundary }: SurvivalStats): SurvivalStats {
  const magnitude = (value: number) => Math.abs(value) >= 15 ? 2 : Number(value !== 0);
  return { goal: magnitude(goal), rapport: magnitude(rapport), boundary: magnitude(boundary) };
}
