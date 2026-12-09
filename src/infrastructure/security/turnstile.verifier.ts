import { z } from 'zod';

import type { ITurnstileVerifier } from '@/domain/ports/turnstile.verifier.port';

const siteverifyResponse = z.object({ success: z.boolean() });

export class TurnstileVerifier implements ITurnstileVerifier {
  constructor(private readonly secret?: string, private readonly allowLocal = false) {}

  async verify(token?: string, ip?: string): Promise<boolean> {
    if (!this.secret) return this.allowLocal;
    if (!token) return false;

    const body = new URLSearchParams({ secret: this.secret, response: token });
    if (ip) body.set('remoteip', ip);

    try {
      const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(5_000),
      });
      if (!response.ok) return false;
      const payload: unknown = await response.json();
      return siteverifyResponse.safeParse(payload).data?.success === true;
    } catch {
      return false;
    }
  }
}
