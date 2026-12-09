import {
  silentVoice,
  type IVoiceProvider,
  type VoiceSynthesisRequest,
  type VoiceSynthesisResult,
} from '../../domain/ports/voice.provider.port';
import type { AudioMode } from '../../domain/value-objects/audio-mode.vo';

type PublicVoiceResult = Omit<VoiceSynthesisResult, 'bytes'>;

export class VoiceRouterService {
  constructor(
    private readonly bakedProvider: IVoiceProvider,
    private readonly liveProvider?: IVoiceProvider,
    private readonly fallbackProvider?: IVoiceProvider,
  ) {}

  async synthesize(request: VoiceSynthesisRequest, mode: AudioMode = 'full'): Promise<PublicVoiceResult> {
    if (mode !== 'full') return silentVoice;

    for (const provider of [this.bakedProvider, this.liveProvider, this.fallbackProvider]) {
      if (!provider?.supportsLocale(request.locale)) continue;

      const { audioUrl, mimeType, source, durationMs } = await provider.synthesize(request);
      if (source !== 'silent_fallback') {
        return { audioUrl, mimeType, source, ...(durationMs === undefined ? {} : { durationMs }) };
      }
    }
    return silentVoice;
  }
}
