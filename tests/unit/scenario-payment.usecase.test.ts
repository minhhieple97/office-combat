import { describe, expect, it, vi } from 'vitest';

import { matchIdSchema, playCardSchema, startMatchSchema, xraySchema } from '@/application/dtos/match.dto';
import { paymentEventSchema } from '@/application/dtos/payment.dto';
import { listScenariosSchema } from '@/application/dtos/scenario.dto';
import { ListScenariosUseCase } from '@/application/use-cases/list-scenarios.usecase';
import { SettlePaymentUseCase } from '@/application/use-cases/settle-payment.usecase';
import { FeatureNotEnabledError } from '@/domain/errors/domain-errors';
import type { ICacheService } from '@/domain/ports/cache.service.port';
import { InMemoryScenarioRepository } from '@/infrastructure/repositories/memory/in-memory-scenario.repository';
import { makeScenario } from './scenario.fixture';

describe('scenario list', () => {
  it('uses the locale/category cache key, writes the public listing for five minutes, then reuses it', async () => {
    const scenarios = new InMemoryScenarioRepository([makeScenario(), makeScenario({ locale: 'en', title: 'Late-night ping' })]);
    const rows = await scenarios.list('en', 'boss');
    const cache = {
      get: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(rows),
      put: vi.fn().mockResolvedValue(undefined),
    } satisfies ICacheService;
    const useCase = new ListScenariosUseCase(scenarios, cache);
    const query = { locale: 'en', category: 'boss' } as const;
    const first = await useCase.execute(query);
    expect(first).toMatchObject([{ title: 'Late-night ping' }]);
    expect(first.at(0)).not.toHaveProperty('turns');
    await expect(useCase.execute(query)).resolves.toBe(rows);
    expect(cache.get).toHaveBeenCalledWith('scenarios:v2:en:boss');
    expect(cache.put).toHaveBeenCalledOnce();
    expect(cache.put).toHaveBeenCalledWith('scenarios:v2:en:boss', rows, 300);
  });

  it('can still query D1 via its port on KV outages', async () => {
    const scenarios = new InMemoryScenarioRepository([makeScenario()]);
    const failingCache: ICacheService = {
      get: async () => { throw new Error('KV unavailable'); },
      put: async () => { throw new Error('KV unavailable'); },
    };
    const useCase = new ListScenariosUseCase(scenarios, failingCache);
    await expect(useCase.execute({ locale: 'vi', category: 'all' })).resolves.toHaveLength(1);
    await expect(useCase.execute({ locale: 'vi', category: 'salary' })).resolves.toEqual([]);
  });
});

describe('payment settlement', () => {
  const payment = { id: 12, accountNumber: '0123456789', code: 'ORDER1', transferType: 'in', transferAmount: 49_000 } as const;

  it('settles only an incoming transfer tied to an order and returns the repository verdict', async () => {
    const payments = {
      hasAccess: vi.fn(async () => false),
      settle: vi.fn().mockResolvedValueOnce('paid').mockResolvedValueOnce('duplicate'),
    };
    const useCase = new SettlePaymentUseCase(payments, payment.accountNumber);
    await expect(useCase.execute(payment)).resolves.toBe('paid');
    await expect(useCase.execute(payment)).resolves.toBe('duplicate');
    await expect(useCase.execute({ ...payment, transferType: 'out' })).resolves.toBe('ignored');
    await expect(useCase.execute({ ...payment, code: null })).resolves.toBe('ignored');
    await expect(useCase.execute({ ...payment, code: '' })).resolves.toBe('ignored');
    await expect(useCase.execute({ ...payment, accountNumber: '0000000000' })).resolves.toBe('ignored');
    expect(payments.settle).toHaveBeenCalledTimes(2);
    expect(payments.settle).toHaveBeenCalledWith({
      eventId: '12', orderCode: 'ORDER1', amount: 49_000, now: expect.any(Number),
    });
  });

  it('rejects invalid event fields', () => {
    expect(paymentEventSchema.safeParse(payment).success).toBe(true);
    expect(paymentEventSchema.safeParse({ ...payment, id: Number.MAX_SAFE_INTEGER + 1 }).success).toBe(false);
    expect(paymentEventSchema.safeParse({ ...payment, transferAmount: 1.25 }).success).toBe(false);
    expect(paymentEventSchema.safeParse({ ...payment, transferType: 'transfer' }).success).toBe(false);
  });
});

describe('scenario and match request boundaries', () => {
  it('uses Vietnamese defaults and accepts stable locale-neutral content IDs', () => {
    expect(listScenariosSchema.parse({})).toEqual({ locale: 'vi', category: 'all' });
    expect(startMatchSchema.parse({ scenarioId: 'late-night-ping' })).toEqual({ scenarioId: 'late-night-ping', locale: 'vi' });
    expect(playCardSchema.parse({ turnIndex: 3, cardId: 'id-card_1' })).toEqual({ turnIndex: 3, cardId: 'id-card_1' });
    expect(xraySchema.parse({})).toEqual({});
    expect(matchIdSchema.safeParse(crypto.randomUUID()).success).toBe(true);
  });

  it('rejects wrong locale, malformed IDs, and a turn outside the four-turn model', () => {
    expect(listScenariosSchema.safeParse({ locale: 'th' }).success).toBe(false);
    expect(startMatchSchema.safeParse({ scenarioId: '../path' }).success).toBe(false);
    expect(playCardSchema.safeParse({ turnIndex: 4, cardId: 'id-card_1' }).success).toBe(false);
    expect(matchIdSchema.safeParse('not-an-id').success).toBe(false);
  });

  it('uses the public 503 code for optional features that are disabled', () => {
    expect(new FeatureNotEnabledError()).toMatchObject({ code: 'FEATURE_NOT_ENABLED', status: 503 });
  });
});
