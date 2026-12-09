# Công Sở Thực Chiến

Workplace Sparring Arena is a bilingual, zero-typing office card game. The local seed contains three complete scenarios with three rounds each.

## Run locally

Use Node.js 22.13 or later and pnpm 12. On Linux, use a system that supports the Workerd binaries.

```sh
pnpm install --frozen-lockfile
pnpm cf-typegen
pnpm db:migrate:local
pnpm db:seed:local
pnpm dev
```

Open `http://localhost:3000/vi` or `/en`. The root URL uses the browser language with Vietnamese as the fallback. The scenario slugs stay the same across languages. Run `pnpm test` for TypeScript, ESLint, unit coverage, and the D1, KV, and R2 integration tests. For browser checks, install Chromium with `pnpm exec playwright install chromium` and run `pnpm test:e2e` after seeding D1. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` only when using an existing local Chrome executable.

`pnpm preview` builds OpenNext and starts Wrangler against local bindings. To allow guest starts in this local production-mode preview, copy `.dev.vars.example` to `.dev.vars`. Keep that bypass local. A configured Turnstile secret always takes precedence.

The Worker sets `NEXT_PRIVATE_MINIMAL_MODE=1` so the Next.js request handler can run without loading the middleware manifest from disk. OpenNext runs locale middleware before that handler. [OpenNext runtime issue](https://github.com/opennextjs/opennextjs-cloudflare/issues/1232)

## Gameplay and storage contracts

- `POST /api/v1/matches` sets an HttpOnly guest cookie. Send it back with each turn and X-ray request. The response exposes the current NPC reaction and three cards. X-ray thoughts are returned by the X-ray endpoint for the active round.
- A repeated or stale turn returns `409 INVALID_TURN`. D1 checks the owner, status, and round before accepting a write. The match and its loot award finish in one batch. Each completed match unlocks its scenario loot and only a stronger stamp can replace a previous one.
- Goal, rapport, and boundary stay in the range 0–100. A zero ends the match. The three zero-stat endings are checked in goal, rapport, then boundary order. Otherwise all three scores at 70 or above earn Master Negotiator. A score below 30 uses the same order for the three failure endings. Remaining outcomes earn Survivor.
- Scenario lists use a five-minute KV cache. D1 enforces ten synthesis requests per client IP and minute, including concurrent requests. KV caches exhausted windows.
- `POST /api/v1/webhooks/payment` accepts SePay HMAC-SHA256 events. A valid inbound transfer must match the code and amount on a pending D1 order. A unique provider event ID prevents the same transfer from crediting a second order. The order already identifies the entitled owner. Guest checkout at `POST /api/v1/payment` creates or reopens one Season 1 order. `GET /api/v1/payment` reports the guest's entitlement. [SePay webhook authentication](https://developer.sepay.vn/en/sepay-webhooks/xac-thuc)

## Cloudflare and providers

Replace the local placeholder D1 and KV IDs with real bindings before deployment. Configure Turnstile with `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Register the existing SePay webhook and configure `SEPAY_WEBHOOK_SECRET`, `SEPAY_BANK`, and `SEPAY_ACCOUNT` to enable checkout. In SePay, configure payment-code extraction with the prefix `CSTC` and a 20-character alphanumeric suffix. Configure the deployed Worker bindings and secrets before running the manual production workflow.

The default `LLM_PROVIDER=none` and `VOICE_PROVIDER=static_r2` settings require no external AI calls. Put baked media under its localized `voices/` keys in R2. `PUBLIC_R2_CDN_URL` is optional. Without it, the Worker serves those audio objects at `/media/voice`. Missing baked audio returns a silent fallback from the synthesis endpoint.

To enable Gemini, set `LLM_PROVIDER=gemini` and `GEMINI_API_KEY`. The adapter uses `gemini-3.5-flash-lite`, Google's published replacement for the retired `gemini-2.5-flash`. [Gemini model deprecations](https://aistudio.google.com/docs/deprecations#gemini-2.5-flash-models)

To enable live Vietnamese voice, set `VOICE_PROVIDER=zerotts` and `ZEROTTS_API_URL` to the full HTTP service endpoint. The adapter posts JSON with `text`, `voice`, `audio_temperature`, and `cfg_scale`, and expects a binary WAV, Ogg/Opus, or MP3 response. `ZEROTTS_API_TOKEN` supplies optional bearer authentication. Live audio uses server-derived cache keys. English uses baked audio or the silent fallback. [Upstream ZeroTTS](https://github.com/zeroweight-ai/ZeroTTS)

## Bake Vietnamese voices offline

Install ZeroTTS 0.1.5 in a Python virtual environment and ensure FFmpeg has `libopus` support.

```sh
python -m pip install zerotts==0.1.5
python scripts/bake-voices-zerotts.py --manifest
python scripts/bake-voices-zerotts.py --output baked-voices
```

The baker reads the same seed used by D1 and writes 32 kbps mono Opus files under `baked-voices/voices/vi/`. Set `--model /path/to/model` to use a local model folder. The script prints a Wrangler upload command for each finished file. For example:

```sh
pnpm exec wrangler r2 object put --remote workplace-sparring-media/voices/vi/late-night-ping/intro.opus \
  --file baked-voices/voices/vi/late-night-ping/intro.opus --content-type audio/ogg
```

Use `--local` in place of `--remote` to exercise the R2 media route in preview. English dialogue is localized in D1 and can play separately baked audio from its existing `voices/en/` keys.

## Verify the production build locally

Run `pnpm preview --port 8789` and `PLAYWRIGHT_BASE_URL=http://localhost:8789 pnpm test:e2e` in two terminals. Browser coverage uses a 375 px touch viewport and a 1440 px desktop viewport. The CI workflow starts Workerd with D1 fixtures and dummy checkout settings. It verifies browser behavior and packages the Worker with a Wrangler dry run. Production deployment is a manual workflow on `main` using the `production` environment.
