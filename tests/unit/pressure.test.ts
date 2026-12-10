import { expect, test } from 'vitest';
import { ArenaStateMachine } from '@/domain/engine/arena-state-machine';
import type { MatchSession } from '@/domain/entities/match.entity';
import { cardStyles, type CardStyle } from '@/domain/entities/scenario.entity';
import { creditStealer } from '../../scripts/seed-data/credit-stealer';
import { lateNightPing } from '../../scripts/seed-data/late-night-ping';
import { salaryFreeze } from '../../scripts/seed-data/salary-freeze';
import { makeMatch, makeScenario } from './scenario.fixture';

test.each([
  { story: lateNightPing, repeated: 34, best: 81, winning: ['tactical', 'soft', 'tactical'] },
  { story: creditStealer, repeated: 36, best: 79, winning: ['tactical', 'soft', 'tactical'] },
  { story: salaryFreeze, repeated: 36, best: 78, winning: ['tactical', 'hard', 'tactical'] },
] as const)('$story.scenario.slug rewards a change of approach across all 27 paths', ({ story, repeated, best, winning }) => {
  const scenario = makeScenario();
  const seeded = { ...scenario, cards: scenario.cards.map((card) => {
    const [goal, rapport, boundary] = story.rounds[card.turnIndex]!.cards[card.style].delta;
    return { ...card, delta: { goal, rapport, boundary } };
  }) };
  function score(styles: readonly CardStyle[]) {
    let match: MatchSession = makeMatch({ ruleset: 'pressure-v1' });
    for (const style of styles) {
      if (match.status === 'completed') break;
      const card = ArenaStateMachine.cardForTurn(seeded, match, `card-${match.currentTurnIndex}-${style}`);
      match = ArenaStateMachine.play(seeded, match, card, 200);
    }
    return Math.min(match.stats.goal, match.stats.rapport, match.stats.boundary);
  }
  const routes = cardStyles.flatMap((first) => cardStyles.flatMap((second) =>
    cardStyles.map((third) => score([first, second, third]))));
  expect(routes).toHaveLength(27);
  expect(score(['tactical', 'tactical', 'tactical'])).toBe(repeated);
  expect(score(winning)).toBe(best);
  expect(Math.max(...routes)).toBe(best);
  expect(routes.filter((value) => value >= 70).length).toBeGreaterThan(1);
});
