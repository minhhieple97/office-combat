import { FeatureNotEnabledError } from '@/domain/errors/domain-errors';
import type { ILLMProvider } from '@/domain/ports/llm.provider.port';

export class NoopMockLLMProvider implements ILLMProvider {
  readonly providerName = 'none';

  isAvailable(): boolean {
    return false;
  }

  async generateScenarioDraft(): Promise<never> {
    throw new FeatureNotEnabledError();
  }

  async critiqueCustomReply(): Promise<never> {
    throw new FeatureNotEnabledError();
  }
}
