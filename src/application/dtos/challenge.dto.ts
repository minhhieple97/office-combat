import { z } from 'zod';
import { ghostTrace, type GhostTrace } from '../../domain/engine/match-replay';
import { cardStyles, type Scenario } from '../../domain/entities/scenario.entity';
import { challengeQuery, challengeTokenPrefix, ghostQuery, ghostStyleCodes, ghostTokenPrefix } from './challenge-query';

const challengeTokenSchema = z.string().startsWith(challengeTokenPrefix)
  .transform((value) => value.slice(challengeTokenPrefix.length))
  .pipe(z.string().regex(/^(?:0|[1-9]\d?|100)$/).transform(Number));

export function readChallengeTarget(value: unknown): number | undefined {
  const token = challengeTokenSchema.safeParse(value);
  return token.success ? token.data : undefined;
}

const ghostTokenSchema = z.string().startsWith(ghostTokenPrefix)
  .transform((value) => value.slice(ghostTokenPrefix.length))
  .pipe(z.string().regex(/^[hst]{1,3}$/));

export type ChallengeView = { target: number; query: string; ghost?: GhostTrace };

export async function readChallenge(value: unknown, loadScenario: () => Promise<Scenario | null>): Promise<ChallengeView | undefined> {
  const target = readChallengeTarget(value);
  if (target !== undefined) return { target, query: challengeQuery(target) };
  const token = ghostTokenSchema.safeParse(value);
  if (!token.success) return undefined;

  const styles = [...token.data].flatMap((code) => cardStyles.filter((style) => ghostStyleCodes[style] === code));
  const scenario = await loadScenario();
  if (!scenario || scenario.isPremium) return undefined;
  const ghost = ghostTrace(scenario, styles);
  return ghost ? { target: ghost.target, query: ghostQuery(styles), ghost } : undefined;
}
