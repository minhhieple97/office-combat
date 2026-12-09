import type { SynthesizeLineInput } from '../dtos/voice.dto';
import type { RateLimiterService } from '../services/rate-limiter.service';
import type { VoiceRouterService } from '../services/voice-router.service';

export class SynthesizeLineUseCase {
  constructor(private readonly voiceRouter: VoiceRouterService, private readonly rateLimiter: RateLimiterService) {}

  async execute({ audioMode, ...request }: SynthesizeLineInput, rateKey: string) {
    await this.rateLimiter.check(rateKey);
    return this.voiceRouter.synthesize(request, audioMode);
  }
}
