import { challengeScore } from '../../domain/engine/pressure-rules';
import type { CompletedMatch } from '../../domain/entities/match.entity';
import type { Scenario } from '../../domain/entities/scenario.entity';
import type { CompletedMatchResult } from '../dtos/match.dto';

export class CompleteMatchUseCase {
  execute(match: CompletedMatch, { loot, stampTitles }: Pick<Scenario, 'loot' | 'stampTitles'>): CompletedMatchResult {
    return {
      matchId: match.id,
      stats: match.stats,
      status: match.status,
      endingStampCode: match.endingStampCode,
      ...(stampTitles && { stampTitle: stampTitles[match.endingStampCode] }),
      loot,
      ...(match.ruleset === 'pressure-v1' && { challengeScore: challengeScore(match.stats) }),
      ...(match.evidence && { evidence: { score: challengeScore(match.stats), filed: match.evidence.filed } }),
    };
  }
}
