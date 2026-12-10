import { z } from 'zod';
import { challengeTokenPrefix } from './challenge-query';

const challengeTokenSchema = z.string().startsWith(challengeTokenPrefix)
  .transform((value) => value.slice(challengeTokenPrefix.length))
  .pipe(z.string().regex(/^(?:0|[1-9]\d?|100)$/).transform(Number));

export function readChallengeTarget(value: unknown): number | undefined {
  const token = challengeTokenSchema.safeParse(value);
  return token.success ? token.data : undefined;
}
