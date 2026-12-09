import type { ICacheService } from '@/domain/ports/cache.service.port';

export class KVCacheService implements ICacheService {
  constructor(private readonly namespace: KVNamespace) {}

  get<T>(key: string): Promise<T | null> {
    return this.namespace.get<T>(key, 'json');
  }

  async put<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    await this.namespace.put(key, JSON.stringify(value), { expirationTtl: ttlSeconds });
  }
}
