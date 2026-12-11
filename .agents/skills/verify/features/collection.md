# Result and collection

## Sub-features

Read the ending stamp (with scenario-specific stamp titles on `#04`–`#08`), inspect the ruleset debrief (On the Record score/receipt/perk, Read & react Nerve score & target verdict, or Ghost Duel round-by-round trace & dropout note), compare alternative cards in the collapsible **What-If** panel (`Mổ Xẻ Giá Như` / `What if I played a different card?`), copy a Chat/Zalo or Email template, reload or switch locale on `?match=<id>`, and reopen earned playbooks, loadout perks, unlocked exhibits, inline Chat copy, and global stamps in Collection.

## How to get to it (user POV)

To earn `Cao thủ đàm phán` (`MASTER_NEGOTIATOR`) on `late-night-ping` with three tactical cards, select `Chơi theo luật gốc` (`?rules=classic`) before starting (under the default `evidence-v1` rules, repeating Tactical ends in `YES_MAN` / `Thánh ôm việc`). Any completed match unlocks its dossier playbook and upgrades `best_stamp_code` only when a higher-ranked stamp is earned. From the result screen, use `Tủ bí kíp` in the desktop header or return via `Về sảnh` (icon-only on mobile `<1000px`) and select `Tủ bí kíp` in `BottomNav`.

## Driving it with Playwright

Run `.agents/skills/verify/verify.sh -g 'play three turns|playbook unlocks|shares a Ghost Duel|Ghost Duel reveals|ghost ran out'`. On the classic result, open the `Email` tab and click `Sao chép`; Chromium verifies clipboard text via `navigator.clipboard.readText()` and both engines verify the `Đã sao chép` toast. Open `/vi/collection`, verify `Đã sưu tầm 1/8 bí kíp · 1/5 dấu mộc` (and `Dùng trong Vào biên bản · Dấu giờ gửi` after an On the Record finish), reload, select `Dấu mộc`, and verify `Cao thủ đàm phán` remains unlocked. On a finished pressure/Ghost Duel result, expand `What if I played a different card?`, toggle an alternative card (`Split the request`) to check the projected stat deltas (`-51`, `-47`, `-41`), and verify the 3-round Ghost Duel trace and early-dropout notice.

## Gotchas

Keep the same browser context between result and collection; a separate context represents a different guest. Under `NEXT_PUBLIC_SUPPORT_TIP_ENABLED=true`, finishing 4–6 unique Vietnamese matches in one browser context auto-opens the `Phiếu Mời Trà Đá` modal over `ResultView`. Result actions differ by ruleset: `Chia sẻ` appears only on `classic`, `Thách đồng nghiệp` only on `pressure-v1`, and default `evidence-*` results show `Đấu lại hồ sơ này` and `Chơi tiếp` with no share button.
