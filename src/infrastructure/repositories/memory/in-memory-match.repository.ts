import { endingStamps, type ActiveMatch, type MatchOwnerKey, type MatchSession } from '../../../domain/entities/match.entity';
import type { UnlockedLoot } from '../../../domain/entities/user-progress.entity';
import type { IMatchRepository } from '../../../domain/ports/match.repository.port';

export class InMemoryMatchRepository implements IMatchRepository {
  private readonly matches = new Map<string, MatchSession>();
  private readonly loots = new Map<string, UnlockedLoot>();

  async get(id: string, ownerKey: MatchOwnerKey): Promise<MatchSession | null> {
    const match = this.matches.get(id);
    return match?.ownerKey === ownerKey ? match : null;
  }

  async create(match: ActiveMatch): Promise<void> {
    if (this.matches.has(match.id)) throw new Error('Match already exists.');
    this.matches.set(match.id, match);
  }

  async commitTurn(next: MatchSession, expectedTurnIndex: number): Promise<boolean> {
    const current = this.activeMatch(next.id, next.ownerKey, expectedTurnIndex);
    if (!current) return false;

    this.matches.set(next.id, { ...next, xrayUsedCount: current.xrayUsedCount });
    if (next.status === 'completed') this.unlockLoot(next);
    return true;
  }

  async markXray(id: string, ownerKey: MatchOwnerKey, expectedTurnIndex: number): Promise<boolean> {
    const match = this.activeMatch(id, ownerKey, expectedTurnIndex);
    if (!match) return false;

    this.matches.set(id, { ...match, xrayUsedCount: match.xrayUsedCount + 1 });
    return true;
  }

  getLoot(ownerKey: MatchOwnerKey, scenarioId: string): UnlockedLoot | null {
    return this.loots.get(`${ownerKey}/${scenarioId}`) ?? null;
  }

  private activeMatch(id: string, ownerKey: MatchOwnerKey, expectedTurnIndex: number): ActiveMatch | null {
    const match = this.matches.get(id);
    return match?.ownerKey === ownerKey && match.status === 'in_progress' && match.currentTurnIndex === expectedTurnIndex
      ? match
      : null;
  }

  private unlockLoot({ ownerKey, scenarioId, endingStampCode, completedAt }: Extract<MatchSession, { status: 'completed' }>): void {
    const key = `${ownerKey}/${scenarioId}`;
    const prior = this.loots.get(key);
    if (prior && endingStamps.indexOf(prior.bestStampCode) >= endingStamps.indexOf(endingStampCode)) return;
    this.loots.set(key, {
      ownerKey,
      scenarioId,
      bestStampCode: endingStampCode,
      unlockedAt: prior?.unlockedAt ?? completedAt,
    });
  }
}
