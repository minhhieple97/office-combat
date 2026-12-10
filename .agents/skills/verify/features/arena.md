# Arena

## Sub-features

Preview and flick a card, use X-Ray, switch locale, and resume a match from its URL.

In On the Record, clip an exhibit to the reply. The preview shows the combined effect. The match accepts one exhibit from round two onwards.

## How to get to it (user POV)

Open `/vi`, click `Vào trận ngay`, then `Bắt đầu`.

## Driving it with Playwright

Run `verify.sh -g 'play three turns|reload and both locale|voice-free EN'`. Open `X-Quang`, then use `button[data-style="tactical"]` to preview and play. Verify `Hiệp 2/3` after reload and `Round 2/3` after the `English` link, with the same match ID and no second start request. A fresh browser context should see the unavailable message for that URL. Choose the original rules to earn the negotiation stamp with three tactical moves. Under Read & react, verify that repeating the previous style shows a lower forecast. The route Tactical, Accommodating, Tactical ends at 81 in the late-night case.

Run `verify.sh -g 'files one exhibit|playbook unlocks'` for exhibits. In round two of the late-night case, preview Accommodating before and after arming Meeting notes. The forecast moves from +21, +12, −4 to +18, +12, +5. Reloading clears the draft. Casting together files one receipt, which persists across reload and locale switching. Finish this case and replay to see Send timestamp in the exhibit tray.

Run `verify.sh -g 'filters eight bilingual|earned playbook reveals|reduced-motion office'` for V4. Use the format and topic selectors in the lobby. The CC case shows Lan and the plot-twist trade in round two. Earn the late-night playbook, equip it in CC, then reload and switch language. The same match must retain the auto X-Ray reveal and the NPC testimony. A pressure challenge must hide the loadout picker.

## Gotchas

Chromium mobile uses a trusted touch flick via CDP. WebKit uses trusted taps for start and mouse input for flicks. The hosted-browser run and codec simulation leave physical iOS and embedded WebView behavior unverified. The isolated R2 has no baked audio by default. For audible VI playback, use the actual baked objects in a dedicated local media fixture.
