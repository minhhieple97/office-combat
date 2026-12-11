import type { CardStyle } from '../../domain/entities/scenario.entity';

export const challengeTokenPrefix = 'pressure-v1.';
export const ghostTokenPrefix = 'ghost-v1.';

export const ghostStyleCodes = { hard: 'h', soft: 's', tactical: 't' } satisfies Record<CardStyle, string>;

export function challengeQuery(score: number): string {
  return `?challenge=${challengeTokenPrefix}${score}`;
}

export function ghostQuery(styles: readonly CardStyle[]): string {
  return `?challenge=${ghostTokenPrefix}${styles.map((style) => ghostStyleCodes[style]).join('')}`;
}
