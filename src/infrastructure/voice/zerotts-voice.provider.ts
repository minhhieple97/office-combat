import type { IStorageService } from '@/domain/ports/storage.service.port';
import {
  silentVoice, type IVoiceProvider, type VoiceCharacterRole, type VoiceSynthesisRequest, type VoiceSynthesisResult,
} from '@/domain/ports/voice.provider.port';
import type { Locale } from '@/domain/value-objects/locale.vo';
import type { VoiceEmotion } from '@/domain/value-objects/voice-emotion.vo';

const voicePresets = {
  narrator: { angry: 'tiendat', cheerful: 'tiendat', tactical: 'baotrang', smug: 'baotrang', narrator: 'tiendat' },
  npc_boss: { angry: 'quangminh', cheerful: 'huuduc', tactical: 'huuduc', smug: 'huuduc', narrator: 'huuduc' },
  npc_traxanh: { angry: 'hamy', cheerful: 'hamy', tactical: 'maichi', smug: 'hamy', narrator: 'maichi' },
  npc_hr: { angry: 'kimoanh', cheerful: 'kimoanh', tactical: 'kimoanh', smug: 'kimoanh', narrator: 'kimoanh' },
  player_card: { angry: 'quangminh', cheerful: 'maichi', tactical: 'giahuy', smug: 'giahuy', narrator: 'maichi' },
} satisfies Record<VoiceCharacterRole, Record<VoiceEmotion, string>>;

const emotionSettings = {
  angry: { audio_temperature: 0.9, cfg_scale: 1.6 },
  cheerful: { audio_temperature: 0.85, cfg_scale: 1.5 },
  tactical: { audio_temperature: 0.65, cfg_scale: 1.4 },
  smug: { audio_temperature: 0.8, cfg_scale: 1.5 },
  narrator: { audio_temperature: 0.75, cfg_scale: 1.5 },
} satisfies Record<VoiceEmotion, { audio_temperature: number; cfg_scale: number }>;

const audioFormats = [
  { extension: 'wav', mimeType: 'audio/wav' },
  { extension: 'opus', mimeType: 'audio/ogg' },
  { extension: 'mp3', mimeType: 'audio/mpeg' },
] as const;
const maxResponseBytes = 5 * 1024 * 1024;

async function cacheDigest(value: unknown): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)));
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function readBoundedAudio(response: Response): Promise<ArrayBuffer> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('ZeroTTS returned an empty audio response.');

  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxResponseBytes) {
        await reader.cancel();
        throw new Error('ZeroTTS audio exceeded the response size limit.');
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
  if (!bytes) throw new Error('ZeroTTS returned an empty audio response.');

  const result = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result.buffer;
}

export class ZeroTTSVoiceProvider implements IVoiceProvider {
  readonly providerName = 'zerotts';

  constructor(
    private readonly endpoint: string,
    private readonly storage: IStorageService,
    private readonly token?: string,
  ) {}

  supportsLocale(locale: Locale): boolean {
    return locale === 'vi';
  }

  async synthesize({ text, locale, role, emotion }: VoiceSynthesisRequest): Promise<VoiceSynthesisResult> {
    if (!this.supportsLocale(locale)) return silentVoice;

    const input = {
      text: text.trim().normalize('NFC'),
      voice: voicePresets[role][emotion],
      ...emotionSettings[emotion],
    };
    const digest = await cacheDigest([1, this.endpoint, locale, role, emotion, input]);
    const keyPrefix = `voices/generated/zerotts/${digest}`;
    for (const format of audioFormats) {
      const key = `${keyPrefix}.${format.extension}`;
      if (await this.storage.exists(key)) return { audioUrl: this.storage.url(key), mimeType: format.mimeType, source: 'r2_cache' };
    }

    const headers = new Headers({ 'content-type': 'application/json', accept: 'audio/wav, audio/ogg, audio/mpeg' });
    if (this.token) headers.set('authorization', `Bearer ${this.token}`);
    const response = await fetch(this.endpoint, {
      method: 'POST',
      body: JSON.stringify(input),
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
    const mimeType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
    const format = audioFormats.find((candidate) => candidate.mimeType === mimeType);
    if (!response.ok || !format) {
      await response.body?.cancel();
      throw new Error('ZeroTTS did not return a supported audio response.');
    }

    const key = `${keyPrefix}.${format.extension}`;
    await this.storage.put(key, await readBoundedAudio(response), format.mimeType);
    return { audioUrl: this.storage.url(key), mimeType: format.mimeType, source: 'live_provider' };
  }
}
