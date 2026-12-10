import type { z } from 'zod';
import { ArenaStateMachine } from '../../domain/engine/arena-state-machine';
import type { MatchOwnerKey } from '../../domain/entities/match.entity';
import { InvalidTurnError, MatchNotFoundError, ScenarioNotFoundError } from '../../domain/errors/domain-errors';
import type { IMatchRepository } from '../../domain/ports/match.repository.port';
import type { IScenarioRepository } from '../../domain/ports/scenario.repository.port';
import { turnView, type AudioUrl, type PlayCardResult, type playCardSchema } from '../dtos/match.dto';
import { CompleteMatchUseCase } from './complete-match.usecase';

type PlayCardInput = z.infer<typeof playCardSchema> & { id: string; ownerKey: MatchOwnerKey };

export class PlayCardUseCase {
  private readonly completeMatch = new CompleteMatchUseCase();

  constructor(
    private readonly scenarios: IScenarioRepository,
    private readonly matches: IMatchRepository,
    private readonly audioUrl: AudioUrl,
  ) {}

  async execute({ id, ownerKey, cardId, turnIndex, locale, evidenceId }: PlayCardInput): Promise<PlayCardResult> {
    const match = await this.matches.get(id, ownerKey);
    if (!match) throw new MatchNotFoundError();
    if (match.status !== 'in_progress' || turnIndex !== match.currentTurnIndex) throw new InvalidTurnError();

    const scenario = await this.scenarios.getById(match.scenarioId, locale ?? match.locale);
    if (!scenario) throw new ScenarioNotFoundError();

    const card = ArenaStateMachine.cardForTurn(scenario, match, cardId);
    const { match: next, loadoutActivation } = ArenaStateMachine.cast(scenario, match, card, Date.now(), evidenceId);
    const result: PlayCardResult = next.status === 'completed'
      ? this.completeMatch.execute(next, scenario)
      : { matchId: id, stats: next.stats, status: next.status, turn: await turnView(scenario, next, this.audioUrl) };

    if (!await this.matches.commitTurn(next, turnIndex)) throw new InvalidTurnError();
    return { ...result, ...(loadoutActivation && { loadoutActivation }) };
  }
}
