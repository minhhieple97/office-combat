# Sharing

## Sub-features

Open a shared dossier (`/vi/arena/[slug]` or `/en/arena/[slug]`), render its `1200×630` bilingual base `opengraph-image` and QR `share-image` PNGs (`?stamp=`, `?challenge=ghost-v1.*`, and legacy `?challenge=pressure-v1.*`), and hand off into a Ghost Duel or score-target match.

## How to get to it (user POV)

Default On the Record (`evidence-*`) results have no share button. Share buttons appear on:

- **Classic (`?rules=classic`):** click `Chia sẻ` / `Share` to copy or share `/{locale}/arena/{slug}?stamp=<EndingStamp>`.
- **Read & react (`?rules=pressure-v1` or accepted challenge):** click `Thách đồng nghiệp` / `Challenge a coworker` to copy or share a **Ghost Duel** URL (`?challenge=ghost-v1.<h|s|t>{1,3}`) on free dossiers, or a score-only `?challenge=pressure-v1.<score>` fallback on premium dossiers.

You can also open `/vi/arena/late-night-ping?stamp=MASTER_NEGOTIATOR`, `/en/arena/late-night-ping?challenge=ghost-v1.tst`, or `/en/arena/late-night-ping?challenge=pressure-v1.81` directly.

## Driving it with Playwright

Run `.agents/skills/verify/verify.sh -g 'dynamic Open Graph PNG'`. Check both locale routes, visit each `opengraph-image` (HTTP 200, PNG magic bytes, and `1200×630` dimensions), and verify the `?stamp=MASTER_NEGOTIATOR` page references the stamp-specific `share-image` PNG.

Run `.agents/skills/verify/verify.sh -g 'legacy 81-point share|a legacy target'` to verify the legacy `?challenge=pressure-v1.81` landing target and `1200×630` QR PNG, switch locale, accept and play to a tie across reload, and confirm Replay (`Đấu lại hồ sơ này`) returns to the opening screen with `?challenge=pressure-v1.81` preserved.

Run `.agents/skills/verify/verify.sh -g 'Ghost Duel|ghost ran out'` to finish a free `pressure-v1` match and copy `?challenge=ghost-v1.tst`, verify the `share-image` QR PNG (and HTTP `404` for truncated `ghost-v1.t` or premium `salary-freeze` `ghost-v1.tht` without leaking premium card replies), accept the Ghost Duel and verify settled-only round reveals across reload, `vi ↔ en`, and Replay, and verify early ghost dropout on `ghost-v1.hh`.

## Gotchas

Social preview crawlers and the native share sheet have their own caches and capabilities; browser checks cover the public URL and media response. `ghost-v1.*` tokens on premium dossiers are intentionally rejected (`404` on `share-image`, ignored on landing/play) so premium replies never leak, and `E2E_SEPAY_CONFIGURED=1` activates that check in `depth.spec.ts`. Expansion dossiers (`#04`–`#08`) render scenario-specific stamp titles on `?stamp=`.
