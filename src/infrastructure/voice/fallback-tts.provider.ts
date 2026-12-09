import {
  silentVoice, type IVoiceProvider, type VoiceSynthesisResult,
} from '@/domain/ports/voice.provider.port';

export class FallbackTTSProvider implements IVoiceProvider {
  readonly providerName = 'fallback';

  supportsLocale(): boolean {
    return true;
  }

  async synthesize(): Promise<VoiceSynthesisResult> {
    return silentVoice;
  }
}
