---
name: verify
description: Exercise the Workplace Sparring Arena browser journeys and Cloudflare bindings on an isolated OpenNext Workerd instance. Use after game, checkout, locale, theme, audio, API, or Worker configuration changes and before release.
---

# Verify Workplace Sparring Arena

## Launch

From the repository, use Node 24 and the pnpm version in `package.json`.

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium webkit
.agents/skills/verify/verify.sh
```

The runner executes `cf-typegen`, typecheck, lint, unit and integration, then builds OpenNext with `NEXT_PUBLIC_SUPPORT_TIP_ENABLED=true` (and clears `NEXT_PUBLIC_SUPPORT_TIP_BANK`, `NEXT_PUBLIC_SUPPORT_TIP_ACCOUNT`, and `NEXT_PUBLIC_SUPPORT_TIP_RECIPIENT` so the sample QR fixture matches `support-tip.spec.ts`). It migrates and seeds a fresh local D1, marks `salary-freeze` as premium for the checkout fixture, and starts the emitted Worker on a loopback port chosen by Wrangler. Local Turnstile bypass and a dummy SePay account exist only in this run. One verification run at a time can use the checkout because Next and OpenNext share build paths. Use a separate worktree for a concurrent build. Use a checkout free of production dotenv files.

On hosts unsupported by Playwright, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to a working `chrome-headless-shell` binary (full desktop Chrome triggers `/favicon.ico` 404 console errors in `expansion.spec.ts`). A trusted loopback Playwright WebKit browser server from the repo's installed Playwright version can be supplied in `PLAYWRIGHT_WEBKIT_WS_ENDPOINT`. The browser host must reach the runner's loopback app URL. A release run requires all four projects at 375px mobile and 1440px desktop.

## Doctor

The run writes its path on exit. While it runs, use its `.audit/verify.*` directory to confirm which Worker and data you would drive.

```bash
kill -0 "$(cat "$run_dir/workerd.pid")"
arena_url=$(cat "$run_dir/base-url")
curl -fsS "$arena_url/api/v1/health"
curl -fsS "$arena_url/api/v1/scenarios?locale=vi"
```

Expect health `data.status=ok` and an 8-dossier bilingual seed with `late-night-ping` free and `salary-freeze` premium in this isolated fixture. Compare the commit at the start of `pipeline.log` with the checkout. Run from the intended revision.

## Drive

Run the whole suite by default. For a focused repro, pass Playwright arguments to the runner.

```bash
.agents/skills/verify/verify.sh --project webkit-mobile -g 'reload and both locale'
```

Use the [feature map](features/README.md) for selectors and expected visible and durable outcomes. The suite drives the public app. Worker integration tests inspect D1, R2 and KV side effects. The checkout journey uses a locally signed payment fixture and intercepts the external VietQR image.

## Evidence

Keep `pipeline.log`, `workerd.log`, `health.json`, `scenarios.json`, `browser.json`, and failing browser traces from the run directory. The final gates save the Wrangler `--dry-run` upload sizes and exit marker to `bundle.log` and the local startup profile to `startup.log` and `startup.cpuprofile`. The verifier uses local bindings and removes deployment credentials from its environment. A passing local run leaves Production startup, request CPU, payment provider configuration, and physical mobile WebViews for deployment verification.

## Cleanup

The runner terminates the Worker process group it started on success, failure, SIGINT or SIGTERM. It removes its isolated state and fixture settings and keeps evidence under `.audit/`. Verify the logged port has stopped and `browser.json` and `bundle.log` remain after a successful run. Stop the runner itself with Ctrl-C if needed.

## Helpers

[`verify.sh`](verify.sh) runs the same release gates as CI. Use `/maintain-verification-skill` to update this map when the user journeys change.
