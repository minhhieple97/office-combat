import type { IPaymentRepository } from '../../domain/ports/payment.repository.port';
import type { PaymentEvent } from '../dtos/payment.dto';

export class SettlePaymentUseCase {
  constructor(private readonly payments: IPaymentRepository, private readonly receivingAccount: string) {}

  async execute({ accountNumber, code, id, transferType, transferAmount }: PaymentEvent) {
    if (transferType !== 'in' || !code || accountNumber !== this.receivingAccount) return 'ignored';
    return this.payments.settle({
      orderCode: code,
      eventId: String(id),
      amount: transferAmount,
      now: Date.now(),
    });
  }
}
