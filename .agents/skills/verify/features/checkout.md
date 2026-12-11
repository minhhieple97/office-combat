# Checkout

## Sub-features

Open a guest order, keep its transfer reference stable, and activate access after confirmation.

## How to get to it (user POV)

Open `/vi` and click `Mở khóa Pro` on a premium case. In a configured environment, the dialog shows a VietQR order and a transfer reference.

## Driving it with Playwright

Run `verify.sh -g 'VietQR dialog'`. Open checkout from the premium `salary-freeze` card. Assert the dialog shows `CSTC` plus 20 hex characters and waits for payment. The fixture delivers one correctly signed local callback. Assert `Đã kích hoạt Pro`. The integration suite verifies that repeated deliveries credit a matching D1 order once and that another guest has separate access.

## Gotchas

The runner adds a premium case only to isolated D1. Checkout requires a premium case and the SePay settings. VietQR image delivery and live SePay behavior require independent checks.

## Support tip

On `/vi`, click `Mời trà đá` in the lobby or finish enough matches for the reminder. Run `verify.sh support-tip.spec.ts` to drive both entries. The tests load all three sample PNGs, exercise both copy paths, verify snooze and opt-out, and finish an English match without showing the invitation. The manual entry stays available after opting out. The browser handles the invitation without calling the payment API.
