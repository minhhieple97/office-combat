import type { FiledEvidence } from '../entities/evidence.entity';
import type { ActiveMatch, CompletedMatch, EndingStamp, MatchSession } from '../entities/match.entity';
import { statKeys, type Card, type CardStyle, type Scenario } from '../entities/scenario.entity';
import { clampStats, statChange, type SurvivalStats } from '../value-objects/survival-stats.vo';
import { ArenaStateMachine } from './arena-state-machine';
import { challengeScore } from './pressure-rules';

type ReplayRules = Pick<MatchSession, 'ruleset' | 'evidence' | 'loadoutPerk'>;

export interface GhostTrace {
  target: number;
  turns: { title: string; score: number }[];
}

export interface WhatIfRound {
  played: Pick<Card, 'id' | 'style' | 'shortTitle'>;
  alternatives: {
    id: string;
    title: string;
    change: SurvivalStats;
    roundsPlayed: number;
    ending: EndingStamp | null;
  }[];
}

export function ghostTrace(scenario: Scenario, styles: readonly CardStyle[]): GhostTrace | null {
  const cards = styles.map((style, index) => scenario.cards.find((card) => card.turnIndex === index && card.style === style));
  if (!cards.every((card) => card !== undefined)) return null;

  const turns: GhostTrace['turns'] = [];
  const match = replay(scenario, opening(scenario, { ruleset: 'pressure-v1', evidence: null }), cards, undefined,
    (card, stats) => turns.push({ title: card.shortTitle, score: challengeScore(stats) }));
  if (match.status !== 'completed' || match.currentTurnIndex !== cards.length) return null;
  return { target: challengeScore(match.stats), turns };
}

export function whatIfRounds(scenario: Scenario, completed: CompletedMatch): WhatIfRound[] | null {
  const cards = completed.history.map((id, index) => scenario.cards.find((card) => card.turnIndex === index && card.id === id));
  if (!cards.every((card) => card !== undefined)) return null;

  const initial = opening(scenario, completed);
  const filed = completed.evidence?.filed;
  const match = replay(scenario, initial, cards, filed);
  if (match.currentTurnIndex !== cards.length || match.endingStampCode !== completed.endingStampCode ||
      statKeys.some((key) => match.stats[key] !== completed.stats[key])) return null;

  return cards.map((played, index) => ({
    played: { id: played.id, style: played.style, shortTitle: played.shortTitle },
    alternatives: scenario.cards.filter((card) => card.turnIndex === index && card.id !== played.id).map((card) => {
      const branch = cards.with(index, card);
      const alternate = replay(scenario, initial, branch, filed);
      return { id: card.id, title: card.shortTitle, change: statChange(completed.stats, alternate.stats),
        roundsPlayed: alternate.currentTurnIndex, ending: alternate.endingStampCode };
    }),
  }));
}

function opening(scenario: Scenario, { ruleset, evidence, loadoutPerk }: ReplayRules): ActiveMatch {
  return {
    id: 'replay', ownerKey: 'guest:replay', scenarioId: scenario.id, locale: scenario.locale, ruleset,
    evidence: evidence && { ...evidence, filed: null }, loadoutPerk, stats: clampStats(scenario.initialStats),
    currentTurnIndex: 0, history: [], xrayUsedCount: 0, createdAt: 0, status: 'in_progress',
    endingStampCode: null, completedAt: null,
  };
}

function replay(scenario: Scenario, initial: ActiveMatch, cards: readonly Card[], filed?: FiledEvidence | null,
  onTurn?: (card: Card, stats: SurvivalStats) => void): MatchSession {
  let match: MatchSession = initial;
  for (const card of cards) {
    if (match.status === 'completed') break;
    const exhibit = filed?.turnIndex === match.currentTurnIndex ? filed.id : undefined;
    match = ArenaStateMachine.play(scenario, match, card, 0, exhibit);
    onTurn?.(card, match.stats);
  }
  return match;
}
