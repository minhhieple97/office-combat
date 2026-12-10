# Quyết định phát triển sau MVP

## Bắt bài và Thách đồng nghiệp

Từ hiệp hai, cuộc đối thoại có người thứ ba hoặc để lại dấu vết. Sếp kéo giám đốc vào nhóm, lời đáp của đồng nghiệp được ghi vào biên bản, hoặc HR vào luồng trao đổi. Đối thủ biết giọng bạn vừa dùng. Lặp giọng bị trừ 22 vào hiệu ứng của lá trên cả ba chỉ số. Chuyển sang Cứng rắn có thêm 12 Mục tiêu và 33 Quan hệ. Chuyển sang Nhún nhường có thêm 12 Mục tiêu và 35 Ranh giới. Lá Chiến thuật khi đổi giọng dùng điểm gốc. Sau mỗi lượt, đối thủ bắt theo lá vừa đánh. Chạm giữ một lá để xem lời đáp và thay đổi điểm dự kiến trước khi tung.

Hai bảng điểm thử dùng mức phạt 20 và 22. Bộ kiểm tra duyệt 27 chuỗi lá mỗi hồ sơ theo số liệu seed. Bảng 22 tạo nhiều đường đạt ít nhất 70 cho mỗi hồ sơ. Lá mở màn Chiến thuật vẫn là lựa chọn mạnh trong cả ba hồ sơ. Đường về đích tốt nhất rẽ sang Nhún nhường ở hồ sơ Tin nhắn đêm và Cướp công, hoặc Cứng rắn ở hồ sơ Lương. Hồ sơ Tin nhắn đêm có hai đường cùng đạt 81.

| Hồ sơ | Ba lá Chiến thuật | Điểm cao nhất |
| --- | ---: | ---: |
| Tin nhắn đêm | 34 | 81 |
| Cướp công | 36 | 79 |
| Lương | 36 | 78 |

Điểm giữ thế là chỉ số thấp nhất khi chốt trận. Một cú hích vào Mục tiêu chỉ đáng giá khi Quan hệ và Ranh giới còn đứng vững. Thách đồng nghiệp gửi cùng hồ sơ và một mốc có thể vượt hoặc hòa. Người nhận mở ván riêng, thấy mốc ở màn mở đầu và nhận đối chiếu khi chốt trận. Ảnh chia sẻ dùng QR trỏ trực tiếp đến hồ sơ với cùng mốc. Link chứa hồ sơ, phiên bản luật và điểm đích. Điểm trong link là mốc thử thách tự khai báo.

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
