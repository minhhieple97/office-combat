import { expect, test } from 'vitest';
import { ArenaStateMachine } from '@/domain/engine/arena-state-machine';
import { evidenceHearing, startEvidence } from '@/domain/engine/evidence-rules';
import { challengeScore } from '@/domain/engine/pressure-rules';
import { playbookEvidence, type EvidenceId } from '@/domain/entities/evidence.entity';
import type { MatchSession } from '@/domain/entities/match.entity';
import { cardStyles, type CardStyle } from '@/domain/entities/scenario.entity';
import { creditStealer } from '../../scripts/seed-data/credit-stealer';
import { lateNightPing } from '../../scripts/seed-data/late-night-ping';
import { salaryFreeze } from '../../scripts/seed-data/salary-freeze';
import { makeMatch, makeScenario } from './scenario.fixture';

test('an exhibit can only be filed after the opening, once, and from the original loadout', () => {
  const scenario = makeScenario();
  const first = ArenaStateMachine.cardForTurn(scenario, makeMatch(), 'card-0-tactical');
  const opening = makeMatch({ ruleset: 'evidence-v1', evidence: startEvidence(['late-night-ping']) });
  expect(() => ArenaStateMachine.play(scenario, makeMatch(), first, 200, 'notes')).toThrow(/no longer available/);
  expect(() => ArenaStateMachine.play(scenario, opening, first, 200, 'notes')).toThrow(/no longer available/);
  const second = ArenaStateMachine.play(scenario, opening, first, 200);
  if (second.status !== 'in_progress') throw new Error('Expected a hearing.');
  const soft = ArenaStateMachine.cardForTurn(scenario, second, 'card-1-soft');
  expect(() => ArenaStateMachine.play(scenario, second, soft, 200, 'revision')).toThrow(/no longer available/);
  expect(evidenceHearing(scenario.category, second.evidence, 1)).toMatchObject({ focus: 'boundary', penalty: 13, filed: null });
  const next = ArenaStateMachine.play(scenario, second, soft, 200, 'timestamp');
  if (next.status !== 'in_progress') throw new Error('Expected the final round.');
  expect(next.evidence?.filed).toEqual({ id: 'timestamp', turnIndex: 1 });
  expect(evidenceHearing(scenario.category, next.evidence, 2)?.options).toEqual([]);
  const final = ArenaStateMachine.cardForTurn(scenario, next, 'card-2-tactical');
  expect(() => ArenaStateMachine.play(scenario, next, final, 200, 'notes')).toThrow(/no longer available/);
});

test.each([
  { story: lateNightPing, exhibit: playbookEvidence['late-night-ping'], unassisted: 66, starter: 75, specialist: 77 },
  { story: creditStealer, exhibit: playbookEvidence['credit-stealer'], unassisted: 58, starter: 62, specialist: 75 },
  { story: salaryFreeze, exhibit: playbookEvidence['salary-freeze'], unassisted: 62, starter: 71, specialist: 73 },
])('$story.scenario.slug gives the matching playbook its own best lines', ({ story, exhibit, unassisted, starter, specialist }) => {
  const { category, slug } = story.scenario;
  const scenario = makeScenario({ category });
  const seeded = { ...scenario, cards: scenario.cards.map((card) => {
    const [goal, rapport, boundary] = story.rounds[card.turnIndex]!.cards[card.style].delta;
    return { ...card, delta: { goal, rapport, boundary } };
  }) };
  const evidence = startEvidence([...Object.keys(playbookEvidence), 'unknown', slug]);
  expect(evidence.available).toEqual(['notes', 'timestamp', 'revision', 'appointment']);
  const allLines = cardStyles.flatMap((first) => cardStyles.flatMap((second) =>
    cardStyles.map((third) => [first, second, third])));
  function score(styles: readonly CardStyle[], fileAt?: number, id?: EvidenceId) {
    let match: MatchSession = makeMatch({ ruleset: 'evidence-v1', evidence });
    for (const [index, style] of styles.entries()) {
      if (match.status === 'completed') break;
      const card = ArenaStateMachine.cardForTurn(seeded, match, `card-${index}-${style}`);
      const exhibit = index === fileAt ? id : undefined;
      const preview = ArenaStateMachine.project(seeded, match, card, exhibit);
      match = ArenaStateMachine.play(seeded, match, card, 200, exhibit);
      expect(match.stats).toEqual(preview);
    }
    return challengeScore(match.stats);
  }
  const best = (id: EvidenceId) => Math.max(...allLines.flatMap((line) => [score(line, 1, id), score(line, 2, id)]));
  expect(allLines).toHaveLength(27);
  expect(Math.max(...allLines.map((line) => score(line)))).toBe(unassisted);
  expect(best('notes')).toBe(starter);
  expect(best(exhibit)).toBe(specialist);
  expect(evidence.available.filter((id) => id !== exhibit).every((id) => best(id) < specialist)).toBe(true);
});
