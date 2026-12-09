import type { ActiveMatch, MatchOwnerKey, MatchSession } from '../entities/match.entity';

export interface IMatchRepository {
  get(id: string, ownerKey: MatchOwnerKey): Promise<MatchSession | null>;
  create(match: ActiveMatch): Promise<void>;
  commitTurn(next: MatchSession, expectedTurnIndex: number): Promise<boolean>;
  markXray(id: string, ownerKey: MatchOwnerKey, expectedTurnIndex: number): Promise<boolean>;
}
