# Công Sở Thực Chiến

> **22:30, tối thứ Sáu.** Sếp nhắn nhóm Zalo nhờ sửa gấp file họp thứ Hai. Bạn có ba lá bài và ba hiệp để chốt việc mà vẫn giữ được tối thứ Sáu.

*Workplace Sparring Arena* là game đấu thẻ tình huống công sở bằng tiếng Việt và tiếng Anh. Chạm hoặc giữ lá để xem và nghe thử lời đáp. Vuốt lên để tung chiêu. Mỗi câu trả lời làm đổi **Mục tiêu**, **Thiện cảm** và **Vị thế**.

[Chơi thử](#chơi-thử) · [Luật đấu](#luật-đấu) · [Kiểm chứng](#kiểm-chứng) · [Vận hành Worker](#vận-hành-worker) · [English](#english)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/arena-dark.png">
  <img src="docs/readme/arena-light.png" alt="Hiệp hai trong hồ sơ Tin nhắn Zalo lúc 22:30, với thanh điểm, thông báo Bắt bài, ba lá phản hồi và nhật ký hiệp đấu." width="1440" height="900">
</picture>

## Chơi thử

Dùng Node.js 24 và pnpm 12.23.0 trên máy hỗ trợ Workerd.

```sh
pnpm install --frozen-lockfile
pnpm cf-typegen
pnpm db:migrate:local
pnpm db:seed:local
pnpm dev
```

Mở [sảnh tiếng Việt](http://localhost:3000/vi) hoặc [English lobby](http://localhost:3000/en). Trang gốc chọn theo ngôn ngữ trình duyệt, mặc định tiếng Việt.

1. Vào **Tin nhắn Zalo lúc 22:30** và đánh lá **Chiến thuật**. Sang hiệp hai, cuộc trao đổi vào biên bản và Vị thế bị trừ 13 mỗi lượt.
2. Chạm lá **Nhún nhường** rồi chạm **Ghi chú đối chiếu**. So sánh dự báo trước và sau khi kẹp. Chạm lại để tháo, hoặc vuốt lá đáp để nộp.
3. Chốt trận rồi bấm **Đấu lại hồ sơ này**. Bí Kíp vừa mở đưa thêm **Dấu giờ gửi** vào khay. Thử giữ nó đến lượt cuối.

Để thử bản build trên OpenNext Workerd, chạy lệnh dưới đây sau khi đã migrate và seed. File `.dev.vars.example` bật Turnstile bypass cho preview local khi chưa cấu hình secret.

```sh
test -e .dev.vars || cp .dev.vars.example .dev.vars
pnpm preview --port 8789
```

Mở [http://localhost:8789/vi](http://localhost:8789/vi). Bật **Chỉ hiệu ứng · SFX** trong cài đặt âm thanh để nghe tiếng kẹp giấy và đóng biên bản.

## Luật đấu

| Hồ sơ | Chuyện gì xảy ra |
| --- | --- |
| **#01 · Tin nhắn Zalo lúc 22:30** | Sếp gọi sửa slide ngoài giờ. Việc nào thật sự cần chốt tối nay? |
| **#02 · Chị Vy nhận công trước phòng họp** | Phần phân tích của bạn vừa được người khác nhận công. Cả phòng đang nghe. |
| **#03 · Lương đóng băng, KPI vẫn chạy** | Quản lý nhắc lại chuyện ngân sách, trong khi phạm vi công việc của bạn đã tăng. |
| **#04 · CC cả công ty, giao mình em** | Giám đốc vào nhóm và hỏi ai chịu trách nhiệm chốt số. |
| **#05 · Lịch 1:1 có sẵn đơn nghỉ** | HR mang bản đánh giá ghi ngày trước kỳ đo. |
| **#06 · Sếp lỡ hứa với khách VIP** | Email gốc cho thấy khách chỉ cần một con số. |
| **#07 · Quỹ team bao luôn tăng hai** | Phí phòng karaoke xuất hiện trên hóa đơn quỹ. |
| **#08 · Ký hộ, có gì chị chịu** | Phiếu nhận hàng vừa bị từ chối vẫn hiện trong hệ thống. |

- **Vào biên bản.** Từ hiệp hai, mỗi hồ sơ soi một chỉ số. Kẹp tối đa một bằng chứng mỗi trận vào lá đáp đã chọn. Mọi khách có Ghi chú đối chiếu. Bí Kíp mở thêm bằng chứng cho các trận tiếp theo.
- **Đổi kèo và trang bị.** Hiệp hai của mỗi hồ sơ mới có một biến cố đổi dự báo điểm. Trang bị một Bí Kíp đã mở ở màn vào trận để tự mở X-Quang, đỡ Thiện cảm hoặc thêm điểm khi nộp bằng chứng. [Luật V4 và bảng cân bằng](docs/v4-scenario-expansion-decisions.md)
- **Bắt bài.** Trong cả hai luật mới, đối thủ bắt theo kiểu lá bạn vừa đánh. Lặp kiểu bị trừ 22 điểm vào hiệu ứng của lá trên mỗi chỉ số. Chọn **Chơi Bắt bài** ở màn mở trận để chơi phiên bản dùng cho thử thách.
- **Chốt trận.** Một chỉ số chạm 0 sẽ kết thúc ván. Khi cả ba đạt ít nhất 70, bạn nhận dấu **Cao thủ đàm phán**. Hoàn thành hồ sơ để mở Bí Kíp và mẫu câu liên quan, có thể sao chép cho chat hoặc email.
- **Thách đồng nghiệp.** Trong luật Bắt bài, link chia sẻ mở cùng hồ sơ với mốc là chỉ số thấp nhất ở cuối ván. Ảnh xem trước của link có QR dẫn thẳng vào trận.
- **Luật gốc.** Chọn **Chơi theo luật gốc** ở màn mở trận để dùng cách tính điểm MVP. Phiên đã lưu tiếp tục theo bản luật lúc tạo, kể cả khi tải lại hoặc đổi ngôn ngữ.

[Đọc quyết định cân bằng và giới hạn thiết bị đã kiểm tra](docs/evolution-decisions.md)

## Phiếu Mời Trà Đá

Phiếu mặc định tắt. Để thử với QR mẫu trên tiếng Việt, đặt `NEXT_PUBLIC_SUPPORT_TIP_ENABLED=true` trong `.env.local` rồi khởi động lại `pnpm dev`. Mở **Mời trà đá** trong Sảnh hoặc chơi tới màn Kết quả của ván thứ 4 đến thứ 6. Nếu đóng phiếu tự động, phiếu nhắc lại sau thêm 10 ván. **Tôi đã mời rồi 🧊** tắt nhắc tự động trên trình duyệt đó.

Để dùng VietQR thật, thay ba ảnh PNG dưới đây bằng ảnh do ngân hàng cấp. Giữ nguyên tên file. QR mẫu quét ra chữ để thử giao diện.

| File | Số tiền | Nội dung chuyển khoản |
| --- | --- | --- |
| [`public/images/support/qr-5k.png`](public/images/support/qr-5k.png) | 5.000đ | `MOI TRA DA` |
| [`public/images/support/qr-10k.png`](public/images/support/qr-10k.png) | 10.000đ | `MOI NUOC MIA` |
| [`public/images/support/qr-custom.png`](public/images/support/qr-custom.png) | Để trống | `MOI NUOC` |

Đặt `NEXT_PUBLIC_SUPPORT_TIP_BANK`, `NEXT_PUBLIC_SUPPORT_TIP_ACCOUNT` và `NEXT_PUBLIC_SUPPORT_TIP_RECIPIENT` theo đúng ba ảnh. Các biến này hiển thị công khai. Khi bỏ trống, giao diện dùng dữ liệu mẫu `MB Bank`, `0000000000` và `TAI KHOAN MAU`. Kiểm tra mã bằng ứng dụng ngân hàng trước khi bật cờ cho bản phát hành. Build lại Next.js mỗi khi đổi cờ, tài khoản hoặc ảnh. Phiếu chạy trên trình duyệt và không cần cấu hình SePay.

## Kiểm chứng

Chạy `pnpm test` để kiểm tra kiểu, lint, unit test và integration test. Khi cần kiểm tra cả bản build và trình duyệt, chạy verifier của repo.

```sh
pnpm exec playwright install --with-deps chromium webkit
.agents/skills/verify/verify.sh
```

Verifier chạy lại các kiểm tra đó, dựng một Worker cô lập và chạy Chromium lẫn WebKit ở **375×844** và **1440×900**. Kết quả kiểm thử, kích thước bundle và profile startup local nằm dưới `.audit/`. [Hướng dẫn verifier](.agents/skills/verify/SKILL.md)

## Vận hành Worker

Next.js và OpenNext chạy giao diện và API trên Cloudflare Workers. Luật chơi nằm trong [Domain](src/domain), D1 lưu nội dung và phiên đấu, KV cache danh sách hồ sơ, còn R2 phục vụ giọng đã bake. [Đặc tả kỹ thuật](requirements.md)

<details>
<summary><strong>Phiên chơi, API và lưu trữ</strong></summary>

- Điều hướng trình duyệt tạo cookie khách HttpOnly trước khi chơi hoặc checkout. API client có thể nhận cookie bằng `POST /api/v1/matches` và gửi lại khi đánh bài hoặc dùng X-Quang. URL chơi giữ ID trận để cùng khách có thể tải lại hoặc chuyển ngôn ngữ. Slug hồ sơ dùng chung giữa hai ngôn ngữ.
- `POST /api/v1/matches` nhận `ruleset` tùy chọn và mặc định `classic`. Trình duyệt mặc định dùng `evidence-v1` cho ba hồ sơ cũ và `evidence-v2` cho năm hồ sơ mới. Chọn Bí Kíp đã mở trước trận gửi thêm `loadoutId` và dùng `evidence-v2`. Migration `0002_match_evidence.sql` thêm cột nullable lưu bằng chứng được cấp và lượt đã nộp. `POST /api/v1/matches/[id]/turn` nhận `evidenceId` tùy chọn cùng lá đáp.
- Lượt trùng hoặc đã cũ trả `409 INVALID_TURN`. D1 kiểm tra chủ phiên, trạng thái và số hiệp trước khi ghi. Chốt trận và cấp Bí Kíp chạy trong cùng batch. Khi chơi lại, dấu mạnh hơn mới thay dấu đã lưu.
- Ba chỉ số được kẹp trong 0–100. Khi nhiều chỉ số cùng chạm 0, thứ tự chọn dấu là Mục tiêu, Thiện cảm, Vị thế. Sau khi xét điều kiện Cao thủ đàm phán, cùng thứ tự áp dụng cho mức dưới 30. Các ván còn lại nhận dấu **Sống sót**.
- KV cache danh sách hồ sơ trong năm phút. D1 giới hạn mười lượt tổng hợp giọng mỗi IP mỗi phút, kể cả khi gọi đồng thời. KV cache các cửa sổ đã hết lượt.
- `POST /api/v1/webhooks/payment` kiểm tra HMAC-SHA256 và trả `{"success":true}` sau khi xử lý sự kiện hợp lệ. Hệ thống đối chiếu tài khoản nhận, mã đơn và số tiền. ID sự kiện nhà cung cấp duy nhất chặn việc dùng lại sự kiện cho đơn khác. Checkout cần tài khoản đã cấu hình và hồ sơ Pro. `GET /api/v1/payment` đọc quyền của khách. [SePay webhook authentication](https://developer.sepay.vn/en/sepay-webhooks/xac-thuc)
- `NEXT_PRIVATE_MINIMAL_MODE=1` cho phép request handler của Next.js chạy trên Workerd mà không cần đọc middleware manifest từ đĩa. OpenNext chạy middleware ngôn ngữ trước handler. [OpenNext runtime issue](https://github.com/opennextjs/opennextjs-cloudflare/issues/1232)

</details>

<details>
<summary><strong>D1, R2 và cấu hình production</strong></summary>

- Điền ID của `DB` và `APP_KV` trong [wrangler.jsonc](wrangler.jsonc). Tạo hai bucket riêng tư `MEDIA_BUCKET` và `NEXT_INC_CACHE_R2_BUCKET`. Với D1 mới, chạy migration rồi nạp sáu bảng nội dung.
- Đặt `TURNSTILE_SITE_KEY` trong Wrangler và `TURNSTILE_SECRET_KEY` dưới dạng Worker secret cho hostname production. Giữ `TURNSTILE_ALLOW_LOCAL` ở `false` hoặc để trống.
- Tám hồ sơ seed đều miễn phí. Trước khi bật checkout live, chuẩn bị nội dung trả phí và cách khôi phục quyền. Đặt `SEPAY_BANK`, `SEPAY_ACCOUNT` và secret `SEPAY_WEBHOOK_SECRET`. Đăng ký webhook JSON có HMAC-SHA256 tới `/api/v1/webhooks/payment` cho cùng tài khoản nhận. Mã thanh toán dùng tiền tố `CSTC` và 20 ký tự chữ hoặc số. Thử chốt đơn và gửi lại webhook trong SePay Test Mode. [SePay webhook integration](https://developer.sepay.vn/en/sepay-webhooks/tich-hop-webhook)
- Cấu hình biến `CLOUDFLARE_ACCOUNT_ID` và secret `CLOUDFLARE_API_TOKEN` trong GitHub environment `production`. Khi phát hành, chạy workflow thủ công trên `main` với `deploy=true`, rồi kiểm tra startup và request CPU trên Cloudflare. [Workflow](.github/workflows/ci-cd.yml)

Để nạp nội dung vào D1 production mới, xuất sáu bảng từ database local. Sắp xếp các lệnh `INSERT` để bảng cha được nạp trước bảng con. Wrangler xuất bảng theo thứ tự riêng, nên file xuất thẳng có thể bị D1 từ chối vì khóa ngoại.

```bash
pnpm db:migrate:local
pnpm db:seed:local
mkdir -p .audit
pnpm exec wrangler d1 export DB --local --no-schema \
  --table scenarios scenario_translations scenario_turns scenario_turn_translations turn_cards turn_card_translations \
  --output .audit/release-content.sql
for table in scenarios scenario_translations scenario_turns scenario_turn_translations turn_cards turn_card_translations; do
  grep "^INSERT INTO \"$table\"" .audit/release-content.sql
done > .audit/release-content-ordered.sql
pnpm exec wrangler d1 migrations apply DB --remote
pnpm exec wrangler d1 execute DB --remote --file .audit/release-content-ordered.sql
```

</details>

<details>
<summary><strong>Giọng đọc, Gemini và bake Opus</strong></summary>

Mặc định `LLM_PROVIDER=none` và `VOICE_PROVIDER=static_r2`. Để dùng giọng có sẵn trên R2 riêng tư, giữ `PUBLIC_R2_CDN_URL` trống. Route `/media/voice` phục vụ cùng origin và hỗ trợ byte range. Lượt VI hoặc EN thiếu clip giọng vẫn có chữ và SFX. Trình duyệt thiếu Ogg Opus bỏ qua clip đó.

- Để bật Gemini, đặt `LLM_PROVIDER=gemini` và secret `GEMINI_API_KEY`. Adapter hiện dùng `gemini-3.5-flash-lite`. [Gemini model deprecations](https://ai.google.dev/gemini-api/docs/deprecations#gemini-2.5-flash-models)
- Để tổng hợp giọng VI trực tiếp, đặt `VOICE_PROVIDER=zerotts` và `ZEROTTS_API_URL` thành URL đầy đủ của endpoint. `ZEROTTS_API_TOKEN` là bearer token tùy chọn. Adapter gửi `text`, `voice`, `audio_temperature`, `cfg_scale` và nhận WAV, Ogg/Opus hoặc MP3. Cache key do server tạo. [Upstream ZeroTTS](https://github.com/zeroweight-ai/ZeroTTS)

Cài ZeroTTS 0.1.5 trong Python virtual environment và dùng FFmpeg hỗ trợ `libopus`.

```sh
python -m pip install zerotts==0.1.5
python scripts/bake-voices-zerotts.py --manifest
```

Để bake năm hồ sơ mới, chọn từng slug bằng `--scenario`. Script đọc seed D1 và tạo Opus mono 32 kbps dưới `baked-voices/voices/vi/`. Script bỏ qua clip đã có trên đĩa rồi in lệnh R2 cho các clip vừa tạo. Dùng `--model /path/to/model` để chọn model local hoặc `--limit 1` để thử với một clip còn thiếu.

```sh
mkdir -p .audit
python scripts/bake-voices-zerotts.py --output baked-voices \
  --scenario cc-all --scenario pip-trap --scenario vip-deadline \
  --scenario team-fund --scenario rubber-stamp >> .audit/new-voice-uploads.sh
```

Giữ danh sách lệnh để dùng lại nếu upload gián đoạn. Đổi `--remote` thành `--local` trong lệnh R2 để thử route media ở preview. Các clip tiếng Anh có thể được bake riêng vào các key `voices/en/` đã khai báo trong dữ liệu.

</details>

## English

**Workplace Sparring Arena** is a bilingual, zero-typing office card game. Tap to preview a reply and flick to play it. In **On the Record**, scrutiny hits one stat from round two. Clip one exhibit to a reply and preview the trade before you file it. Playbooks unlock more exhibits for the next match.

Follow the commands under [Play locally](#chơi-thử), then open the [English lobby](http://localhost:3000/en). For a coworker challenge, pick **Read & react** in **The 10:30 PM Slack ping**. Tactical, Accommodating, Tactical sets an **81/100** target.
