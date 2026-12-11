# Checkout

## Sub-features

Open a guest order, keep its transfer reference stable, activate Pro access after webhook confirmation, and unlock the premium dossier card in place.

## How to get to it (user POV)

Open `/vi` (or `/en`) and click `Mở khóa Pro` (`Unlock Pro`) on a locked premium case, or try starting a locked `/[locale]/play/[slug]` directly (403 `PREMIUM_REQUIRED` renders the same checkout trigger). In a configured environment, the dialog shows `49.000 ₫`, a VietQR image, and a transfer reference.

## Driving it with Playwright

Run `.agents/skills/verify/verify.sh -g 'VietQR dialog'`. Open checkout from the locked premium `salary-freeze` card. Assert the dialog shows `CSTC` plus 20 uppercase hex characters (`/^CSTC[A-F0-9]{20}$/`) and waits for payment (`Đang chờ thanh toán…`). The fixture delivers one locally HMAC-SHA256-signed callback. Assert `Đã kích hoạt Pro`, close the dialog (`Đóng`, which triggers `router.refresh()`), assert the `salary-freeze` card unlocks into a playable link (`Lương đóng băng, KPI vẫn chạy`), and confirm `Cài đặt âm thanh` opens afterward. The integration suite verifies that repeated deliveries credit a matching D1 order once and that another guest has separate access.

## Gotchas

The runner adds a premium case (`salary-freeze`) only to isolated D1. Checkout requires at least one premium case and all three SePay settings (`SEPAY_WEBHOOK_SECRET`, `SEPAY_BANK`, `SEPAY_ACCOUNT`). VietQR image delivery and live SePay behavior require independent checks.

## Support tip

The Vietnamese iced-tea sheet is gated off by default unless `NEXT_PUBLIC_SUPPORT_TIP_ENABLED=true` is set at Next.js build time (`verify.sh` sets it and unsets `NEXT_PUBLIC_SUPPORT_TIP_BANK/ACCOUNT/RECIPIENT` so the sample fallback `MB Bank` / `0000000000` / `TAI KHOAN MAU` matches the tests). On `/vi`, click `Mời trà đá` in the lobby hero or finish 4–6 unique matches (`localStorage["arena-support-tip"]`) to trigger the automatic post-match reminder. Run `.agents/skills/verify/verify.sh support-tip.spec.ts` to drive both entries. The tests load all three sample PNGs (`qr-5k.png`, `qr-10k.png`, `qr-custom.png`), exercise both copy paths (`navigator.clipboard.writeText` and `execCommand` fallback), verify dismiss snoozes by `+10` unique matches and `Tôi đã mời rồi 🧊` opts out permanently (`nextPromptAt: null`), confirm an English match records completion without showing the invitation, and verify the lobby `Mời trà đá` entry stays available after opt-out with zero payment API requests.
