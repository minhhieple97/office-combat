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

Open `http://localhost:3000/vi` or `/en`. The root URL uses the browser language with Vietnamese as the fallback. Scenario slugs stay the same across languages. Run `pnpm test` for typecheck, lint, and unit and integration tests. Use the [verification skill](.agents/skills/verify/SKILL.md) for the full Workerd pipeline.

`pnpm preview` builds OpenNext and starts Wrangler against local bindings. To allow guest starts in this local production-mode preview, copy `.dev.vars.example` to `.dev.vars`. Keep that bypass local. A configured Turnstile secret always takes precedence.

The Worker sets `NEXT_PRIVATE_MINIMAL_MODE=1` so the Next.js request handler can run without loading the middleware manifest from disk. OpenNext runs locale middleware before that handler. [OpenNext runtime issue](https://github.com/opennextjs/opennextjs-cloudflare/issues/1232)

## Gameplay and storage contracts

- Browser navigation establishes an HttpOnly guest cookie before play or checkout. API clients can establish it with `POST /api/v1/matches`. Send it with each turn and X-ray request. The arena keeps the match ID in its play URL so the same guest can reload or switch locale and continue from the saved round.
- A repeated or stale turn returns `409 INVALID_TURN`. D1 checks the owner, status, and round before accepting a write. The match and its loot award finish in one batch. Each completed match unlocks its scenario loot and only a stronger stamp can replace a previous one.
- Goal, rapport, and boundary stay in the range 0–100. A zero ends the match. The three zero-stat endings are checked in goal, rapport, then boundary order. Otherwise all three scores at 70 or above earn Master Negotiator. A score below 30 uses the same order for the three failure endings. Remaining outcomes earn Survivor.
- Scenario lists use a five-minute KV cache. D1 enforces ten synthesis requests per client IP and minute, including concurrent requests. KV caches exhausted windows.
- `POST /api/v1/webhooks/payment` accepts SePay HMAC-SHA256 events and replies with `{"success":true}` after handling them. Settlement requires the receiving account, order code, and amount to match. The unique provider event ID prevents crediting another order. Guest checkout opens only with a configured account and a premium case. `GET /api/v1/payment` reports the guest's entitlement. [SePay webhook authentication](https://developer.sepay.vn/en/sepay-webhooks/xac-thuc)

New browser matches default to Read & react. Choose the original rules from the match briefing to play the MVP scoring. A shared challenge opens the same case and sets a target equal to the sender’s lowest final meter. [Design decisions](docs/evolution-decisions.md)

## Cloudflare and providers

### Production checklist

- Set the production `DB` database ID and `APP_KV` namespace ID in [wrangler.jsonc](wrangler.jsonc). Provision private R2 buckets for `MEDIA_BUCKET` and `NEXT_INC_CACHE_R2_BUCKET`. Run D1 migrations and load the six content tables for a fresh database.
- Set `TURNSTILE_SITE_KEY` in Wrangler's `vars` and Worker secret `TURNSTILE_SECRET_KEY` for the production hostname. Keep `TURNSTILE_ALLOW_LOCAL` unset or `false`.
- Keep live checkout closed for the three free seed scenarios. Before opening it, add paid content and an entitlement recovery path. Set `SEPAY_BANK` and `SEPAY_ACCOUNT` in Wrangler's `vars` and `SEPAY_WEBHOOK_SECRET` as a Worker secret. Configure an inbound JSON webhook with HMAC-SHA256 at `/api/v1/webhooks/payment` for the same receiving account. Set the payment-code prefix to `CSTC` with a 20-character alphanumeric suffix. Verify settlement and retry behavior in SePay Test Mode. [SePay webhook integration](https://developer.sepay.vn/en/sepay-webhooks/tich-hop-webhook)
- Configure GitHub's `production` environment with variable `CLOUDFLARE_ACCOUNT_ID` and secret `CLOUDFLARE_API_TOKEN`. Run the manual `deploy=true` workflow on `main` and check Cloudflare startup time and request CPU. Keep runtime secrets in Worker bindings.

For an empty production D1, prepare the content SQL locally and import it after remote migrations. The export includes only the six content tables.

```bash
pnpm db:migrate:local
pnpm db:seed:local
mkdir -p .audit
pnpm exec wrangler d1 export DB --local --no-schema \
  --table scenarios scenario_translations scenario_turns scenario_turn_translations turn_cards turn_card_translations \
  --output .audit/release-content.sql
pnpm exec wrangler d1 migrations apply DB --remote
pnpm exec wrangler d1 execute DB --remote --file .audit/release-content.sql
```

The default `LLM_PROVIDER=none` and `VOICE_PROVIDER=static_r2` settings require no external AI calls. Leave `PUBLIC_R2_CDN_URL` unset to serve audio at same-origin `/media/voice` from the private R2 bucket. The media route supports byte ranges. English matches omit missing voice URLs, and browsers that cannot play Ogg Opus skip those clips.

To enable Gemini, set `LLM_PROVIDER=gemini` and `GEMINI_API_KEY`. The adapter uses `gemini-3.5-flash-lite`, Google's published replacement for the retired `gemini-2.5-flash`. [Gemini model deprecations](https://aistudio.google.com/docs/deprecations#gemini-2.5-flash-models)

To enable live Vietnamese voice, set `VOICE_PROVIDER=zerotts` and `ZEROTTS_API_URL` to the full HTTP service endpoint. The adapter posts JSON with `text`, `voice`, `audio_temperature`, and `cfg_scale`, and expects a binary WAV, Ogg/Opus, or MP3 response. `ZEROTTS_API_TOKEN` supplies optional bearer authentication. Live audio uses server-derived cache keys. English uses baked audio or the silent fallback. [Upstream ZeroTTS](https://github.com/zeroweight-ai/ZeroTTS)

## Bake Vietnamese voices offline

Install ZeroTTS 0.1.5 in a Python virtual environment and ensure FFmpeg has `libopus` support.

```sh
python -m pip install zerotts==0.1.5
python scripts/bake-voices-zerotts.py --manifest
python scripts/bake-voices-zerotts.py --output baked-voices
```

The baker reads the D1 seed and writes 32 kbps mono Opus files under `baked-voices/voices/vi/`. Set `--model /path/to/model` to use a local model folder. Run this from the repository to sync all 51 clips to production R2. It can recover missing baked files from local R2 before uploading.

```bash
(
  set -euo pipefail
  bucket=workplace-sparring-media
  manifest=$(mktemp)
  trap 'rm -f "$manifest"' EXIT
  python3 scripts/bake-voices-zerotts.py --manifest | jq -r '.[].key' > "$manifest"
  test "$(wc -l < "$manifest")" -eq 51
  while IFS= read -r key; do
    target="baked-voices/$key"
    if [[ ! -s "$target" ]]; then
      mkdir -p "${target%/*}"
      pnpm exec wrangler r2 object get --local "$bucket/$key" --file "$target" </dev/null
    fi
    test -s "$target"
  done < "$manifest"
  while IFS= read -r key; do
    pnpm exec wrangler r2 object put --remote "$bucket/$key" \
      --file "baked-voices/$key" --content-type audio/ogg --cache-control "public, max-age=86400" </dev/null
  done < "$manifest"
)
```

Use `--local` in place of `--remote` to exercise the R2 media route in preview. English dialogue is localized in D1 and can play separately baked audio from its existing `voices/en/` keys.

## Verify the production build locally

Run `pnpm exec playwright install --with-deps chromium webkit` and `.agents/skills/verify/verify.sh`. CI runs the same verifier against OpenNext Workerd with Chromium and WebKit at 375×844 and 1440×900. The run saves evidence, bundle sizes, and a local startup profile under `.audit/`. [Verification skill](.agents/skills/verify/SKILL.md)
