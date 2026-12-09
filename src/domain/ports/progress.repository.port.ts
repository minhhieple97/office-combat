import type { EndingStamp, MatchOwnerKey } from '../entities/match.entity';
import type { UnlockedLoot } from '../entities/user-progress.entity';

export interface IProgressRepository {
  listLoot(ownerKey: MatchOwnerKey): Promise<UnlockedLoot[]>;
  listStamps(ownerKey: MatchOwnerKey): Promise<EndingStamp[]>;
}
