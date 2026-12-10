# Arena

## Sub-features

Preview and flick a card, use X-Ray, switch locale, and resume a match from its URL.

## How to get to it (user POV)

Open `/vi`, click `Vào trận ngay`, then `Bắt đầu`.

## Driving it with Playwright

Run `verify.sh -g 'play three turns|reload and both locale|voice-free EN'`. Open `X-Quang`, then use `button[data-style="tactical"]` to preview and play. Verify `Hiệp 2/3` after reload and `Round 2/3` after the `English` link, with the same match ID and no second start request. A fresh browser context should see the unavailable message for that URL. Choose the original rules to earn the negotiation stamp with three tactical moves. Under Read & react, verify that repeating the previous style shows a lower forecast. The route Tactical, Accommodating, Tactical ends at 81 in the late-night case.

## Gotchas

Chromium mobile uses a trusted touch flick via CDP. WebKit uses trusted taps for start and mouse input for flicks. The hosted-browser run and codec simulation leave physical iOS and embedded WebView behavior unverified. The isolated R2 has no baked audio by default. For audible VI playback, use the actual baked objects in a dedicated local media fixture.
