import { RateLimitError } from '../../domain/errors/domain-errors';
import type { IRateLimitStore } from '../../domain/ports/rate-limit.store.port';

export class RateLimiterService {
  constructor(
    private readonly store: IRateLimitStore,
    private readonly limit: number,
    private readonly windowSeconds: number,
  ) {}

  async check(key: string): Promise<void> {
    const now = Date.now();
    if (await this.store.consume(key, this.limit, this.windowSeconds, now)) return;

    const windowMs = this.windowSeconds * 1000;
    const retryAfterSeconds = Math.ceil((windowMs - now % windowMs) / 1000);
    throw new RateLimitError(retryAfterSeconds);
  }
}
