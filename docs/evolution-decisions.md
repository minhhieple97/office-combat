# Quyết định phát triển sau MVP

## Bắt bài và Thách đồng nghiệp

Từ hiệp hai, cuộc đối thoại có người thứ ba hoặc để lại dấu vết. Sếp kéo giám đốc vào nhóm, lời đáp của đồng nghiệp được ghi vào biên bản, hoặc HR vào luồng trao đổi. Đối thủ biết giọng bạn vừa dùng. Lặp giọng bị trừ 22 vào hiệu ứng của lá trên cả ba chỉ số. Chuyển sang Cứng rắn có thêm 12 Mục tiêu và 33 Thiện cảm. Chuyển sang Nhún nhường có thêm 12 Mục tiêu và 35 Vị thế. Lá Chiến thuật khi đổi giọng dùng điểm gốc. Sau mỗi lượt, đối thủ bắt theo lá vừa đánh. Chạm giữ một lá để xem lời đáp và thay đổi điểm dự kiến trước khi tung.

Hai bảng điểm thử dùng mức phạt 20 và 22. Bộ kiểm tra duyệt 27 chuỗi lá mỗi hồ sơ theo số liệu seed. Bảng 22 tạo nhiều đường đạt ít nhất 70 cho mỗi hồ sơ. Lá mở màn Chiến thuật vẫn là lựa chọn mạnh trong cả ba hồ sơ. Đường về đích tốt nhất rẽ sang Nhún nhường ở hồ sơ Tin nhắn đêm và Cướp công, hoặc Cứng rắn ở hồ sơ Lương. Hồ sơ Tin nhắn đêm có hai đường cùng đạt 81.

| Hồ sơ | Ba lá Chiến thuật | Điểm cao nhất |
| --- | ---: | ---: |
| Tin nhắn đêm | 34 | 81 |
| Cướp công | 36 | 79 |
| Lương | 36 | 78 |

Điểm giữ thế là chỉ số thấp nhất khi chốt trận. Một cú hích vào Mục tiêu chỉ đáng giá khi Thiện cảm và Vị thế còn đứng vững. Thách đồng nghiệp gửi cùng hồ sơ và một mốc có thể vượt hoặc hòa. Người nhận mở ván riêng, thấy mốc ở màn mở đầu và nhận đối chiếu khi chốt trận. Ảnh chia sẻ dùng QR trỏ trực tiếp đến hồ sơ với cùng mốc. Link chứa hồ sơ, phiên bản luật và điểm đích. Điểm trong link là mốc thử thách tự khai báo.

## Ý tưởng đã bỏ

- Mang Bí Kíp vào trận tạo chênh lệch giữa người gửi và người nhận. Điểm thử thách dựa trên cùng một bộ bài.
- Tính điểm theo thời gian tạo bất lợi cho người đọc chậm hoặc chơi bằng công nghệ hỗ trợ. Người chơi tự quyết định thời điểm tung bài.
- Lời thoại AI, nhánh hội thoại dài và hồ sơ tính cách cần nhiều nội dung và tăng độ trễ. Ba hồ sơ hiện có đủ để kiểm tra tác động của việc đổi giọng.

## Luật chơi, phiên đấu và chia sẻ

- Trình duyệt mở hồ sơ mới theo `pressure-v1`. Nút **Chơi theo luật gốc** và link dấu mộc cũ mở `classic`. API `POST /api/v1/matches` nhận `ruleset` tùy chọn và mặc định `classic`.
- Migration `0001_match_ruleset.sql` thêm cột `ruleset` với mặc định `classic`. Bản ghi cũ giữ lượt, điểm và ID các lá đã chơi. Turn và X-Ray vẫn kiểm tra chủ phiên và lượt hiện tại. Xử lý lượt kết thúc và cấp bí kíp vẫn trong cùng batch D1.
- Domain dùng lá gần nhất trong lịch sử để tính áp lực. Dự báo, lượt thực tế và nhật ký dùng cùng phép cộng và kẹp điểm. API bổ sung `readStyle` và `impact` ở lượt có áp lực, `challengeScore` khi hoàn tất luật mới. Thay đổi này dùng bảng nội dung và audio hiện có. Màn đổi kèo có hiệu ứng Web Audio và tuân theo chế độ âm thanh hiện tại.
- `challenge=pressure-v1.<điểm>` là tham số công khai của hồ sơ, URL vào trận và QR. Trình duyệt chỉ dùng tham số này để hiển thị mốc. API lấy điểm thật từ kết quả của phiên thuộc chủ sở hữu. Link thử thách không có ID trận hay dữ liệu khách.

## Còn cần thử trên máy thật

- Vuốt bằng một tay trong Safari iOS và WebView Zalo. Đo độ mượt lúc banner đổi kèo xuất hiện trên máy yếu và lúc màn hình có thanh điều hướng hệ thống.
- Thử chế độ im lặng, mở audio sau thao tác đầu tiên và chuyển nền rồi quay lại. Chạy WebKit emulated kiểm tra engine và bố cục, phần loa và vòng đời WebView cần thiết bị thật.
- Thử hộp chia sẻ gốc và preview link trong Zalo và Slack sau khi host được cấp quyền công khai. Bộ kiểm tra local đã dùng nhánh sao chép URL và kiểm tra PNG trên Workerd.

## Vào biên bản

Bản Bắt bài đã làm việc đổi giọng có giá trị. Phần mở rộng thử thêm một câu hỏi khác. Khi cuộc trao đổi có người chứng kiến, bạn có nên đưa bằng chứng vào biên bản ngay hay giữ nó đến lượt cuối?

| Hướng | Cái giá |
| --- | --- |
| Sinh tồn qua nhiều hồ sơ | Cần nối kết quả và quyền vào các hồ sơ. Người chơi phải qua cả một trận mới gặp quyết định mới. |
| Suy luận bằng X-Quang | Hợp với thoại ẩn, nhưng một khi biết đáp án, cùng bộ manh mối mất giá trị chơi lại. |
| Đàm phán đếm giờ và biến cố ngẫu nhiên | Tạo áp lực tức thì nhưng người đọc chậm khó so sánh lựa chọn. |
| Vào biên bản và kẹp bằng chứng | Cho xem rõ cái được và cái mất trước khi tung bài. Bí Kíp mở thêm cách xử lý ngay trong ba hồ sơ cũ. |

Từ hiệp hai, bản ghi chung làm thay đổi cái giá của từng lá. Tin nhắn đêm soi Vị thế, Cướp công soi Thiện cảm, Deal lương soi Mục tiêu. Cả hai hiệp còn lại đều trừ 13 vào chỉ số đang bị soi ngoài luật bắt bài. Thẻ Ghi chú đối chiếu trả lại 9 điểm vào chỉ số đó và mất 3 ở một chỉ số khác. Ba Bí Kíp hiện có lần lượt mở Dấu giờ gửi, Lịch sử chỉnh sửa và Lịch hẹn xét lại. Mỗi thẻ cộng 24 vào một chỉ số và trừ 4–6 vào một chỉ số khác. Có thể bỏ qua, kẹp vào hiệp hai hoặc giữ lại cho hiệp ba. Kẹp thẻ là lựa chọn của cùng một lượt với lá đối đáp.

Bản thử duyệt 27 chuỗi giọng, hai thời điểm nộp và bốn loại bằng chứng trên số liệu seed. Điểm giữ thế tối đa khi giữ tay trống là 66 / 58 / 62. Thẻ khởi đầu nâng các mốc lên 75 / 62 / 71. Bí Kíp tương ứng với từng hồ sơ nâng lên 77 / 75 / 73. Nhánh thách đồng nghiệp tiếp tục dùng `pressure-v1` để hai người chơi dùng cùng bộ bài.

### Trạng thái và hợp đồng

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Opening: Start / snapshot owner evidence
    Opening --> Hearing: cast turn 1
    Hearing --> Armed: tap evidence
    Armed --> Hearing: detach
    Armed --> Armed: replace evidence
    Hearing --> Hearing: cast plain turn 2 / advance
    Armed --> Filed: cast with evidence on turn 2
    Hearing --> Completed: cast turn 3 or knockout
    Armed --> Completed: cast with evidence on turn 3 or knockout
    Filed --> Completed: cast turn 3
    Opening --> Completed: knockout
    Armed --> Hearing: reload or switch locale before cast
    Completed --> Ready: replay
```

- `evidence-v1` version hóa cách tính điểm. Classic và `pressure-v1` tiếp tục đọc cùng ba bộ nội dung. Mở hồ sơ từ sảnh dùng luật mới. Link thử thách cũ ghim luật Bắt bài và API khởi tạo cũ vẫn mặc định Classic.
- Domain sở hữu `EvidenceId`, `EvidenceState`, chỉ số bị soi và phép tính điểm. Một phép chiếu phục vụ xem trước, tính lượt thật và dựng nhật ký. Application lấy danh sách Bí Kíp của chủ phiên khi khởi tạo và trả các phương án cùng dự báo đã kẹp trong khoảng 0–100. Giao diện chỉ chọn phương án và trình bày kết quả.
- D1 thêm một cột nullable chứa danh sách được cấp lúc vào trận và biên nhận đã nộp nếu có. `POST .../turn` nhận `evidenceId` tùy chọn. Cùng một ghi có điều kiện kiểm tra chủ phiên, lượt và trạng thái lưu cả lá đáp lẫn bằng chứng. Knock-out đi qua cùng batch chốt dấu mộc và trao Bí Kíp.
- Kẹp thử chỉ nằm ở trình duyệt và được bỏ khi reload hoặc đổi ngôn ngữ. Khi gửi lượt, giao diện khóa thao tác tiếp theo. Lỗi mạng cho phép thử lại. Nếu D1 đã ghi lượt, yêu cầu lặp bị từ chối và màn hình đưa nút tải lại để đọc trạng thái đã lưu. Reload sau khi ghi thành công đọc lượt, biên nhận và nội dung bằng locale mới. URL trận chỉ mở được bằng cookie của khách sở hữu.
- Dùng lại seed VI/EN cho ba hồ sơ. Các nhãn luật và bằng chứng nằm trong hai tệp messages. Hiệu ứng hồ sơ dùng Canvas và Web Audio. API cấp URL thoại VI hoặc EN khi R2 có tệp tương ứng. Trình duyệt thiếu codec vẫn có phụ đề và hiệu ứng tùy chế độ âm thanh.
