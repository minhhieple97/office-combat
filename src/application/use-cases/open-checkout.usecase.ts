import type { MatchOwnerKey } from '@/domain/entities/match.entity';
import { DomainError } from '@/domain/errors/domain-errors';
import type { ICheckoutRepository } from '@/domain/ports/payment.repository.port';
import type { IScenarioRepository } from '@/domain/ports/scenario.repository.port';

export const seasonPrice = 49_000;

export interface CheckoutSettings {
  bank: string;
  account: string;
}

export type CheckoutView = { status: 'paid' } | {
  status: 'pending';
  code: string;
  amount: number;
  qrUrl: string;
};

export class OpenCheckoutUseCase {
  constructor(
    private readonly payments: ICheckoutRepository,
    private readonly scenarios: Pick<IScenarioRepository, 'list'>,
    private readonly settings?: CheckoutSettings,
  ) {}

  async execute(ownerKey: MatchOwnerKey): Promise<CheckoutView> {
    if (await this.payments.hasAccess(ownerKey)) return { status: 'paid' };
    if (!this.settings || !(await this.scenarios.list('vi', 'all')).some(({ isPremium }) => isPremium)) {
      throw new DomainError('PAYMENT_DISABLED', 'Checkout is unavailable.', 503);
    }

    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`season-one:${ownerKey}`));
    const suffix = Array.from(new Uint8Array(bytes, 0, 10), (value) => value.toString(16).padStart(2, '0')).join('');
    const code = `CSTC${suffix.toUpperCase()}`;
    const { paidAt } = await this.payments.openOrder({ code, ownerKey, amount: seasonPrice });
    if (paidAt !== null) return { status: 'paid' };

    const url = new URL('https://vietqr.app/img');
    url.search = new URLSearchParams({
      bank: this.settings.bank, acc: this.settings.account, amount: String(seasonPrice), des: code,
    }).toString();
    return { status: 'pending', code, amount: seasonPrice, qrUrl: url.toString() };
  }
}
