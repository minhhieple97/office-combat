import { describe, expect, it, vi } from 'vitest';

import { synthesizeLineSchema } from '@/application/dtos/voice.dto';
import { RateLimiterService } from '@/application/services/rate-limiter.service';
import { VoiceRouterService } from '@/application/services/voice-router.service';
import { SynthesizeLineUseCase } from '@/application/use-cases/synthesize-line.usecase';
import { silentVoice, type VoiceSynthesisRequest, type VoiceSynthesisResult } from '@/domain/ports/voice.provider.port';
import type { Locale } from '@/domain/value-objects/locale.vo';

const request = {
  text: 'Cho em thêm thời gian.',
  locale: 'vi',
  role: 'player_card',
  emotion: 'tactical',
} satisfies VoiceSynthesisRequest;

const baked = { audioUrl: '/baked.opus', mimeType: 'audio/ogg', source: 'r2_cache' } satisfies VoiceSynthesisResult;
const live = {
  audioUrl: '/live.wav', mimeType: 'audio/wav', source: 'live_provider', bytes: new ArrayBuffer(8), durationMs: 15,
} satisfies VoiceSynthesisResult;

function provider(providerName: string, result: VoiceSynthesisResult, ...locales: Locale[]) {
  return { providerName, supportsLocale: (locale: Locale) => locales.includes(locale), synthesize: vi.fn(async () => result) };
}

describe('voice routing', () => {
  it('serves R2 first and keeps live synthesis disabled for static hits', async () => {
    const staticR2 = provider('static', baked, 'vi', 'en');
    const vietnamese = provider('zerotts', live, 'vi');
    const router = new VoiceRouterService(staticR2, vietnamese);
    await expect(router.synthesize(request)).resolves.toEqual(baked);
    expect(staticR2.synthesize).toHaveBeenCalledWith(request);
    expect(vietnamese.synthesize).not.toHaveBeenCalled();
  });

  it('uses enabled Vietnamese live audio for a static miss and strips private bytes', async () => {
    const staticR2 = provider('static', silentVoice, 'vi', 'en');
    const vietnamese = provider('zerotts', live, 'vi');
    const router = new VoiceRouterService(staticR2, vietnamese);
    await expect(router.synthesize(request)).resolves.toEqual({
      audioUrl: '/live.wav', mimeType: 'audio/wav', source: 'live_provider', durationMs: 15,
    });
    expect(vietnamese.synthesize).toHaveBeenCalledWith(request);
  });

  it('uses the English fallback on a static miss and returns silence when absent', async () => {
    const staticR2 = provider('static', silentVoice, 'vi', 'en');
    const vietnamese = provider('zerotts', live, 'vi');
    const fallback = provider('fallback', silentVoice, 'en');
    const english = { ...request, locale: 'en' as const };
    await expect(new VoiceRouterService(staticR2, vietnamese, fallback).synthesize(english)).resolves.toEqual(silentVoice);
    expect(vietnamese.synthesize).not.toHaveBeenCalled();
    expect(fallback.synthesize).toHaveBeenCalledWith(english);
    await expect(new VoiceRouterService(staticR2).synthesize(request)).resolves.toEqual(silentVoice);
  });

  it.each(['sfx_only', 'muted'] as const)('skips all speech work in %s mode', async (mode) => {
    const staticR2 = provider('static', baked, 'vi', 'en');
    const vietnamese = provider('zerotts', live, 'vi');
    await expect(new VoiceRouterService(staticR2, vietnamese).synthesize(request, mode)).resolves.toEqual(silentVoice);
    expect(staticR2.synthesize).not.toHaveBeenCalled();
    expect(vietnamese.synthesize).not.toHaveBeenCalled();
  });

  it('enforces request limits before starting the provider and reports the retry window', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(61_001);
    try {
      const staticR2 = provider('static', baked, 'vi');
      const store = { consume: vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false) };
      const useCase = new SynthesizeLineUseCase(new VoiceRouterService(staticR2), new RateLimiterService(store, 10, 60));
      await expect(useCase.execute(request, 'voice:key')).resolves.toEqual(baked);
      await expect(useCase.execute(request, 'voice:key')).rejects.toMatchObject({
        code: 'RATE_LIMITED', status: 429, retryAfterSeconds: 59,
      });
      expect(store.consume).toHaveBeenCalledWith('voice:key', 10, 60, 61_001);
      expect(staticR2.synthesize).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('voice DTO', () => {
  it('accepts a bounded, trimmed line and per-locale baked asset key', () => {
    expect(synthesizeLineSchema.parse({ ...request, text: '  Xin chào! ', cacheKey: 'voices/vi/late-night-ping/intro.opus' }))
      .toMatchObject({ text: 'Xin chào!', cacheKey: 'voices/vi/late-night-ping/intro.opus' });
    expect(synthesizeLineSchema.safeParse(request).success).toBe(true);
  });

  it.each([
    'private/admin.wav',
    'voices/en/scene/intro.opus',
    'voices/vi/../secret.opus',
    'voices/vi/a/%2e%2e/secret.opus',
    'voices/vi/x/voice.html',
    'voices/vi/x/intro.opus?x=1',
  ])('rejects unsafe baked key %s', (cacheKey) => {
    expect(synthesizeLineSchema.safeParse({ ...request, cacheKey }).success).toBe(false);
  });

  it('rejects an unsupported language, audio mode, or excessively long line', () => {
    expect(synthesizeLineSchema.safeParse({ ...request, locale: 'es' }).success).toBe(false);
    expect(synthesizeLineSchema.safeParse({ ...request, audioMode: 'unknown' }).success).toBe(false);
    expect(synthesizeLineSchema.safeParse({ ...request, text: 'a'.repeat(401) }).success).toBe(false);
  });
});
