import { challengeScore } from '../../domain/engine/pressure-rules';
import { whatIfRounds } from '../../domain/engine/match-replay';
import type { CompletedMatch } from '../../domain/entities/match.entity';
import type { Scenario } from '../../domain/entities/scenario.entity';
import type { CompletedMatchResult } from '../dtos/match.dto';
import { ghostQuery } from '../dtos/challenge-query';

export class CompleteMatchUseCase {
  execute(match: CompletedMatch, scenario: Scenario): CompletedMatchResult {
    const { loot, stampTitles } = scenario;
    const whatIf = whatIfRounds(scenario, match);
    const pressure = match.ruleset === 'pressure-v1';
    return {
      matchId: match.id,
      stats: match.stats,
      status: match.status,
      endingStampCode: match.endingStampCode,
      ...(stampTitles && { stampTitle: stampTitles[match.endingStampCode] }),
      loot,
      ...(pressure && { challengeScore: challengeScore(match.stats) }),
      ...(pressure && !scenario.isPremium && whatIf && { ghostQuery: ghostQuery(whatIf.map(({ played }) => played.style)) }),
      ...(whatIf && { whatIf, ...(stampTitles && { whatIfStamps: stampTitles }) }),
      ...(match.evidence && { evidence: { score: challengeScore(match.stats), filed: match.evidence.filed } }),
    };
  }
}
