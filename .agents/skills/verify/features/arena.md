# Arena

## Sub-features

Preview and flick a card, use X-Ray, switch locale, and resume a match from its `?match=` URL across four rulesets:

- **Original rules (`?rules=classic`):** base card deltas and early knockout when any meter hits `0`.
- **Read & react (`?rules=pressure-v1` or `?challenge=...`):** repeating the prior style from round two cuts all three meters by 22; final Nerve score is the lowest meter.
- **On the Record (`evidence-v1`, default for `#01`–`#03`):** round-2+ scrutiny hits one stat; clip at most one exhibit per match to preview the combined trade and file a receipt.
- **Expanded dossiers (`evidence-v2`, default for `#04`–`#08` or whenever a playbook loadout is equipped):** round-2 witness portrait, plot-twist trade (`+10` / `-6`), custom scenario stamp titles, and an optional earned playbook perk (hidden in classic and pressure/challenge runs).
- **Ghost Duel (`?challenge=ghost-v1.*`) & What-If analysis:** live non-spoiler ghost receipt revealing only settled rounds across reload and locale switches, plus post-match alternative-card comparison.
- **Comic reactions & motion:** localized canvas stickers, stapling/stamp SFX, and 3-tier `data-arena-motion` (`full`, `gentle` under Office mute, `reduced` under `prefers-reduced-motion: reduce`).

## How to get to it (user POV)

Open `/vi`, click `Vào trận ngay` (on `#01`, or the dossier link on `#02`–`#08`), optionally switch ruleset or equip an earned playbook, then click `Bắt đầu`.

## Driving it with Playwright

Run `.agents/skills/verify/verify.sh -g 'play three turns|knockout ends the match early|reload and both locale|voice-free EN|pressure forecasts'`. Under original rules (`Chơi theo luật gốc`), open `X-Quang`, preview and play `button[data-style="tactical"]`, and verify three tactical moves earn the negotiation stamp while repeated hard moves trigger boss rage and an early round-2 knockout. Verify `Hiệp 2/3` after reload and `Round 2/3` after the `English` link with the same match ID and no second start request, while a fresh browser context sees the unavailable message for that URL. Under Read & react (`?rules=pressure-v1`), verify repeating the previous style shows a lower forecast (`Lộ bài`) and `Tactical, Accommodating, Tactical` finishes at `81/100` in the late-night case.

Run `.agents/skills/verify/verify.sh -g 'files one exhibit|playbook unlocks'` for exhibits. In round two of the late-night case, preview Accommodating before and after arming Meeting notes; the forecast moves from `+21`, `+12`, `-4` to `+18`, `+12`, `+5`. Reloading or switching locale before casting clears the draft; casting together files one receipt that persists across reload (and re-localizes on locale switch). Finish this case and replay to see `Send timestamp` in the exhibit tray.

Run `.agents/skills/verify/verify.sh -g 'filters eight dossiers|earned playbook reveals|reduced-motion office'` for V4. Use the format and topic selectors in the lobby and check all eight dossiers fit without overflow or typing fields. The CC case shows Lan and the plot-twist trade in round two. Earn the late-night playbook, equip it in CC, then reload and switch language; the same match retains the auto X-Ray reveal and the NPC testimony. A pressure challenge hides the loadout picker.

Run `.agents/skills/verify/verify.sh -g 'comic stickers|Office mute softens'` for comic reactions and motion. Verify dark-mode canvas stickers (`LỘ TẨY!`, `QUAY XE!`, `GIM ĐẦU!`, `VÀO BIÊN BẢN!`) and Web Audio noise cues under `sfx_only`, then verify Office `muted` sets `data-arena-motion="gentle"` with zero noise cues and `prefers-reduced-motion: reduce` sets `reduced` while keeping English stickers (`BUSTED!`) readable.

Run `.agents/skills/verify/verify.sh -g 'Ghost Duel|ghost ran out'` for V5. Verify the `Ghost Duel` status stays empty before round one settles and during card preview, reveals only settled rounds and score margin across reload and `vi ↔ en` switches, records early ghost dropout on `ghost-v1.hh`, and lets finished matches compare alternative replies in `What if I played a different card?`.

## Gotchas

Chromium mobile uses a trusted touch flick via CDP. WebKit uses trusted taps for start and mouse input for flicks. The hosted-browser run and codec simulation leave physical iOS and embedded WebView behavior unverified. The isolated R2 has no baked audio by default. For audible VI playback, use the actual baked objects in a dedicated local media fixture.
