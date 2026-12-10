import { expect, test } from 'vitest';
import { readChallengeTarget } from '@/application/dtos/challenge.dto';
import { challengeQuery } from '@/application/dtos/challenge-query';
import { compareChallengeScore } from '@/domain/engine/pressure-rules';

test('round trips a versioned public target including zero and the maximum', () => {
  for (const score of [0, 81, 100]) {
    const query = new URLSearchParams(challengeQuery(score));
    expect(readChallengeTarget(query.get('challenge'))).toBe(score);
  }
});

test.each([undefined, ['pressure-v1.81'], 'pressure-v2.81', 'pressure-v1.081', 'pressure-v1.-1', 'pressure-v1.101', 'pressure-v1.8.5'])(
  'ignores invalid public target %j', (value) => expect(readChallengeTarget(value)).toBeUndefined(),
);

test('compares the same score consistently with lower, equal and higher targets', () => {
  expect(compareChallengeScore(81, 80)).toBe('beat');
  expect(compareChallengeScore(81, 81)).toBe('tie');
  expect(compareChallengeScore(81, 82)).toBe('miss');
});
