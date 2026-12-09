import { describe, expect, it } from 'vitest';

import { ArenaStateMachine, isKnockedOut, selectEndingStamp } from '@/domain/engine/arena-state-machine';
import { CardShuffler } from '@/domain/engine/card-shuffler';
import { endingStamps } from '@/domain/entities/match.entity';
import { applyDelta, clampStats } from '@/domain/value-objects/survival-stats.vo';
import { makeMatch, makeScenario } from './scenario.fixture';

describe('arena rules', () => {
  it('clamps all stats and returns new immutable values for a card delta', () => {
    const stats = Object.freeze({ goal: 95, rapport: 15, boundary: 30 });
    expect(applyDelta(stats, { goal: 15, rapport: -40, boundary: 7 })).toEqual({
      goal: 100, rapport: 0, boundary: 37,
    });
    expect(clampStats({ goal: -1, rapport: 101, boundary: 50 })).toEqual({
      goal: 0, rapport: 100, boundary: 50,
    });
    expect(stats).toEqual({ goal: 95, rapport: 15, boundary: 30 });
  });

  it.each([
    [0, 100, 100],
    [100, 0, 100],
    [100, 100, 0],
  ])('ends early with any zero stat (%i, %i, %i)', (goal, rapport, boundary) => {
    expect(isKnockedOut({ goal, rapport, boundary })).toBe(true);
  });

  it.each([
    [70, 70, 70, 'MASTER_NEGOTIATOR'],
    [69, 80, 80, 'SURVIVOR'],
    [80, 69, 80, 'SURVIVOR'],
    [80, 80, 69, 'SURVIVOR'],
    [30, 30, 30, 'SURVIVOR'],
    [80, 80, 29, 'YES_MAN'],
    [80, 29, 80, 'BRIDGE_BURNER'],
    [29, 80, 80, 'EMPTY_HANDED'],
    [0, 0, 0, 'EMPTY_HANDED'],
    [20, 0, 0, 'BRIDGE_BURNER'],
    [20, 20, 0, 'YES_MAN'],
  ])('chooses the stamp for scores %i, %i, %i', (goal, rapport, boundary, stamp) => {
    expect(selectEndingStamp({ goal, rapport, boundary })).toBe(stamp);
  });

  it('has an explicit loot rank for every ending', () => {
    expect(endingStamps).toEqual(['EMPTY_HANDED', 'BRIDGE_BURNER', 'YES_MAN', 'SURVIVOR', 'MASTER_NEGOTIATOR']);
  });

  it('shuffles deterministically without changing or losing cards', () => {
    const cards = Object.freeze(['hard', 'soft', 'tactical']);
    const shuffled = CardShuffler.shuffle(cards, 'id-1:0');
    expect(CardShuffler.shuffle(cards, 'id-1:0')).toEqual(shuffled);
    expect(CardShuffler.shuffle(cards, 'id-5:1')).not.toEqual(shuffled);
    expect([...shuffled].sort()).toEqual([...cards].sort());
    expect(cards).toStrictEqual(['hard', 'soft', 'tactical']);
    expect(CardShuffler.shuffle([], '')).toEqual([]);
  });

  it('uses the style of the last card and rejects an incomplete reaction or hand', () => {
    const scenario = makeScenario();
    const match = makeMatch({ currentTurnIndex: 1, history: ['card-0-soft'] });
    expect(ArenaStateMachine.reaction(scenario, match)).toMatchObject({ triggerStyle: 'soft', turnIndex: 1 });
    expect(() => ArenaStateMachine.reaction(scenario, { ...match, history: ['deleted-card'] }))
      .toThrow('Scenario content is incomplete.');
    expect(() => ArenaStateMachine.reaction({ ...scenario, turns: [] }, match)).toThrow('Scenario content is incomplete.');
    expect(() => ArenaStateMachine.hand({ ...scenario, cards: [] }, match)).toThrow('Scenario content is incomplete.');
  });

  it('continues to a fourth turn when the scenario defines one', () => {
    const scenario = makeScenario();
    const fourthTurnCards = scenario.cards.filter((card) => card.turnIndex === 2)
      .map((card) => ({ ...card, id: card.id.replace('-2-', '-3-'), turnIndex: 3 }));
    const fourTurns = { ...scenario, cards: [...scenario.cards, ...fourthTurnCards] };
    const match = makeMatch({ currentTurnIndex: 2, history: ['card-0-soft', 'card-1-soft'] });
    const card = ArenaStateMachine.cardForTurn(fourTurns, match, 'card-2-tactical');
    expect(ArenaStateMachine.play(fourTurns, match, card, 500)).toMatchObject({
      status: 'in_progress', currentTurnIndex: 3, history: ['card-0-soft', 'card-1-soft', card.id],
    });
  });
});
