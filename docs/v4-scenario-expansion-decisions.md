# Hồ sơ V4 và cây quyết định

V4 thêm năm hồ sơ. Người chơi vẫn chạm để xem trước, vuốt hoặc bấm để tung một lá mỗi hiệp. Hai quyết định mới nằm ngay trong luồng đó. Trước trận, chọn tối đa một Bí Kíp đã mở. Sang hiệp hai, đọc biến cố và cân nhắc đổi giọng hoặc giữ bằng chứng đến hiệp cuối.

| Hồ sơ mới | Thể thức và biến cố ở hiệp 2 | Lá được lợi | Bí Kíp mở sau trận |
| --- | --- | --- | --- |
| #04 · CC cả công ty, giao mình em | Nhóm chat. Giám đốc Lan vào luồng và hỏi tên người chốt số. | Cứng rắn, Vị thế | Bảng giao việc có tên · nộp bằng chứng |
| #05 · Lịch 1:1 có sẵn đơn nghỉ | Quay xe. HR vào phòng và thấy ngày đánh giá có trước ngày giao chỉ tiêu. | Chiến thuật, Mục tiêu | Xác nhận đã nhận · X-Quang |
| #06 · Sếp lỡ hứa với khách VIP | Quay xe. Email gốc cho thấy khách chỉ cần con số đã đối soát. | Chiến thuật, Mục tiêu | Giao phần khách đang đợi · đỡ Thiện cảm |
| #07 · Quỹ team bao luôn tăng hai | Đối đáp. Hóa đơn lộ khoản phòng riêng trong cột tiền quỹ. | Cứng rắn, Thiện cảm | Tách bill theo người đi · đỡ Thiện cảm |
| #08 · Ký hộ, có gì chị chịu | Quay xe. Hệ thống giữ một lần từ chối trên phiếu nhận hàng. | Chiến thuật, Vị thế | Xác minh trước khi ký · nộp bằng chứng |

Mỗi hồ sơ mới có năm tên Dấu Mộc theo hậu quả trong câu chuyện, một Bí Kíp, mẫu chat và mẫu email. Ví dụ ở hồ sơ ký hộ, mất Vị thế nhận **Tên bạn trên phiếu**. Đàm phán thành công nhận **Đủ đâu duyệt đó**. D1 giữ nguyên năm mã kết quả dùng khi so độ mạnh, ghi Tủ Bí Kíp và chia sẻ. Trang kết quả, Tủ Bí Kíp và ảnh chia sẻ lấy tên theo ngôn ngữ.

## Luật và lưu trữ

- D1 lưu thể thức, chủ đề và `ruleset_version` trên hồ sơ. Tên người chứng kiến, lời dẫn biến cố và tên Dấu Mộc nằm ở bảng dịch. Chỉ số và giọng được lợi nằm ngoài bảng dịch, nên thiếu lời dẫn vẫn cho cùng dự báo và điểm kết toán.
- Hồ sơ mới mở theo `evidence-v2`. Hiệp 2 cộng 10 vào chỉ số ghi trên biến cố nếu đánh đúng giọng, hoặc trừ 6 nếu chọn giọng khác. Bắt bài, chỉ số bị soi và quy tắc kẹp một bằng chứng vẫn tính cùng lượt. Avatar nhân chứng dùng chung khung SVG, với phụ kiện và biểu cảm lấy từ cấu hình.
- `POST /api/v1/matches` giữ mặc định Classic. Vào biên bản ở ba hồ sơ cũ mặc định `evidence-v1`, còn chọn mang Bí Kíp sẽ tạo phiên `evidence-v2`. Người chơi phải sở hữu Bí Kíp tại thời điểm vào trận. Phiên lưu hiệu lực đã chọn, còn nhật ký dựng lại từ lịch sử, luật đã chốt và biên nhận.
- **X-Quang** tự mở suy nghĩ hiệp hai và giữ lời thoại NPC trên màn hình. **Đỡ Thiện cảm** bù tối đa 8 điểm khi lá hiệp hai gây giảm ròng Thiện cảm. **Nộp bằng chứng** cộng 5 vào chỉ số bị soi khi nộp thật. Ghi chú và bằng chứng đã mở vẫn có khay riêng.
- Link `challenge=pressure-v1.81` ghim bộ luật Bắt bài như trước. Mọi trận Bắt bài và Classic dùng cùng bộ luật dù người chơi đã mở bao nhiêu Bí Kíp. Hồ sơ mới dùng ba chỉ số và cùng công thức điểm thấp nhất khi gửi thử thách.
- Migration `0003_scenario_expansion.sql` thêm cột vào bảng cũ. Phiên đã lưu giữ luật, lịch sử và điểm. Nội dung năm hồ sơ chỉ được import bởi seed và công cụ kiểm tra. Worker đọc theo locale từ D1. R2 kiểm tra có vật thể trước khi trả URL giọng, nên hồ sơ chưa bake vẫn dùng phụ đề và Web Audio.

Biến cố giữ thời điểm cố định để đọc và đánh giá được trước khi vuốt. Nhân chứng hoặc manh mối thay đổi theo tình huống mà vẫn giữ cùng ba giọng đáp. Chuẩn hóa thử thách bằng `pressure-v1` giữ được giá trị sưu tầm ở trận thường và điểm so sánh chung ở trận gửi đồng nghiệp.

## Cân bằng cây điểm

Bộ kiểm tra đọc đủ tám hồ sơ từ D1 đã migrate và seed. Lần đo cuối duyệt 8.216 nhánh kết thúc trong 56 cấu hình. Nó gọi `ArenaStateMachine` cho cả ba lựa chọn tại mỗi nút. Nhánh dừng ngay khi có knock-out. Ở Vào biên bản, nó duyệt cả giữ tay trống và nộp từng bằng chứng được cấp, ở mỗi hiệp còn hợp lệ. Tất cả ba hiệu lực bị động được duyệt riêng, mỗi hiệu lực là một cấu hình. Điểm trong bảng là chỉ số thấp nhất của ba thanh lúc kết thúc.

| Hồ sơ | Classic cao nhất trước → sau | Bắt bài thấp / trung vị / cao | Bắt bài cao nhất trước → sau | Ba lần cùng giọng cao nhất trong Bắt bài | Vào biên bản v1 → v2, không trang bị | V2 cao nhất có trang bị |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| #01 · Tin nhắn đêm | 78 → 78 | 0 / 45 / 81 | 81 → 81 | 34 | 77 → 77 | 77 |
| #02 · Chị Vy nhận công | 80 → 80 | 0 / 45 / 79 | 79 → 79 | 36 | 75 → 75 | 80 |
| #03 · Deal lương | 80 → 80 | 0 / 44 / 78 | 78 → 78 | 36 | 73 → 73 | 76 |
| #04 · CC cả công ty | 72 → 70 | 0 / 46 / 94 | 100 → 94 | 5 | 94 → 100 | 100 |
| #05 · Lịch 1:1 | 71 → 71 | 0 / 29 / 81 | 81 → 81 | 20 | 83 → 77 | 82 |
| #06 · Khách VIP | 72 → 71 | 0 / 29 / 79 | 79 → 79 | 15 | 77 → 77 | 81 |
| #07 · Quỹ team | 71 → 71 | 0 / 40 / 92 | 92 → 92 | 13 | 90 → 94 | 94 |
| #08 · Ký hộ | 74 → 74 | 0 / 51 / 84 | 84 → 84 | 3 | 82 → 82 | 87 |

Cột v1 và v2 dùng cùng dữ liệu thẻ sau cân bằng và toàn bộ bằng chứng, gồm Ghi chú cùng ba bằng chứng đã mở từ hồ sơ cũ. Cột Classic và Bắt bài so bộ số liệu đầu tiên với bộ sau ba lần thử. Trung vị tính trên các đường kết thúc thực tế, mỗi đường tính một lần. Bắt bài có 23 đường kết thúc ở mỗi hồ sơ, tính cả knock-out sớm. Mỗi hồ sơ mới có đủ năm mã Dấu Mộc trong mọi cấu hình đã duyệt. Hai hồ sơ Bắt bài cũ có bốn mã như trước. Classic giữ đường ba lá Chiến thuật của bộ cũ. Ba lá cùng giọng ở mỗi hồ sơ mới đều dưới 70 trong Classic. Ở Bắt bài và mọi cấu hình Vào biên bản, đánh một giọng luôn cho điểm thấp hơn đường tốt nhất.

| Thử | Quan sát | Quyết định |
| --- | --- | --- |
| CC, hiệp 2, Cứng rắn giảm Mục tiêu từ +14 còn +3 | Bắt bài 100 → 94. Classic vẫn có đường đạt 70. | Giữ |
| VIP, hiệp 3, Chiến thuật giảm mức trừ Mục tiêu từ −18 còn −13 | Vẫn thiếu dấu Đứt cầu. Nhánh Cứng rắn → Chiến thuật → Chiến thuật của thử nghiệm vẫn dưới 30 Mục tiêu. | Hoàn nguyên |
| VIP, hiệp 3, Cứng rắn trừ thêm 1 Thiện cảm | Nhánh Chiến thuật → Cứng rắn → Cứng rắn rơi từ 30 xuống 29 Thiện cảm. Đủ năm dấu, mốc thử thách vẫn là 79. | Giữ |

Chạy lại bảng từ dữ liệu hiện tại.

```sh
pnpm test:integration scenario-balance --reporter=json --outputFile=.audit/v4-balance.json
jq '.testResults[0].assertionResults[0].meta.balance' .audit/v4-balance.json
```

Bản thoại đã qua một lượt viết, một lượt đọc độc lập và phép kiểm tra độ dài trên D1. Tiêu đề lá dài nhất 22 ký tự, lời xem trước 90, lời NPC 83, suy nghĩ X-Quang 82 và tên Dấu Mộc 24. Bản dịch giữ các chi tiết như khoản tăng hai, hạn 17 giờ và số thùng còn thiếu. Lời dẫn hồ sơ ký hộ dùng “Kho vẫn chưa chốt số” vì nhánh X-Quang đã cho thấy kho ghi thiếu hai thùng.

## Kiểm chứng trên OpenNext

Lần verify cuối qua 72 unit, 17 integration và 68 bài Playwright trên Chromium và WebKit ở 375×844 và 1440×900. Coverage Domain và Application đạt 100% ở statements, branches, functions và lines. React Doctor báo 0 chẩn đoán trên diff. Hai bài bố cục WebKit từng gặp request tải trước bị hủy khi điều hướng liên tục. Bài test cuối đợi mỗi trang tải ổn định và giữ kiểm tra lỗi trình duyệt. Lần chạy cuối dùng `--workers=1 --timeout=90000` vì máy đang chạy tác vụ render khác.

Wrangler dry-run đo 8.485,77 KiB và 2.006,26 KiB gzip. So với mốc Comedy Juice, chênh lệch là +23,06 KiB và +5,93 KiB gzip. Startup Workerd local đo 224,6 ms CPU active trong cửa sổ 247,9 ms. Đây là một lần đo của mỗi phiên bản trên máy local. Log, ảnh và profile nằm trong `.audit/verify.pIelmv/`.
