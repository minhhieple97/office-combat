import type { IStorageService } from '@/domain/ports/storage.service.port';
import {
  silentVoice, type IVoiceProvider, type VoiceSynthesisRequest, type VoiceSynthesisResult,
} from '@/domain/ports/voice.provider.port';

function mimeTypeFor(key: string): VoiceSynthesisResult['mimeType'] {
  if (key.endsWith('.wav')) return 'audio/wav';
  if (key.endsWith('.mp3')) return 'audio/mpeg';
  return 'audio/ogg';
}

export class StaticR2VoiceProvider implements IVoiceProvider {
  readonly providerName = 'static_r2';

  constructor(private readonly storage: IStorageService) {}

  supportsLocale(): boolean {
    return true;
  }

  async synthesize({ cacheKey }: VoiceSynthesisRequest): Promise<VoiceSynthesisResult> {
    if (!cacheKey || !await this.storage.exists(cacheKey)) return silentVoice;
    return { audioUrl: this.storage.url(cacheKey), mimeType: mimeTypeFor(cacheKey), source: 'r2_cache' };
  }
}
