# Sharing

## Sub-features

Open a shared dossier and render its bilingual preview and result stamp image.

## How to get to it (user POV)

Use the result screen's share button or open `/vi/arena/late-night-ping?stamp=MASTER_NEGOTIATOR`.

## Driving it with Playwright

Run `verify.sh -g 'dynamic Open Graph PNG'`. Check both locale routes, visit each `opengraph-image`, and verify HTTP 200, PNG magic bytes and 1200×630 dimensions. Check that the shared page references the stamp-specific PNG.

## Gotchas

Social preview crawlers and the native share sheet have their own caches and capabilities. Browser checks cover the public URL and media response.
