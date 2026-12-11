#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

mkdir -p .audit
exec 9>.audit/verify.lock
flock -n 9 || { echo "Verification already owns this checkout." >&2; exit 1; }
run_dir=$(mktemp -d "$PWD/.audit/verify.XXXXXX")
worker_pid=
cleanup() {
  if [[ -n "$worker_pid" ]]; then
    kill -- "-$worker_pid" 2>/dev/null || true
    wait "$worker_pid" 2>/dev/null || true
  fi
  rm -rf -- "$run_dir/state" "$run_dir/fixture.env" "$run_dir/wrangler.json" "$run_dir/.wrangler"
  echo "Evidence: $run_dir"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

exec > >(tee "$run_dir/pipeline.log") 2>&1
export WRANGLER_SEND_METRICS=false
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID CLOUDFLARE_API_KEY CLOUDFLARE_EMAIL \
  NEXT_PUBLIC_SUPPORT_TIP_BANK NEXT_PUBLIC_SUPPORT_TIP_ACCOUNT NEXT_PUBLIC_SUPPORT_TIP_RECIPIENT

git rev-parse HEAD
pnpm cf-typegen
pnpm test
NEXT_PUBLIC_SUPPORT_TIP_ENABLED=true pnpm exec opennextjs-cloudflare build

cat > "$run_dir/fixture.env" <<'ENV'
TURNSTILE_ALLOW_LOCAL=true
SEPAY_WEBHOOK_SECRET=local-workerd-payment-fixture
SEPAY_BANK=MB
SEPAY_ACCOUNT=0000000000
ENV
pnpm db:migrate:local --persist-to "$run_dir/state"
pnpm db:seed:local --persist-to "$run_dir/state"
pnpm exec wrangler d1 execute DB --local --persist-to "$run_dir/state" \
  --command "UPDATE scenarios SET is_premium = 1 WHERE id = 'salary-freeze'"

node --input-type=module - "$run_dir/wrangler.json" <<'JS'
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
const { config, error } = ts.parseConfigFileTextToJson("wrangler.jsonc", readFileSync("wrangler.jsonc", "utf8"));
if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));
config.main = resolve(config.main);
config.assets.directory = resolve(config.assets.directory);
config.vars = { NEXT_PRIVATE_MINIMAL_MODE: config.vars.NEXT_PRIVATE_MINIMAL_MODE, LLM_PROVIDER: "none", VOICE_PROVIDER: "static_r2" };
writeFileSync(process.argv[2], JSON.stringify(config));
JS

setsid pnpm exec wrangler dev --config "$run_dir/wrangler.json" --local --ip 127.0.0.1 --port 0 --inspector-port 0 \
  --persist-to "$run_dir/state" --env-file "$run_dir/fixture.env" > "$run_dir/workerd.log" 2>&1 &
worker_pid=$!
printf '%s\n' "$worker_pid" > "$run_dir/workerd.pid"

base_url=
for _ in {1..90}; do
  if ! kill -0 "$worker_pid" 2>/dev/null; then break; fi
  port=$(sed -nE 's/.*Ready on http:\/\/127\.0\.0\.1:([0-9]+).*/\1/p' "$run_dir/workerd.log" | head -n 1)
  if [[ -n "$port" ]] && curl -fsS "http://localhost:$port/api/v1/health" > "$run_dir/health.json"; then
    base_url="http://localhost:$port"
    break
  fi
  sleep 1
done
if [[ -z "$base_url" ]]; then
  cat "$run_dir/workerd.log"
  exit 1
fi

printf '%s\n' "$base_url" > "$run_dir/base-url"
curl -fsS "$base_url/api/v1/scenarios?locale=vi" > "$run_dir/scenarios.json"
node --input-type=module - "$run_dir/scenarios.json" <<'JS'
import { readFileSync } from "node:fs";
const { ok, data } = JSON.parse(readFileSync(process.argv[2], "utf8"));
if (!ok || data.length !== 8
  || !data.some(({ slug, isPremium }) => slug === "late-night-ping" && !isPremium)
  || !data.some(({ slug, isPremium }) => slug === "salary-freeze" && isPremium)) {
  throw new Error("Workerd did not load the expected 8-dossier free and premium seed fixtures.");
}
JS

env -u NO_COLOR PLAYWRIGHT_BASE_URL="$base_url" E2E_SEPAY_CONFIGURED=1 E2E_SEPAY_WEBHOOK_SECRET=local-workerd-payment-fixture \
  PLAYWRIGHT_JSON_OUTPUT_FILE="$run_dir/browser.json" pnpm test:e2e --reporter=list,json --output "$run_dir/browser" "$@"
if grep -nF "MISSING_MESSAGE" "$run_dir/workerd.log"; then
  echo "Workerd rendered a missing translation."
  exit 1
fi
pnpm exec wrangler deploy --dry-run --outdir "$run_dir/bundle" | tee "$run_dir/bundle.log"
pnpm exec wrangler check startup --outfile "$run_dir/startup.cpuprofile" | tee "$run_dir/startup.log"
