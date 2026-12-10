import type { MatchSession } from '../entities/match.entity';
import type { CardStyle, LoadoutActivation, PlotTwist, Scenario } from '../entities/scenario.entity';
import type { SurvivalStats } from '../value-objects/survival-stats.vo';

type ExpansionTurn = Pick<MatchSession, 'ruleset' | 'currentTurnIndex' | 'loadoutPerk'>;

const twistRound = 1;
export const twistBonus = 10;
export const twistPenalty = 6;

export function expansionScene(scenario: Scenario, turn: ExpansionTurn) {
  const inTwistRound = turn.ruleset === 'evidence-v2' && turn.currentTurnIndex === twistRound;
  return {
    twist: inTwistRound ? scenario.twist : undefined,
    witness: turn.currentTurnIndex >= twistRound ? scenario.witness : undefined,
    revealXray: inTwistRound && turn.loadoutPerk === 'read-room',
  };
}

export function applyExpansion(
  delta: SurvivalStats,
  turn: ExpansionTurn,
  style: CardStyle,
  twist?: PlotTwist,
  filedFocus?: keyof SurvivalStats,
): { delta: SurvivalStats; loadoutActivation?: LoadoutActivation } {
  const adjusted = { ...delta };
  if (twist) adjusted[twist.focus] += style === twist.style ? twistBonus : -twistPenalty;
  if (turn.ruleset !== 'evidence-v2') return { delta: adjusted };
  if (turn.loadoutPerk === 'cover' && turn.currentTurnIndex === twistRound && adjusted.rapport < 0) {
    adjusted.rapport += Math.min(8, -adjusted.rapport);
    return { delta: adjusted, loadoutActivation: 'cover' };
  }
  if (turn.loadoutPerk === 'paper-trail' && filedFocus) {
    adjusted[filedFocus] += 5;
    return { delta: adjusted, loadoutActivation: 'paper-trail' };
  }
  return { delta: adjusted };
}
