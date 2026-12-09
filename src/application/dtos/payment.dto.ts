import { z } from 'zod';

export const paymentEventSchema = z.object({
  id: z.number().int().positive(),
  accountNumber: z.string().min(1).max(34),
  code: z.string().max(120).nullable(),
  transferType: z.enum(['in', 'out']),
  transferAmount: z.number().int().positive(),
});

export type PaymentEvent = z.infer<typeof paymentEventSchema>;
