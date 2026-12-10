export const challengeTokenPrefix = 'pressure-v1.';

export function challengeQuery(score: number): string {
  return `?challenge=${challengeTokenPrefix}${score}`;
}
