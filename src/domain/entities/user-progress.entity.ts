import type { EndingStamp, MatchOwnerKey } from './match.entity';

export interface UnlockedLoot {
  readonly ownerKey: MatchOwnerKey;
  readonly scenarioId: string;
  readonly bestStampCode: EndingStamp;
  readonly unlockedAt: number;
}
