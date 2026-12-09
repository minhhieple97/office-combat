import { z } from 'zod';
import { voiceCharacterRoles } from '../../domain/ports/voice.provider.port';
import { audioModes } from '../../domain/value-objects/audio-mode.vo';
import { locales } from '../../domain/value-objects/locale.vo';
import { voiceEmotions } from '../../domain/value-objects/voice-emotion.vo';

const bakedVoiceKeySchema = z.string().max(240).regex(
  /^voices\/(?:vi|en)\/(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_-]*\.(?:opus|ogg|mp3|wav)$/,
);

export const voiceMediaKeySchema = z.union([
  bakedVoiceKeySchema,
  z.string().regex(/^voices\/generated\/zerotts\/[a-f0-9]{64}\.(?:opus|mp3|wav)$/),
]);

export const synthesizeLineSchema = z.object({
  text: z.string().trim().min(1).max(400),
  locale: z.enum(locales),
  role: z.enum(voiceCharacterRoles),
  emotion: z.enum(voiceEmotions),
  cacheKey: bakedVoiceKeySchema.optional(),
  audioMode: z.enum(audioModes).optional(),
}).superRefine(({ locale, cacheKey }, ctx) => {
  if (cacheKey === undefined) return;
  if (!cacheKey.startsWith(`voices/${locale}/`)) {
    ctx.addIssue({ code: 'custom', path: ['cacheKey'], message: 'Expected a voice asset key for this locale.' });
  }
});

export type SynthesizeLineInput = z.infer<typeof synthesizeLineSchema>;
