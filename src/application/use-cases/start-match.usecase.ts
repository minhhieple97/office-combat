import type { z } from 'zod';
import { startEvidence } from '../../domain/engine/evidence-rules';
import type { ActiveMatch, MatchOwnerKey } from '../../domain/entities/match.entity';
import { DomainError, ScenarioNotFoundError } from '../../domain/errors/domain-errors';
import type { IMatchRepository } from '../../domain/ports/match.repository.port';
import type { IPaymentRepository } from '../../domain/ports/payment.repository.port';
import type { IProgressRepository } from '../../domain/ports/progress.repository.port';
import type { IScenarioRepository } from '../../domain/ports/scenario.repository.port';
import type { ITurnstileVerifier } from '../../domain/ports/turnstile.verifier.port';
import { clampStats } from '../../domain/value-objects/survival-stats.vo';
import { activeMatchView, type AudioUrl, type StartMatchResult, type startMatchSchema } from '../dtos/match.dto';

type StartMatchInput = z.infer<typeof startMatchSchema> & { ownerKey: MatchOwnerKey; ip?: string };

export class StartMatchUseCase {
  constructor(
    private readonly scenarios: IScenarioRepository,
    private readonly matches: IMatchRepository,
    private readonly turnstile: ITurnstileVerifier,
    private readonly payments: IPaymentRepository,
    private readonly audioUrl: AudioUrl,
    private readonly progress: Pick<IProgressRepository, 'listLoot'>,
  ) {}

  async execute({ scenarioId, locale, ruleset = 'classic', turnstileToken, ownerKey, ip }: StartMatchInput): Promise<StartMatchResult> {
    if (!await this.turnstile.verify(turnstileToken, ip)) {
      throw new DomainError('TURNSTILE_FAILED', 'Verification failed.', 403);
    }
    const scenario = await this.scenarios.getById(scenarioId, locale);
    if (!scenario) throw new ScenarioNotFoundError();
    if (scenario.isPremium && !await this.payments.hasAccess(ownerKey)) {
      throw new DomainError('PREMIUM_REQUIRED', 'This scenario requires season access.', 403);
    }

    const match: ActiveMatch = {
      id: crypto.randomUUID(),
      ownerKey,
      scenarioId: scenario.id,
      locale,
      ruleset,
      evidence: ruleset === 'evidence-v1' ? startEvidence((await this.progress.listLoot(ownerKey)).map(({ scenarioId }) => scenarioId)) : null,
      currentTurnIndex: 0,
      stats: clampStats(scenario.initialStats),
      history: [],
      xrayUsedCount: 0,
      status: 'in_progress',
      endingStampCode: null,
      createdAt: Date.now(),
      completedAt: null,
    };
    const result = await activeMatchView(scenario, match, this.audioUrl);
    await this.matches.create(match);
    return result;
  }
}
