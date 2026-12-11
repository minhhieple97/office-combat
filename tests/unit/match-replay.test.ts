import { describe, expect, it, vi } from 'vitest';
import { readChallenge } from '@/application/dtos/challenge.dto';
import { CompleteMatchUseCase } from '@/application/use-cases/complete-match.usecase';
import { ArenaStateMachine } from '@/domain/engine/arena-state-machine';
import { startEvidence } from '@/domain/engine/evidence-rules';
import { ghostTrace, whatIfRounds } from '@/domain/engine/match-replay';
import type { ActiveMatch, MatchSession } from '@/domain/entities/match.entity';
import type { Scenario } from '@/domain/entities/scenario.entity';
import { statChange } from '@/domain/value-objects/survival-stats.vo';
import { makeMatch, makeScenario } from './scenario.fixture';

const scenario = makeScenario({
  cards: makeScenario().cards.map((card) => ({ ...card, shortTitle: card.id })),
});

function settle(source: Scenario, initial: ActiveMatch, ids: string[], file = false) {
  let match: MatchSession = initial;
  for (const [index, id] of ids.entries()) {
    if (match.status === 'completed') throw new Error('Unexpected early knockout');
    const card = ArenaStateMachine.cardForTurn(source, match, `card-${index}-${id}`);
    match = ArenaStateMachine.play(source, match, card, 200, file && index === 1 ? 'notes' : undefined);
  }
  if (match.status !== 'completed') throw new Error('Expected a settled match');
  return match;
}

describe('Ghost Duel', () => {
  it('derives the target and scores from complete moves, including a knockout', () => {
    expect(ghostTrace(scenario, ['tactical', 'soft', 'tactical'])).toEqual({
      target: 82, turns: [
        { title: 'card-0-tactical', score: 60 },
        { title: 'card-1-soft', score: 72 },
        { title: 'card-2-tactical', score: 82 },
      ],
    });
    expect(ghostTrace(scenario, ['hard'])).toEqual({ target: 0, turns: [{ title: 'card-0-hard', score: 0 }] });
  });

  it('rejects an unfinished path, an extra move after knockout and a missing card', () => {
    expect(ghostTrace(scenario, ['tactical'])).toBeNull();
    expect(ghostTrace(scenario, ['hard', 'soft'])).toBeNull();
    expect(ghostTrace({ ...scenario, cards: [] }, ['hard'])).toBeNull();
  });

  it('preserves the V4 target and resolves a V5 token only against actual scenario content', async () => {
    const loadScenario = vi.fn(async () => scenario);
    await expect(readChallenge('pressure-v1.81', loadScenario))
      .resolves.toEqual({ target: 81, query: '?challenge=pressure-v1.81' });
    for (const input of ['ghost-v1.', 'ghost-v1.tsts', 'ghost-v1.81', ['ghost-v1.tst'], undefined]) {
      await expect(readChallenge(input, loadScenario)).resolves.toBeUndefined();
    }
    expect(loadScenario).not.toHaveBeenCalled();
    await expect(readChallenge('ghost-v1.tst', loadScenario)).resolves.toMatchObject({
      target: 82, query: '?challenge=ghost-v1.tst', ghost: { target: 82 },
    });
    await expect(readChallenge('ghost-v1.t', loadScenario)).resolves.toBeUndefined();
    await expect(readChallenge('ghost-v1.tst', async () => null)).resolves.toBeUndefined();
  });

  it('keeps premium replies private and lets an owner share only their score', async () => {
    const premium = { ...scenario, isPremium: true };
    await expect(readChallenge('ghost-v1.tst', async () => premium)).resolves.toBeUndefined();
    const completed = settle(premium, makeMatch({ ruleset: 'pressure-v1' }), ['tactical', 'soft', 'tactical']);
    const result = new CompleteMatchUseCase().execute(completed, premium);
    expect(result).toMatchObject({ challengeScore: 82, whatIf: expect.any(Array) });
    expect(result).not.toHaveProperty('ghostQuery');
  });
});

describe('Mổ Xẻ Giá Như', () => {
  it('changes one reply, preserving the evidence round, twist, and loadout', () => {
    const source: Scenario = { ...scenario, twist: { focus: 'rapport', style: 'soft' } };
    const initial = makeMatch({ ruleset: 'evidence-v2', evidence: startEvidence([]), loadoutPerk: 'paper-trail' });
    const completed = settle(source, initial, ['tactical', 'tactical', 'soft'], true);
    const alternate = settle(source, initial, ['tactical', 'soft', 'soft'], true);
    const persisted = structuredClone(completed);
    const rounds = whatIfRounds(source, completed);
    expect(rounds).toHaveLength(3);
    expect(rounds?.[1]?.alternatives).toContainEqual({
      id: 'card-1-soft', title: 'card-1-soft', change: statChange(completed.stats, alternate.stats),
      roundsPlayed: alternate.currentTurnIndex, ending: alternate.endingStampCode,
    });
    expect(rounds?.[0]?.alternatives[0]).toMatchObject({ id: 'card-0-hard', roundsPlayed: 1, ending: 'BRIDGE_BURNER' });
    expect(completed).toEqual(persisted);
  });

  it('stops at the last recorded reply when the alternate survives an early knockout', () => {
    const completed = settle(scenario, makeMatch(), ['hard']);
    expect(whatIfRounds(scenario, completed)).toEqual([{
      played: { id: 'card-0-hard', shortTitle: 'card-0-hard', style: 'hard' },
      alternatives: [
        { id: 'card-0-soft', title: 'card-0-soft', change: { goal: -25, rapport: 62, boundary: -35 }, roundsPlayed: 1, ending: null },
        { id: 'card-0-tactical', title: 'card-0-tactical', change: { goal: -20, rapport: 60, boundary: -5 }, roundsPlayed: 1, ending: null },
      ],
    }]);
  });

  it('omits the optional analysis when current content cannot reproduce a stored result', () => {
    const completed = settle(scenario, makeMatch(), ['hard']);
    expect(whatIfRounds(scenario, { ...completed, history: ['removed-card'] })).toBeNull();
    expect(whatIfRounds(scenario, { ...completed, history: [...completed.history, 'card-1-tactical'] })).toBeNull();
    expect(whatIfRounds(scenario, { ...completed, endingStampCode: 'YES_MAN' })).toBeNull();
    expect(whatIfRounds(scenario, { ...completed, stats: { goal: 23, rapport: 0, boundary: 32 } })).toBeNull();
  });
});
