export interface IRateLimitStore {
  consume(key: string, limit: number, windowSeconds: number, nowMs: number): Promise<boolean>;
}
