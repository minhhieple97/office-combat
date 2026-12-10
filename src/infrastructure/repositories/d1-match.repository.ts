import { and, desc, eq, isNotNull, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';

import { evidenceIds, type EvidenceState } from '@/domain/entities/evidence.entity';
import { endingStamps, type ActiveMatch, type MatchOwnerKey, type MatchSession } from '@/domain/entities/match.entity';
import type { IProgressRepository } from '@/domain/ports/progress.repository.port';
import type { IMatchRepository } from '@/domain/ports/match.repository.port';
import type { Locale } from '@/domain/value-objects/locale.vo';
import type { AppDatabase } from '@/infrastructure/db/client';
import { matchSessions, scenarios, scenarioTranslations, userUnlockedLoots } from '@/infrastructure/db/schema';

const historySchema = z.array(z.string());
const endingStampSchema = z.enum(endingStamps);
const evidenceSchema = z.object({
  available: z.array(z.enum(evidenceIds)),
  filed: z.object({ id: z.enum(evidenceIds), turnIndex: z.number().int() }).nullable(),
});

function readEvidence(json: string | null): EvidenceState | null {
  return json === null ? null : evidenceSchema.parse(JSON.parse(json));
}

function toMatch(row: typeof matchSessions.$inferSelect, ownerKey: MatchOwnerKey): MatchSession {
  const history: unknown = JSON.parse(row.historyJson);
  const state = {
    id: row.id,
    ownerKey,
    scenarioId: row.scenarioId,
    locale: row.locale,
    ruleset: row.ruleset,
    evidence: readEvidence(row.evidenceJson),
    ...(row.loadoutPerk && { loadoutPerk: row.loadoutPerk }),
    currentTurnIndex: row.currentTurnIndex,
    stats: { goal: row.goalScore, rapport: row.rapportScore, boundary: row.boundaryScore },
    history: historySchema.parse(history),
    xrayUsedCount: row.xrayUsedCount,
    createdAt: row.createdAt,
  };
  if (row.status === 'in_progress') return { ...state, status: row.status, endingStampCode: null, completedAt: null };
  if (row.completedAt === null) throw new Error('Completed match misses its completion time.');
  return { ...state, status: row.status, endingStampCode: endingStampSchema.parse(row.endingStampCode), completedAt: row.completedAt };
}

function matchOwner(ownerKey: MatchOwnerKey) {
  return ownerKey.startsWith('user:')
    ? eq(matchSessions.userId, ownerKey.slice(5))
    : eq(matchSessions.guestTokenHash, ownerKey.slice(6));
}

function ownedMatch(id: string, ownerKey: MatchOwnerKey) {
  return and(eq(matchSessions.id, id), matchOwner(ownerKey));
}

function activeTurn(id: string, ownerKey: MatchOwnerKey, expectedTurnIndex: number) {
  return and(ownedMatch(id, ownerKey), eq(matchSessions.status, 'in_progress'), eq(matchSessions.currentTurnIndex, expectedTurnIndex));
}

function stampRank(expression: SQL) {
  const ranks = endingStamps.map((stamp, index) => sql`when ${stamp} then ${index}`);
  return sql`case ${expression} ${sql.join(ranks, sql` `)} else -1 end`;
}

export class D1MatchRepository implements IMatchRepository, IProgressRepository {
  constructor(private readonly db: AppDatabase) {}

  async get(id: string, ownerKey: MatchOwnerKey): Promise<MatchSession | null> {
    const [row] = await this.db.select().from(matchSessions).where(ownedMatch(id, ownerKey)).limit(1);
    return row ? toMatch(row, ownerKey) : null;
  }

  async listLoadouts(ownerKey: MatchOwnerKey, locale: Locale) {
    const rows = await this.db.select({ id: scenarios.id, title: scenarioTranslations.lootTitle, perk: scenarios.loadoutPerk })
      .from(userUnlockedLoots)
      .innerJoin(scenarios, eq(scenarios.id, userUnlockedLoots.scenarioId))
      .innerJoin(scenarioTranslations, and(eq(scenarioTranslations.scenarioId, scenarios.id), eq(scenarioTranslations.locale, locale)))
      .where(and(eq(userUnlockedLoots.ownerKey, ownerKey), eq(scenarios.published, true), isNotNull(scenarios.loadoutPerk)))
      .orderBy(scenarios.sortOrder, scenarios.id);
    return rows.flatMap(({ id, title, perk }) => perk ? [{ id, title, perk }] : []);
  }

  async listLoot(ownerKey: MatchOwnerKey) {
    const rows = await this.db.select().from(userUnlockedLoots)
      .where(eq(userUnlockedLoots.ownerKey, ownerKey))
      .orderBy(desc(userUnlockedLoots.unlockedAt), userUnlockedLoots.scenarioId);
    return rows.map((row) => ({ ...row, ownerKey }));
  }

  async listStamps(ownerKey: MatchOwnerKey) {
    const rows = await this.db.selectDistinct({ code: matchSessions.endingStampCode }).from(matchSessions)
      .where(and(matchOwner(ownerKey), isNotNull(matchSessions.endingStampCode)));
    return rows.flatMap(({ code }) => code === null ? [] : [code]);
  }

  async create(match: ActiveMatch): Promise<void> {
    const user = match.ownerKey.startsWith('user:');
    await this.db.insert(matchSessions).values({
      id: match.id,
      userId: user ? match.ownerKey.slice(5) : null,
      guestTokenHash: user ? null : match.ownerKey.slice(6),
      scenarioId: match.scenarioId,
      locale: match.locale,
      ruleset: match.ruleset,
      evidenceJson: match.evidence && JSON.stringify(match.evidence),
      loadoutPerk: match.loadoutPerk ?? null,
      currentTurnIndex: match.currentTurnIndex,
      goalScore: match.stats.goal,
      rapportScore: match.stats.rapport,
      boundaryScore: match.stats.boundary,
      historyJson: JSON.stringify(match.history),
      xrayUsedCount: match.xrayUsedCount,
      createdAt: match.createdAt,
    });
  }

  async commitTurn(next: MatchSession, expectedTurnIndex: number): Promise<boolean> {
    const writeId = next.status === 'completed' ? crypto.randomUUID() : null;
    const update = this.db.update(matchSessions).set({
      currentTurnIndex: next.currentTurnIndex,
      goalScore: next.stats.goal,
      rapportScore: next.stats.rapport,
      boundaryScore: next.stats.boundary,
      historyJson: JSON.stringify(next.history),
      evidenceJson: next.evidence && JSON.stringify(next.evidence),
      status: next.status,
      endingStampCode: next.endingStampCode,
      completedAt: next.completedAt,
      completionWriteId: writeId,
    }).where(activeTurn(next.id, next.ownerKey, expectedTurnIndex)).returning({ id: matchSessions.id });

    if (!writeId) return (await update).length > 0;

    const [updated] = await this.db.batch([update, this.awardLoot(next.id, next.ownerKey, writeId)]);
    return updated.length > 0;
  }

  async markXray(id: string, ownerKey: MatchOwnerKey, expectedTurnIndex: number): Promise<boolean> {
    const updated = await this.db.update(matchSessions)
      .set({ xrayUsedCount: sql`${matchSessions.xrayUsedCount} + 1` })
      .where(activeTurn(id, ownerKey, expectedTurnIndex)).returning({ id: matchSessions.id });
    return updated.length > 0;
  }

  private awardLoot(id: string, ownerKey: MatchOwnerKey, writeId: string) {
    const incomingRank = stampRank(sql`excluded.best_stamp_code`);
    const existingRank = stampRank(sql`${userUnlockedLoots.bestStampCode}`);

    // The completion write ID couples the loot upsert to the winning update in the same batch.
    return this.db.insert(userUnlockedLoots)
      .select(this.db.select({
        ownerKey: sql`${ownerKey}`.as('owner_key'),
        scenarioId: matchSessions.scenarioId,
        bestStampCode: matchSessions.endingStampCode,
        unlockedAt: matchSessions.completedAt,
      }).from(matchSessions).where(and(eq(matchSessions.id, id), eq(matchSessions.completionWriteId, writeId))))
      .onConflictDoUpdate({
        target: [userUnlockedLoots.ownerKey, userUnlockedLoots.scenarioId],
        set: { bestStampCode: sql`excluded.best_stamp_code` },
        setWhere: sql`${incomingRank} > ${existingRank}`,
      });
  }
}
