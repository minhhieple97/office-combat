import type { z } from 'zod';
import { startEvidence } from '../../domain/engine/evidence-rules';
import type { ActiveMatch, MatchOwnerKey } from '../../domain/entities/match.entity';
import type { Scenario } from '../../domain/entities/scenario.entity';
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

  async execute({ scenarioId, locale, ruleset = 'classic', loadoutId, turnstileToken, ownerKey, ip }: StartMatchInput): Promise<StartMatchResult> {
    if (!await this.turnstile.verify(turnstileToken, ip)) {
      throw new DomainError('TURNSTILE_FAILED', 'Verification failed.', 403);
    }
    const scenario = await this.scenarios.getById(scenarioId, locale);
    if (!scenario) throw new ScenarioNotFoundError();
    if (scenario.isPremium && !await this.payments.hasAccess(ownerKey)) {
      throw new DomainError('PREMIUM_REQUIRED', 'This scenario requires season access.', 403);
    }
    if (loadoutId && ruleset !== 'evidence-v2') {
      throw new DomainError('INVALID_LOADOUT', 'This ruleset does not allow a loadout.', 400);
    }
    const usesEvidence = ruleset === 'evidence-v1' || ruleset === 'evidence-v2';
    const unlocked = usesEvidence ? (await this.progress.listLoot(ownerKey)).map((item) => item.scenarioId) : [];
    const loadoutPerk = loadoutId && await this.loadoutFor(scenario, loadoutId, unlocked);

    const match: ActiveMatch = {
      id: crypto.randomUUID(),
      ownerKey,
      scenarioId: scenario.id,
      locale,
      ruleset,
      evidence: usesEvidence ? startEvidence(unlocked) : null,
      ...(loadoutPerk && { loadoutPerk }),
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

  private async loadoutFor(scenario: Scenario, loadoutId: string, unlocked: readonly string[]) {
    if (!unlocked.includes(loadoutId)) throw new DomainError('LOADOUT_LOCKED', 'This playbook is locked.', 403);
    const source = loadoutId === scenario.id ? scenario : await this.scenarios.getById(loadoutId, scenario.locale);
    const perk = source?.perk;
    if (perk) {
      return perk;
    }
    throw new DomainError('INVALID_LOADOUT', 'This playbook has no passive effect.', 400);
  }
}
