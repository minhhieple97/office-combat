import { sql } from 'drizzle-orm';

import type { ICacheService } from '@/domain/ports/cache.service.port';
import type { IRateLimitStore } from '@/domain/ports/rate-limit.store.port';
import type { AppDatabase } from '@/infrastructure/db/client';
import { rateLimitWindows } from '@/infrastructure/db/schema';

export class D1RateLimitStore implements IRateLimitStore {
  constructor(private readonly db: AppDatabase, private readonly cache: ICacheService) {}

  async consume(key: string, limit: number, windowSeconds: number, nowMs: number): Promise<boolean> {
    const windowMs = windowSeconds * 1_000;
    const windowStart = Math.floor(nowMs / windowMs) * windowMs;
    const denialKey = `rate-denied:${key}:${limit}:${windowSeconds}:${windowStart}`;
    if (await this.cache.get<boolean>(denialKey).catch(() => null)) return false;

    const [accepted] = await this.db.insert(rateLimitWindows)
      .values({ key, windowStart, count: 1 })
      .onConflictDoUpdate({
        target: rateLimitWindows.key,
        set: {
          windowStart,
          count: sql`case when ${rateLimitWindows.windowStart} < ${windowStart} then 1 else ${rateLimitWindows.count} + 1 end`,
        },
        setWhere: sql`
          ${rateLimitWindows.windowStart} < ${windowStart}
          or (${rateLimitWindows.windowStart} = ${windowStart} and ${rateLimitWindows.count} < ${limit})
        `,
      }).returning({ count: rateLimitWindows.count });
    if (accepted) return true;

    // D1 owns admission. KV failure or propagation lag can only cause an extra D1 check.
    await this.cache.put(denialKey, true, Math.max(60, windowSeconds)).catch(() => undefined);
    return false;
  }
}
