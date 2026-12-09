import type { Locale } from '../value-objects/locale.vo';
import type { VoiceEmotion } from '../value-objects/voice-emotion.vo';

export const voiceCharacterRoles = ['narrator', 'npc_boss', 'npc_traxanh', 'npc_hr', 'player_card'] as const;
export type VoiceCharacterRole = (typeof voiceCharacterRoles)[number];

export interface VoiceSynthesisRequest {
  text: string;
  locale: Locale;
  role: VoiceCharacterRole;
  emotion: VoiceEmotion;
  cacheKey?: string;
}

export interface VoiceSynthesisResult {
  audioUrl: string;
  mimeType: 'audio/ogg' | 'audio/mpeg' | 'audio/wav';
  source: 'r2_cache' | 'live_provider' | 'silent_fallback';
  durationMs?: number;
  bytes?: ArrayBuffer;
}

export interface IVoiceProvider {
  readonly providerName: string;
  supportsLocale(locale: Locale): boolean;
  synthesize(request: VoiceSynthesisRequest): Promise<VoiceSynthesisResult>;
}

export const silentVoice = {
  audioUrl: '',
  mimeType: 'audio/ogg',
  source: 'silent_fallback',
} as const satisfies VoiceSynthesisResult;
