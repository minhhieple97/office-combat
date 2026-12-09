# Lobby and settings

## Sub-features

Browse dossiers, switch language and theme, and choose full audio, SFX only, or mute.

## How to get to it (user POV)

Go to `/vi` or `/en`. The header contains the language, theme, and audio controls.

## Driving it with Playwright

Run `verify.sh -g 'Vietnamese fallback|both palettes'` using the path in the skill. In English, click the `Switch theme` button and open `Audio settings`. Choose `Sound effects only` and reload. Verify the dark palette and the selected mode persist. Go to `/vi/play/late-night-ping?from=lobby` and use the `English` link. Verify `/en/play/late-night-ping?from=lobby` and the English dossier heading.

## Gotchas

The root may follow the browser language. Start at an explicit locale for deterministic selectors.
