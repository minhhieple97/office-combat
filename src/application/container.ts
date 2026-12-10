import { RateLimiterService } from '@/application/services/rate-limiter.service';
import { VoiceRouterService } from '@/application/services/voice-router.service';
import { GetCollectionUseCase } from '@/application/use-cases/get-collection.usecase';
import { OpenCheckoutUseCase } from '@/application/use-cases/open-checkout.usecase';
import { ListScenariosUseCase } from '@/application/use-cases/list-scenarios.usecase';
import { PlayCardUseCase } from '@/application/use-cases/play-card.usecase';
import { RevealXrayUseCase } from '@/application/use-cases/reveal-xray.usecase';
import { ResumeMatchUseCase } from '@/application/use-cases/resume-match.usecase';
import { SettlePaymentUseCase } from '@/application/use-cases/settle-payment.usecase';
import { StartMatchUseCase } from '@/application/use-cases/start-match.usecase';
import { SynthesizeLineUseCase } from '@/application/use-cases/synthesize-line.usecase';
import { GeminiLLMProvider } from '@/infrastructure/ai/gemini-llm.provider';
import { NoopMockLLMProvider } from '@/infrastructure/ai/noop-llm.provider';
import { D1RateLimitStore } from '@/infrastructure/cache/d1-rate-limit.store';
import { KVCacheService } from '@/infrastructure/cache/kv-cache.service';
import { getEnv, getProviderConfig, type CloudflareEnv } from '@/infrastructure/cloudflare/env';
import { createDb } from '@/infrastructure/db/client';
import { D1MatchRepository } from '@/infrastructure/repositories/d1-match.repository';
import { D1PaymentRepository } from '@/infrastructure/repositories/d1-payment.repository';
import { D1ScenarioRepository } from '@/infrastructure/repositories/d1-scenario.repository';
import { TurnstileVerifier } from '@/infrastructure/security/turnstile.verifier';
import { R2StorageService } from '@/infrastructure/storage/r2-storage.service';
import { FallbackTTSProvider } from '@/infrastructure/voice/fallback-tts.provider';
import { StaticR2VoiceProvider } from '@/infrastructure/voice/static-r2-voice.provider';
import { ZeroTTSVoiceProvider } from '@/infrastructure/voice/zerotts-voice.provider';
import type { AudioUrl } from './dtos/match.dto';

function requiredSetting(value: string | undefined, name: string): string {
  if (!value) throw new Error(`Missing ${name} for the selected provider.`);
  return value;
}

export function createContainer(env: CloudflareEnv) {
  const config = getProviderConfig(env);
  const db = createDb(env.DB);
  const cache = new KVCacheService(env.APP_KV);
  const storage = new R2StorageService(env.MEDIA_BUCKET, config.PUBLIC_R2_CDN_URL);
  const scenarios = new D1ScenarioRepository(db);
  const matches = new D1MatchRepository(db);
  const payments = new D1PaymentRepository(db);
  const allowLocalTurnstile = config.TURNSTILE_ALLOW_LOCAL === undefined
    ? process.env.NODE_ENV === 'development'
    : config.TURNSTILE_ALLOW_LOCAL === 'true';
  const turnstile = new TurnstileVerifier(config.TURNSTILE_SECRET_KEY, allowLocalTurnstile);
  const rateLimiter = new RateLimiterService(new D1RateLimitStore(db, cache), 10, 60);
  const liveVoice = config.VOICE_PROVIDER === 'zerotts'
    ? new ZeroTTSVoiceProvider(requiredSetting(config.ZEROTTS_API_URL, 'ZEROTTS_API_URL'), storage, config.ZEROTTS_API_TOKEN)
    : undefined;
  const voiceRouter = new VoiceRouterService(new StaticR2VoiceProvider(storage), liveVoice, new FallbackTTSProvider());
  const llm = config.LLM_PROVIDER === 'gemini'
    ? new GeminiLLMProvider(requiredSetting(config.GEMINI_API_KEY, 'GEMINI_API_KEY'))
    : new NoopMockLLMProvider();
  const audioUrl: AudioUrl = async (key) => await storage.exists(key).catch(() => false) ? storage.url(key) : null;

  const checkout = config.SEPAY_WEBHOOK_SECRET && config.SEPAY_BANK && config.SEPAY_ACCOUNT
    ? { bank: config.SEPAY_BANK, account: config.SEPAY_ACCOUNT } : undefined;

  return {
    getCollection: new GetCollectionUseCase(matches, scenarios, payments),
    listLoadouts: matches.listLoadouts.bind(matches),
    openCheckout: new OpenCheckoutUseCase(payments, scenarios, checkout),
    paymentStatus: (ownerKey: Parameters<typeof payments.hasAccess>[0]) => payments.hasAccess(ownerKey),
    turnstileSiteKey: allowLocalTurnstile && !config.TURNSTILE_SECRET_KEY ? undefined : config.TURNSTILE_SITE_KEY,
    listScenarios: new ListScenariosUseCase(scenarios, cache),
    getScenario: scenarios.getById.bind(scenarios),
    startMatch: new StartMatchUseCase(scenarios, matches, turnstile, payments, audioUrl, matches),
    playCard: new PlayCardUseCase(scenarios, matches, audioUrl),
    revealXray: new RevealXrayUseCase(scenarios, matches),
    resumeMatch: new ResumeMatchUseCase(scenarios, matches, audioUrl),
    synthesizeLine: new SynthesizeLineUseCase(voiceRouter, rateLimiter),
    settlePayment: config.SEPAY_ACCOUNT ? new SettlePaymentUseCase(payments, config.SEPAY_ACCOUNT) : undefined,
    storage,
    llm,
    paymentSecret: config.SEPAY_WEBHOOK_SECRET,
  };
}

export async function getContainer() {
  return createContainer(await getEnv());
}
