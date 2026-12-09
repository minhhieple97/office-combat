# Result and collection

## Sub-features

Read the stamp, copy a playbook template, and reopen earned cards and stamps.

## How to get to it (user POV)

Finish `late-night-ping` with three tactical cards. Then go to `Về sảnh` and select `Tủ bí kíp`.

## Driving it with Playwright

Run `verify.sh -g 'play three turns'`. On the result, open the `Email` tab and click `Sao chép`. Chromium checks clipboard bytes. Both engines check the success toast. Open the collection, reload, select `Dấu mộc`, and verify the negotiation stamp remains unlocked.

## Gotchas

Keep the same browser context between result and collection. A separate context represents a different guest.
