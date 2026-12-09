import type { MatchOwnerKey } from '../entities/match.entity';

export interface PaymentSettlement {
  orderCode: string;
  eventId: string;
  amount: number;
  now: number;
}

export interface IPaymentRepository {
  settle(input: PaymentSettlement): Promise<'paid' | 'duplicate' | 'ignored'>;
  hasAccess(ownerKey: MatchOwnerKey): Promise<boolean>;
}
