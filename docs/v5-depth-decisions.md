# V5 · Đấu Bóng và Mổ Xẻ Giá Như

Chọn hướng tự chủ với hai tính năng trên tám hồ sơ V4. **Đấu Bóng (Ghost Duel)** cho lời thách đồng nghiệp diễn biến qua từng hiệp. **Mổ Xẻ Giá Như** cho người chơi thử một lá khác ngay sau khi thấy kết quả. Đây là giả thuyết về động lực chia sẻ và đấu lại, cần dữ liệu sử dụng để đo hiệu quả.

| Phương án | Quyết định |
| --- | --- |
| Đấu Bóng + Giá Như | Tận dụng ba hiệp và lịch sử đã có. Người nhận thấy một nước cụ thể để đuổi theo. Người chơi thấy một nước cụ thể để thử lại. |
| Ca trực ba trận | Tối đa chín lượt từ lời thách đến kết quả. Điểm xuyên trận và hồi phục cần thêm trạng thái lưu, cân bằng và cách tiếp tục ca dở. |
| Xoay một hồ sơ theo ngày | Tạo lịch quay lại. Sau một vòng tám hồ sơ, luật và quyết định trong trận vẫn lặp. |
| Phòng tập Gemini và khôi phục Pro | Giải quyết nhu cầu nội dung mới và quyền truy cập trả phí. Cần vận hành nhà cung cấp và mở rộng bề mặt thanh toán. |

## Hợp đồng

- **Domain.** Một lượt phát lại nhận hồ sơ, bộ luật, dãy lá theo hiệp và biên nhận gốc. Lượt gọi cùng `ArenaStateMachine` với trận thật. Nhánh Giá Như thay đúng một lá, giữ Bí Kíp, bằng chứng cùng hiệp và các lượt sau đã ghi. Nếu đi xa hơn trận gốc, hiển thị điểm đến hết lịch sử có sẵn và báo còn hiệp tiếp.
- **D1 và API.** Dùng lịch sử, bộ luật, Bí Kíp và biên nhận đã lưu. Bốn migration V4 đủ cho V5. Kết quả `POST /api/v1/matches/[id]/turn` có thêm `whatIf`, `whatIfStamps` khi có tên dấu riêng và `ghostQuery` ở trận Bắt bài đủ điều kiện. Resume dựng cùng kết quả theo locale đang xem. Nếu dữ liệu hồ sơ hiện tại không tái tạo được điểm và Dấu Mộc đã lưu, màn kết quả vẫn dùng giá trị gốc và ẩn Giá Như.
- **Chia sẻ.** `challenge=ghost-v1.tst` chứa chuỗi giọng đáp Bắt bài của một hồ sơ miễn phí. Server phát lại để tính điểm thấp nhất trong từng hiệp, lấy điểm hiệp cuối làm mốc và loại chuỗi thiếu hoặc thừa lượt. URL công khai có thể được giải mã và không chứng nhận danh tính. Trang nhận lời thách và QR dùng cùng chuỗi. Hồ sơ Pro giữ link mốc điểm để lời đáp chỉ xuất hiện sau kiểm tra quyền chơi. Link `challenge=pressure-v1.81` tiếp tục mở trận Bắt bài theo mốc cũ.
- **Giao diện.** Biên nhận cạnh tay bài hiện lá đã đánh của Bóng và chênh điểm sau khi server chấp nhận lượt. Khi người chơi dừng sớm, màn kết quả chỉ mở tới lượt họ đã chốt. Khi Bóng dừng trước, màn kết quả ghi hiệp Bóng dừng. Giá Như dùng một mục mở trước Bí Kíp, với hai lá thay thế cho mỗi hiệp đã chơi. Các cụm dùng token màu hiện có, không phát thêm âm thanh và không thêm chuyển động.

## Cây điểm

Chạy lại bộ duyệt V4 trên D1 đã seed. 56 cấu hình, 8.216 nhánh kết thúc, điểm, Dấu Mộc và các đường tối ưu đều trùng báo cáo V4. Bộ duyệt Ghost đi qua 184 nhánh Bắt bài, xác nhận mỗi trạng thái đang chơi có ba lá hợp lệ và điểm phát lại khớp điểm gốc ở từng hiệp. Lặp một giọng trong Bắt bài đạt tối đa 36 điểm. Các hồ sơ có những chuỗi tối ưu khác nhau và giao của các tập chuỗi này rỗng. V5 dùng công thức điểm V4 làm mốc kiểm tra cân bằng.

| Hồ sơ | Nhánh Bắt bài | Điểm cao nhất | Chuỗi tối ưu |
| --- | ---: | ---: | --- |
| Tin nhắn đêm | 23 | 81 | `tst`, `tsh` |
| Chị Vy nhận công | 23 | 79 | `tst` |
| Deal lương | 23 | 78 | `tht` |
| CC cả công ty | 23 | 94 | `ths` |
| Lịch 1:1 | 23 | 81 | `tst` |
| Khách VIP | 23 | 79 | `tsh` |
| Quỹ team | 23 | 92 | `tht` |
| Ký hộ | 23 | 84 | `ths` |

`h` là Cứng rắn, `s` là Nhún nhường, `t` là Chiến thuật.

```sh
pnpm test:integration scenario-balance --reporter=json --outputFile=.audit/v5-balance.json
```

Kiểm tra tương thích dùng bản Workerd đã build từ V4 để bắt đầu trận `evidence-v1` và nộp Ghi chú đối chiếu ở hiệp hai. V5 mở lại chính hàng D1 đó ở tiếng Anh, giữ biên nhận và chốt ba chỉ số 95/81/65. Kết quả trả thêm ba hiệp Giá Như. Hai ảnh chia sẻ được giải mã để xác nhận QR giữ nguyên truy vấn của link 81 điểm và link Đấu Bóng.

## Vì sao WebKit chậm

Lần verify cuối của V4 đo 30,42 giây ở bài chia sẻ và 49,62 giây ở bài bố cục trên WebKit desktop. Chạy lại trên `b6964f2` với trace đo 34,69 và 56,23 giây. Bài chia sẻ làm cả trận gửi, trận nhận, render ảnh OG và chụp hai ảnh trong cùng bài. Trace ghi 16,89 giây trong các thao tác click cấp trình duyệt và 2,35 giây chụp ảnh. Bài bố cục điều hướng 18 lần với `networkidle`. Mỗi lần chờ ít nhất 500 ms sau khi mạng yên, kể cả khi hồ sơ đã sẵn sàng.

Bản tách trên cùng build V4 chạy bài mốc 81 điểm trong 6,2 giây và bài PNG trong 1,0 giây. Kiểm tra bố cục tách VI sáng và EN tối, chạy lần lượt 16,7 và 17,0 giây. Mỗi lượt đợi tiêu đề và trạng thái giao diện cụ thể. Vẫn duyệt đủ tám hồ sơ, bộ lọc, năm biến cố, ba lá và lỗi console. Bài chia sẻ V5 kiểm tra URL phát từ trận thật. Các lần đo này dùng cùng WebKit qua loopback, một worker. Trace bật ở lượt tái hiện V4 và tắt ở lượt kiểm tra bản tách.

Lần thử hai worker cùng dùng WebKit từ xa cho thấy một lỗi riêng ở sảnh. Trace ghi giá trị bộ lọc đã đổi trong DOM nhưng React chưa gắn sự kiện, nên danh sách vẫn đủ tám hồ sơ. Sảnh khóa fieldset trong HTML ban đầu và bật bộ lọc sau hydration. Bài test giữ tạm file JavaScript của sảnh để kiểm tra trạng thái khóa, rồi thả file và thực hiện lọc thật.

CI trên WebKit Linux ghi lỗi RSC khi bài duyệt hồ sơ rời trang và hủy request tải trước. Commit `24a794c` tắt tải trước trên liên kết quay sảnh. Lượt CI kế tiếp ghi nhận cùng hiện tượng ở request tải trước của một thẻ hồ sơ trên sảnh. Hai bài duyệt bố cục giờ trả 204 cho request RSC có header tải trước cùng origin. Điều hướng trực tiếp, request chơi thật và kiểm tra lỗi console vẫn hoạt động trong hai bài. Các bài điều hướng bằng liên kết giữ cấu hình tải trước của ứng dụng.

## Kết quả trên OpenNext

| Chỉ số | V4 | V5 |
| --- | ---: | ---: |
| Unit / integration / Playwright | 72 / 17 / 68 | 79 / 18 / 92 |
| Coverage lõi | 100% | 100% |
| Worker dry-run | 8.485,77 KiB | 8.495,85 KiB |
| Worker gzip | 2.006,26 KiB | 2.008,55 KiB |
| Startup CPU active ngay trong verifier | 224,6 ms | 541,3 ms |
| Startup CPU active khi máy rảnh, trung vị sáu lượt mỗi bản | 189,4 ms | 188,3 ms |
| WebKit desktop, chia sẻ mốc và ảnh | 30,42 giây | 7,12 giây nhận lời thách và 0,81 giây ảnh |
| WebKit desktop, bố cục | 49,62 giây | 18,91 giây VI sáng và 21,51 giây EN tối |

Lần verify `.audit/verify.JrbWuf/` thoát mã 0. Playwright qua 23 bài trên mỗi cấu hình Chromium và WebKit ở 375×844 và 1440×900, với 0 bài bỏ qua hoặc chạy lại vì flake. React Doctor quét 23 file thay đổi và báo 0 chẩn đoán. Số đo WebKit tính theo từng bài sau khi tách.

Startup trong verifier có một mẫu V5 cao, với 525,1 ms ở khung tải module trong profile. Lượt đối chiếu kế tiếp cho trung vị 217,0 / 242,6 ms trên cùng một lõi. Sau khi dừng relay và WebKit, lượt đo nguồn giống nhau trên lõi cố định, đảo thứ tự V4 và V5, cho khoảng 187,5–208,4 ms ở V4 và 186,0–202,0 ms ở V5. Gzip tăng 2,29 KiB. Hai bundle đo sau cùng cho kết quả startup gần nhau khi máy rảnh. Các số đo mô tả Workerd local.

Bằng chứng lưu trong `.audit/verify.JrbWuf/`, `.audit/verify.0KqrLl/startup-counterbalanced-idle.tsv`, `.audit/v5-balance.json`, `.audit/v5-react-doctor.log` và `.audit/v5-diff-stat.txt`.

## Bản đồ review code

| Câu hỏi review | Mở mã |
| --- | --- |
| Phát lại dùng đúng luật, bằng chứng và mốc knock-out? | [match-replay.ts](../src/domain/engine/match-replay.ts) và [match-replay.test.ts](../tests/unit/match-replay.test.ts) |
| Link cũ, link Ghost và quyền Pro được xử lý ở đâu? | [challenge.dto.ts](../src/application/dtos/challenge.dto.ts), [trang nhận lời thách](../src/app/%5Blocale%5D/arena/%5Bslug%5D/page.tsx), [route ảnh QR](../src/app/%5Blocale%5D/arena/%5Bslug%5D/share-image/route.ts) |
| Kết quả và nhật ký tiếp tục từ dữ liệu V4 thế nào? | [complete-match.usecase.ts](../src/application/use-cases/complete-match.usecase.ts) và [resume-match.usecase.ts](../src/application/use-cases/resume-match.usecase.ts) |
| Khi nào người chơi thấy dấu vết và chọn được lá khác? | [GhostReceipt.tsx](../src/modules/arena/GhostReceipt.tsx), [WhatIfPanel.tsx](../src/modules/arena/WhatIfPanel.tsx), [depth.spec.ts](../tests/e2e/depth.spec.ts) |
| WebKit đợi gì và cây điểm được kiểm tra ra sao? | [LobbyView.tsx](../src/modules/lobby/LobbyView.tsx), [evolution.spec.ts](../tests/e2e/evolution.spec.ts), [expansion.spec.ts](../tests/e2e/expansion.spec.ts), [scenario-balance.integration.test.ts](../tests/integration/scenario-balance.integration.test.ts) |

## Chơi thử trên OpenNext

1. Dùng Node 24, chạy `pnpm db:migrate:local`, `pnpm db:seed:local` và `pnpm preview --port 8789 --var TURNSTILE_ALLOW_LOCAL:true`. Mở `http://localhost:8789/vi/play/late-night-ping?rules=pressure-v1`.
2. Bấm **Bắt đầu**. Đánh **Chiến thuật → Nhún nhường → Chiến thuật** để chốt 81 điểm.
3. Mở **Mổ Xẻ Giá Như**. Ở hiệp hai, bấm **Tách việc gấp** để xem điểm sẽ tụt trên cả ba chỉ số.
4. Bấm **Thách đồng nghiệp** và mở link ở cửa sổ riêng. Bấm **Nhận lời thách**, vào trận rồi đánh một lá. Bóng lật lá hiệp một. Tải lại hoặc đổi ngôn ngữ để thấy biên nhận hiệp đã chơi.
