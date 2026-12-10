import type { ActiveMatch, EndingStamp, MatchSession } from '../entities/match.entity';
import type { EvidenceId } from '../entities/evidence.entity';
import type { Card, CardStyle, Scenario, ScenarioTurn, TriggerStyle } from '../entities/scenario.entity';
import { DomainError, InvalidTurnError } from '../errors/domain-errors';
import { applyDelta, type SurvivalStats } from '../value-objects/survival-stats.vo';
import { pressureDelta } from './pressure-rules';
import { CardShuffler } from './card-shuffler';
import { evidenceHearing, evidenceTrade } from './evidence-rules';
import { applyExpansion, expansionScene } from './expansion-rules';

type TurnContext = Pick<MatchSession, 'ruleset' | 'currentTurnIndex' | 'history' | 'stats' | 'evidence' | 'loadoutPerk'>;

export class ArenaStateMachine {
  static cardForTurn(scenario: Scenario, match: ActiveMatch, cardId: string): Card {
    const card = scenario.cards.find(
      (candidate) => candidate.turnIndex === match.currentTurnIndex && candidate.id === cardId,
    );
    if (!card) throw new InvalidTurnError();
    return card;
  }

  static reaction(scenario: Scenario, match: ActiveMatch): ScenarioTurn {
    const triggerStyle = previousStyle(scenario, match);
    const turn = scenario.turns.find(
      (reaction) => reaction.turnIndex === match.currentTurnIndex && reaction.triggerStyle === triggerStyle,
    );
    if (!turn) throw invalidScenario();
    return turn;
  }

  static hand(scenario: Scenario, match: ActiveMatch): Card[] {
    const cards = scenario.cards
      .filter((card) => card.turnIndex === match.currentTurnIndex)
      .sort((left, right) => left.id.localeCompare(right.id, 'en'));
    if (cards.length !== 3) throw invalidScenario();
    return CardShuffler.shuffle(cards, `${match.id}:${match.currentTurnIndex}`);
  }

  static readStyle(scenario: Scenario, match: Pick<MatchSession, 'ruleset' | 'currentTurnIndex' | 'history'>): CardStyle | null {
    if (match.ruleset === 'classic') return null;
    const style = previousStyle(scenario, match);
    return style === 'initial' ? null : style;
  }

  static project(scenario: Scenario, match: TurnContext, card: Card, evidenceId?: EvidenceId): SurvivalStats {
    return this.projectTurn(scenario, match, card, evidenceId).stats;
  }

  static projectTurn(scenario: Scenario, match: TurnContext, card: Card, evidenceId?: EvidenceId) {
    const delta = pressureDelta(card, this.readStyle(scenario, match));
    const hearing = evidenceHearing(scenario.category, match.evidence, match.currentTurnIndex);
    const combined = { ...delta };
    if (hearing) {
      const { focus, penalty } = hearing;
      if (evidenceId) {
        const trade = evidenceTrade(evidenceId, focus);
        combined.goal += trade.goal;
        combined.rapport += trade.rapport;
        combined.boundary += trade.boundary;
      }
      combined[focus] -= penalty;
    }
    const { twist } = expansionScene(scenario, match);
    const expansion = applyExpansion(combined, match, card.style, twist, evidenceId ? hearing?.focus : undefined);
    return { stats: applyDelta(match.stats, expansion.delta), loadoutActivation: expansion.loadoutActivation };
  }

  static play(scenario: Scenario, match: ActiveMatch, card: Card, now: number, evidenceId?: EvidenceId): MatchSession {
    return this.cast(scenario, match, card, now, evidenceId).match;
  }

  static cast(scenario: Scenario, match: ActiveMatch, card: Card, now: number, evidenceId?: EvidenceId) {
    let { evidence } = match;
    if (evidenceId) {
      if (!evidence || match.currentTurnIndex === 0 || evidence.filed || !evidence.available.includes(evidenceId)) {
        throw new InvalidTurnError();
      }
      evidence = { ...evidence, filed: { id: evidenceId, turnIndex: match.currentTurnIndex } };
    }
    const { stats, loadoutActivation } = this.projectTurn(scenario, match, card, evidenceId);
    const currentTurnIndex = match.currentTurnIndex + 1;
    const next = { ...match, stats, currentTurnIndex, evidence, history: [...match.history, card.id] };
    const result: MatchSession = isKnockedOut(stats) || !scenario.cards.some((candidate) => candidate.turnIndex === currentTurnIndex)
      ? { ...next, status: 'completed', endingStampCode: selectEndingStamp(stats), completedAt: now }
      : next;
    return { match: result, loadoutActivation };
  }
}

function previousStyle(scenario: Scenario, { currentTurnIndex, history }: Pick<MatchSession, 'currentTurnIndex' | 'history'>): TriggerStyle {
  if (currentTurnIndex === 0) return 'initial';
  const card = scenario.cards.find(({ id }) => id === history[currentTurnIndex - 1]);
  if (!card) throw invalidScenario();
  return card.style;
}

function invalidScenario(): DomainError {
  return new DomainError('INVALID_SCENARIO_CONTENT', 'Scenario content is incomplete.', 500);
}

export function isKnockedOut({ goal, rapport, boundary }: SurvivalStats): boolean {
  return goal === 0 || rapport === 0 || boundary === 0;
}

export function selectEndingStamp({ goal, rapport, boundary }: SurvivalStats): EndingStamp {
  if (goal === 0) return 'EMPTY_HANDED';
  if (rapport === 0) return 'BRIDGE_BURNER';
  if (boundary === 0) return 'YES_MAN';
  if (goal >= 70 && rapport >= 70 && boundary >= 70) return 'MASTER_NEGOTIATOR';
  if (goal < 30) return 'EMPTY_HANDED';
  if (rapport < 30) return 'BRIDGE_BURNER';
  if (boundary < 30) return 'YES_MAN';
  return 'SURVIVOR';
}
