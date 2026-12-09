# Checkout

## Sub-features

Open a guest order, keep its transfer reference stable, and activate access after confirmation.

## How to get to it (user POV)

Open `/vi` and click `Mở khóa Pro`. In a configured environment with a paid case, the dialog shows a VietQR order and a transfer reference.

## Driving it with Playwright

Run `verify.sh -g 'VietQR dialog'`. Open checkout from the banner. Assert the dialog shows `CSTC` plus 20 hex characters and waits for payment. The fixture delivers one correctly signed local callback. Assert `Đã kích hoạt Pro`. The integration suite verifies that repeated deliveries credit a matching D1 order once and that another guest has separate access.

## Gotchas

The runner adds a premium case only to isolated D1. Three free cases without a premium case keep checkout closed. VietQR image delivery and live SePay behavior require independent checks.
