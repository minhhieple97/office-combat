import { ArenaStateMachine } from '../../domain/engine/arena-state-machine';
import type { MatchOwnerKey } from '../../domain/entities/match.entity';
import { InvalidTurnError, MatchNotFoundError, ScenarioNotFoundError } from '../../domain/errors/domain-errors';
import type { IMatchRepository } from '../../domain/ports/match.repository.port';
import type { IScenarioRepository } from '../../domain/ports/scenario.repository.port';
import type { Locale } from '../../domain/value-objects/locale.vo';

interface XrayInput {
  id: string;
  ownerKey: MatchOwnerKey;
  turnIndex?: number;
  locale?: Locale;
}

export class RevealXrayUseCase {
  constructor(private readonly scenarios: IScenarioRepository, private readonly matches: IMatchRepository) {}

  async execute({ id, ownerKey, turnIndex, locale }: XrayInput): Promise<{ xrayThought: string }> {
    const match = await this.matches.get(id, ownerKey);
    if (!match) throw new MatchNotFoundError();
    if (match.status !== 'in_progress' || (turnIndex !== undefined && turnIndex !== match.currentTurnIndex)) {
      throw new InvalidTurnError();
    }

    const scenario = await this.scenarios.getById(match.scenarioId, locale ?? match.locale);
    if (!scenario) throw new ScenarioNotFoundError();

    const { xrayThought } = ArenaStateMachine.reaction(scenario, match);
    if (!await this.matches.markXray(id, ownerKey, match.currentTurnIndex)) throw new InvalidTurnError();
    return { xrayThought };
  }
}
