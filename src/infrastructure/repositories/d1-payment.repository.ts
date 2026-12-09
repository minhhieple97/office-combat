import { and, eq, isNotNull, isNull, notExists } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

import type { MatchOwnerKey } from '@/domain/entities/match.entity';
import type { CheckoutOrder, ICheckoutRepository, PaymentSettlement } from '@/domain/ports/payment.repository.port';
import type { AppDatabase } from '@/infrastructure/db/client';
import { paymentOrders } from '@/infrastructure/db/schema';

export class D1PaymentRepository implements ICheckoutRepository {
  constructor(private readonly db: AppDatabase) {}

  async openOrder(order: CheckoutOrder) {
    await this.db.insert(paymentOrders).values(order).onConflictDoNothing();
    const [saved] = await this.db.select({ paidAt: paymentOrders.paidAt }).from(paymentOrders)
      .where(and(eq(paymentOrders.code, order.code), eq(paymentOrders.ownerKey, order.ownerKey),
        eq(paymentOrders.amount, order.amount))).limit(1);
    if (!saved) throw new Error('Checkout order does not match its owner and amount.');
    return saved;
  }

  async settle({ orderCode, eventId, amount, now }: PaymentSettlement): Promise<'paid' | 'duplicate' | 'ignored'> {
    const matchingOrder = and(eq(paymentOrders.code, orderCode), eq(paymentOrders.amount, amount));
    const previous = alias(paymentOrders, 'previous');
    const eventSeen = this.db.select({ code: previous.code }).from(previous).where(eq(previous.providerEventId, eventId));
    const [settled] = await this.db.update(paymentOrders).set({ providerEventId: eventId, paidAt: now })
      .where(and(matchingOrder, isNull(paymentOrders.paidAt), notExists(eventSeen)))
      .returning({ code: paymentOrders.code });
    if (settled) return 'paid';

    const [duplicate] = await this.db.select({ code: paymentOrders.code }).from(paymentOrders)
      .where(and(matchingOrder, eq(paymentOrders.providerEventId, eventId), isNotNull(paymentOrders.paidAt)))
      .limit(1);
    return duplicate ? 'duplicate' : 'ignored';
  }

  async hasAccess(ownerKey: MatchOwnerKey): Promise<boolean> {
    const [order] = await this.db.select({ code: paymentOrders.code }).from(paymentOrders)
      .where(and(eq(paymentOrders.ownerKey, ownerKey), isNotNull(paymentOrders.paidAt))).limit(1);
    return order !== undefined;
  }
}
