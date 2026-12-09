import { getCloudflareContext } from '@opennextjs/cloudflare';
import { z } from 'zod';

type RuntimeBindings = Pick<Cloudflare.Env, 'DB' | 'MEDIA_BUCKET' | 'APP_KV'>;

const httpUrl = z.url({ protocol: /^https?$/ }).refine((value) => {
  const url = new URL(value);
  return !url.username && !url.password && !url.hash;
}, 'Expected an HTTP URL without credentials or a fragment.');

const providerConfigSchema = z.object({
  LLM_PROVIDER: z.enum(['none', 'gemini']).default('none'),
  VOICE_PROVIDER: z.enum(['static_r2', 'zerotts']).default('static_r2'),
  GEMINI_API_KEY: z.string().min(1).optional(),
  ZEROTTS_API_URL: httpUrl.optional(),
  ZEROTTS_API_TOKEN: z.string().min(1).optional(),
  PUBLIC_R2_CDN_URL: httpUrl.refine((value) => !new URL(value).search, 'Expected a media base URL without a query.').optional(),
  TURNSTILE_SECRET_KEY: z.string().min(1).optional(),
  TURNSTILE_ALLOW_LOCAL: z.enum(['true', 'false']).optional(),
  SEPAY_BANK: z.string().regex(/^[A-Za-z0-9]{2,24}$/).optional(),
  SEPAY_ACCOUNT: z.string().regex(/^[A-Za-z0-9]{4,34}$/).optional(),
  TURNSTILE_SITE_KEY: z.string().min(1).optional(),
  SEPAY_WEBHOOK_SECRET: z.string().min(1).optional(),
});

type ProviderSettings = z.input<typeof providerConfigSchema>;

declare global {
  interface CloudflareEnv extends RuntimeBindings, ProviderSettings {}
}

export type CloudflareEnv = RuntimeBindings & ProviderSettings;

export function getProviderConfig(env: ProviderSettings) {
  return providerConfigSchema.parse(env);
}

export async function getEnv(): Promise<CloudflareEnv> {
  return (await getCloudflareContext({ async: true })).env;
}
