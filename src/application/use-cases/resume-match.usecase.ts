import { ArenaStateMachine } from '../../domain/engine/arena-state-machine';
import { pressureDelta } from '../../domain/engine/pressure-rules';
import type { MatchOwnerKey } from '../../domain/entities/match.entity';
import type { IMatchRepository } from '../../domain/ports/match.repository.port';
import type { IScenarioRepository } from '../../domain/ports/scenario.repository.port';
import type { Locale } from '../../domain/value-objects/locale.vo';
import { applyDelta, clampStats, statChange } from '../../domain/value-objects/survival-stats.vo';
import { activeMatchView, type AudioUrl, type ResumedMatch } from '../dtos/match.dto';
import { CompleteMatchUseCase } from './complete-match.usecase';

export class ResumeMatchUseCase {
  private readonly completeMatch = new CompleteMatchUseCase();

  constructor(
    private readonly scenarios: IScenarioRepository,
    private readonly matches: IMatchRepository,
    private readonly audioUrl: AudioUrl,
  ) {}

  async execute(id: string, scenarioId: string, ownerKey: MatchOwnerKey, locale: Locale): Promise<ResumedMatch | null> {
    const match = await this.matches.get(id, ownerKey);
    if (!match || match.scenarioId !== scenarioId) return null;
    const scenario = await this.scenarios.getById(scenarioId, locale);
    if (!scenario) return null;

    let previous = clampStats(scenario.initialStats);
    const journal = match.history.flatMap((cardId, index) => {
      const card = scenario.cards.find(({ id }) => id === cardId);
      if (!card) return [];
      const readStyle = ArenaStateMachine.readStyle(scenario, { ...match, currentTurnIndex: index });
      const next = applyDelta(previous, pressureDelta(card, readStyle));
      const stats = statChange(previous, next);
      previous = next;
      return [{ index, title: card.shortTitle, stats }];
    });
    if (match.status === 'completed') {
      return { status: 'completed', result: this.completeMatch.execute(match, scenario.loot), journal };
    }
    return { status: 'active', match: await activeMatchView(scenario, match, this.audioUrl), journal };
  }
}
