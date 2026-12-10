import { z } from 'zod';

const tokenPrefix = 'pressure-v1.';
const challengeTokenSchema = z.string().regex(/^pressure-v1\.(?:0|[1-9]\d?|100)$/);

export function readChallengeTarget(value: unknown): number | undefined {
  const token = challengeTokenSchema.safeParse(value);
  return token.success ? Number(token.data.slice(tokenPrefix.length)) : undefined;
}

export function challengeQuery(score: number): string {
  return `?challenge=${tokenPrefix}${score}`;
}
