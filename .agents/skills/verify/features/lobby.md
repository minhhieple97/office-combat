# Lobby and settings

## Sub-features

Browse eight bilingual dossiers, filter by Format and Topic, switch between Case files and Collection, open the `/vi` support tip trigger (when enabled), switch language and theme, and choose full audio, SFX only, or Office mute.

## How to get to it (user POV)

Go to `/vi` or `/en`. The header contains `Audio settings` (defaulting to `Office mode · Muted` / `Chế độ Công ty · Tắt tiếng`), the language link (`English` / `Tiếng Việt`), and `Switch theme` (`Đổi giao diện`). The `Audio settings` sheet also includes language and theme controls. Only the first visible unlocked dossier renders `Enter the arena` / `Vào trận ngay`; other unlocked cards expose an icon link named by the dossier title, and locked Pro cards show `Unlock Pro` / `Mở khóa Pro`. `BottomNav` (`Player dossier` / `Hồ sơ đấu thủ`) switches between `Case files` (`Hồ sơ`) and `Collection` (`Tủ bí kíp`).

## Driving it with Playwright

Run `.agents/skills/verify/verify.sh -g 'Vietnamese fallback|both palettes|filters eight dossiers'`. In English, click `Switch theme`, open `Audio settings`, choose `Sound effects only`, and reload to verify the dark palette and selected audio mode persist. Go to `/vi/play/late-night-ping?from=lobby` and use the `English` link to verify `/en/play/late-night-ping?from=lobby` and the English dossier heading. In the 8-dossier sweep, verify the `Format` (`Thể thức`) and `Topic` (`Chủ đề`) comboboxes start disabled before hydration, then enable and filter down to `group-chat` (1), `group-chat` + `deadline` (0), and `plot-twist` (1).

## Gotchas

The root `/` may follow the browser language; start at an explicit locale for deterministic selectors. The lobby filter `<fieldset>` is intentionally disabled in SSR HTML until client hydration finishes, and filter selections reset on reload or locale change. Audio defaults to `muted`, which also sets `data-arena-motion="gentle"` inside the Arena. On mobile Arena (`<1000px`), `SiteHeader` is hidden and mid-match theme switching is only inside the `Audio settings` sheet; `LocaleSwitcher` disables while a turn request is in flight.
