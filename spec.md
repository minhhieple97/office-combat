# TÀI LIỆU ĐẶC TẢ YÊU CẦU SẢN PHẨM (PRD)

**Tên dự án (Dự kiến):** Công Sở Thực Chiến — *Đấu Trường Thẻ Bài Tâm Lý*\
**Phiên bản:** 2.1 (Bản "Đánh Bạch Thủ" — Zero-Typing, High-Impact Animation & Audio-Reactive Edition)\
**Đối tượng mục tiêu:** Dân công sở, văn phòng tại Việt Nam (22 – 35 tuổi) lướt web/điện thoại lúc nghỉ trưa hoặc tối muộn\
**Nền tảng:** Responsive Web App (Thiết kế khung dọc 9:16 chuẩn Mobile-First, chạy mượt ngay trên trình duyệt TikTok/Zalo/Facebook & Desktop)

---

## 1. TRIẾT LÝ "ĐÁNH BẠCH THỦ" CỦA BẢN MVP

Thay vì ôm đồm nhiều chế độ hay bắt người dùng gõ từng dòng tin nhắn mệt mỏi sau 8 tiếng đi làm, bản MVP này tập trung toàn lực vào **ĐÚNG 1 TRẢI NGHIỆM DUY NHẤT** nhưng làm tới tầm xuất sắc về cả **Thị giác lẫn Thính giác**:

1. **Zero-Typing (Tuyệt đối không bắt gõ chữ):** Người dùng không phải điền form, không phải tự nghĩ câu chữ trước ô chat trống. Toàn bộ thao tác từ lúc vào web đến lúc xong ván đấu chỉ dùng **Chạm (Tap), Vuốt (Swipe) và Nghe-Phản-Hồi** bằng 1 ngón tay cái.
2. **Thị giác & Thính giác Độc lạ (Audio-Visual Storytelling):** Thoát khỏi giao diện khung chat AI tĩnh lặng, nhàm chán. Biến cuộc hội thoại công sở thành một **"Trận đấu bài tâm lý có lồng tiếng & hiệu ứng âm thanh hài hước"** (kết hợp cơ chế vuốt của *Reigns*, độ nảy sảng khoái kiểu *Duolingo / Balatro* và âm thanh diễn xuất sinh động dễ viral trên TikTok/Reels).
3. **Sách Self-help hóa thân thành "Lá Bài Chiến Thuật":** Mỗi nguyên lý trong sách kỹ năng (Đàm phán, Giao tiếp phi bạo lực, Tâm lý học) được biến thành một **Lá bài chiêu thức** có màu sắc, hiệu ứng hình ảnh và **giọng điệu đọc thoại** riêng khi chạm/tung ra.
4. **Chi phí AI vận hành gần bằng $0$ & Độ trễ tức thì ($0\text{ms}$):** Vì kịch bản là cây phân nhánh cố định, toàn bộ lời thoại và **file giọng đọc AI diễn xuất (Offline Voice Baking)** được sản xuất trước và lưu trên CDN. Tốc độ phản hồi mượt ở mức $60\text{fps}$, không sợ đứt mạng streaming hay phình chi phí API khi có video lên xu hướng.

---

## 2. CƠ CHẾ TƯƠNG TÁC "KHÔNG GÕ CHỮ" (ZERO-TYPING GAMEPLAY)

Mỗi ván đấu kéo dài **3 – 4 hiệp (60 – 90 giây)** theo cơ chế **"Chạm Nghe Thử – Vuốt Tung Chiêu" (Tap-to-Preview & Flick-to-Cast)**:

### Bước 1: Mở màn Tình huống (Audio Briefing + Đòn tấn công từ NPC)

* Khi người chơi bấm vào 1 "Kiếp nạn", hệ thống tự động phát **giọng dẫn chuyện mở đầu ngắn (3–5 giây)** đặt bối cảnh kịch tính (*"22 giờ 30 tối thứ Sáu, bạn vừa đắp mặt nạ thì điện thoại rung lên..."*) kèm âm thanh môi trường (tiếng thông báo Zalo dồn dập).
* Ngay sau đó, **Avatar biểu cảm động của Đối thủ** hiện ra, bong bóng thoại nảy lên đồng bộ với **giọng lồng tiếng đúng tính cách nhân vật** (Sếp giọng trầm áp đặt, Đồng nghiệp trà xanh giọng ngọt xớt thảo mai).

### Bước 2: Chạm Thẻ Bài để "Nghe Thử Giọng Điệu" (3 Trường Phái)

Ở nửa dưới màn hình xòe ra **3 Lá Bài Phản Đòn** đại diện cho 3 chiến thuật tâm lý (vị trí xáo trộn ngẫu nhiên mỗi hiệp):

* **Lá Đỏ (Cứng rắn / Phản pháo):** Khi chạm vào, hiện câu thoại đầy đủ và phát giọng đọc **gắt gỏng, đanh thép hoặc mỉa mai**.
* **Lá Xanh Lá (Nhún nhường / Dĩ hòa vi quý):** Khi chạm vào, phát giọng đọc **rụt rè, vui vẻ lấy lòng hoặc thở dài cam chịu**.
* **Lá Tím (Thái cực quyền / Chuẩn sách Self-help):** Khi chạm vào, phát giọng đọc **điềm tĩnh, tự tin, sắc sảo nhưng vẫn giữ hòa khí**.

### Bước 3: Kéo – Ngắm – Vuốt Tung Chiêu (Peek & Flick Gesture)

* Khi chạm giữ hoặc kéo nhẹ thẻ lên: 3 thanh chỉ số trên đầu NPC nhấp nháy dấu chấm tròn lớn/nhỏ (dự báo mức độ biến động rủi ro, chưa lộ tăng hay giảm).
* Người dùng **vuốt hất thẻ lên trên (Flick Up)** hoặc chạm lần 2 để tung chiêu: thẻ bài bay vút lên kèm vệt sáng, hiệu ứng âm thanh phản hồi (đúng/sai) vang lên và biểu cảm của đối thủ lập tức thay đổi ở hiệp tiếp theo.

---

## 3. HỆ THỐNG ANIMATION ĐỘC LẠ & SÁNG TẠO ("JUICY UI" SPEC)

* **Phong cách Nghệ thuật:** *Neo-Brutalism Công Sở x Comic Noir* — viền đen đậm cá tính, màu tương phản mạnh (Vàng Post-it, Đỏ dấu mộc, Tím chiến thuật), họa tiết giấy hồ sơ.
* **6 Hiệu ứng Chuyển động chủ đạo:**
  1. **Avatar Biểu cảm Biến hình theo Tâm lý:** Chuyển trạng thái mượt giữa *Bình thản $\rightarrow$ Nghi ngờ $\rightarrow$ Đỏ mặt nổi gân giận $\rightarrow$ Đổ mồ hôi hột chột dạ $\rightarrow$ Lấp lánh nể phục*.
  2. **Bong bóng thoại Có Trọng Lượng:** Rung màn hình (Screen Shake $4\text{px}$ trong $150\text{ms}$ + rung Haptic trên Android) mỗi khi Sếp quát hoặc ép việc.
  3. **Vật lý Thẻ bài 3D & Hạt Canvas:** Kéo nghiêng thẻ theo ngón tay/chuột; khi tung bài tạo vụ nổ hạt hình học và vòng sóng xung kích trên lớp Canvas.
  4. **Thanh "Tam Giác Sinh Tồn" Đàn Hồi:** 3 thanh chỉ số **Mục tiêu ($G$)**, **Thiện cảm ($R$)**, **Vị thế ($B$)** co giãn lò xo và bắn con số `+18` / `-25` bay lên.
  5. **Kính Chiếu Yêu Quét X-Quang (X-Ray Mind Lens):** Tia laser xanh quét ngang bong bóng thoại làm mờ lớp lời nói lịch sự bên ngoài, lộ ra suy nghĩ thật viết tay màu đỏ bên trong đầu đối thủ.
  6. **Đóng Dấu Mộc Kết Quả ("CỘP!") & Thẻ Bí Kíp Ánh Kim 3D:** Đóng dấu danh hiệu cuối trận kèm bụi giấy và mở khóa thẻ kiến thức có hiệu ứng nghiêng ánh kim Holographic.

---

## 4. HỆ THỐNG ÂM THANH TƯƠNG TÁC & LỒNG TIẾNG ĐA CẢM XÚC (AUDIO & VOICE SPEC)

Âm thanh là "chất xúc tác" giúp trò chơi trở nên vui nhộn, sinh động và cực kỳ bắt tai khi người dùng quay màn hình chia sẻ lên mạng xã hội. Hệ thống chia làm **3 lớp âm thanh độc lập**:

### 4.1. Lớp 1: Bản đồ Hiệu ứng Âm thanh Phản hồi (Dynamic SFX Matrix)

| Thời điểm / Sự kiện | Hiệu ứng Âm thanh (SFX) | Mục đích Cảm xúc |
| :--- | :--- | :--- |
| **Mở tình huống mới** | Tiếng thông báo tin nhắn Zalo *“Ting-ting!”* dồn dập / Tiếng gõ cửa phòng họp. | Kéo người chơi nhập tâm vào áp lực công sở trong 1 giây. |
| **Sếp tức giận / Ép việc** | Tiếng đập bàn trầm *"RẦM!"*, tiếng ấm nước sôi / xì hơi cartoon, hoặc hợp âm trầm căng thẳng. | Tạo cảm giác hài hước pha chút áp lực khi màn hình rung lắc. |
| **Đồng nghiệp Trà xanh thả thính/đâm sau lưng** | Tiếng chuông gió leng keng ngọt ngào kết hợp tiếng *"xẹt!"* sắc lạnh ẩn ý ở đuôi. | Tăng tính châm biếm, tạo tiếng cười cho người chơi. |
| **Chạm & Vuốt Thẻ bài** | Tiếng sột soạt rút bài giấy (*Card Flick*) + Tiếng vút gió (*Whoosh*) khi hất thẻ lên. | Tạo cảm giác chạm vật lý cực "sướng tay". |
| **Chọn đúng nước đi Chiến thuật (Chuẩn sách)** | Chuỗi hợp âm sáng tăng dần (*Duolingo-style Combo Ding!*) + tiếng lấp lánh (*Sparkle*). | Tạo vòng lặp dopamine khen thưởng tức thì khi xử lý khéo. |
| **Chọn sai / Sập bẫy (Rớt chỉ số mạnh)** | Tiếng còi xì hơi vui nhộn (*Sad Trombone nhẹ* / *Record Scratch* hoặc tiếng kính rạn). | Biến thất bại thành trải nghiệm hài hước, kích thích bấm chơi lại. |
| **Kích hoạt Kính X-Quang** | Tiếng quét tia laser sci-fi (*Vzzz-beep!*) + tiếng thì thầm vang nhẹ. | Tạo cảm giác "đọc vị" đầy quyền lực. |
| **Đóng dấu mộc & Sao chép mẫu câu** | Tiếng đóng mộc chắc nịch (*"CỘP!"*) + Tiếng pháo giấy nổ (*Pop!*) khi đạt "Cao thủ đàm phán". | Chốt hạ cảm xúc thỏa mãn ở cuối ván. |

### 4.2. Lớp 2: Hệ thống Lồng tiếng Đa sắc thái (Expressive Voice-Over)

1. **Giọng Đọc Dẫn Chuyện Mở Đầu (Scenario Intro):**
   * Đọc ngắn gọn bối cảnh tình huống theo phong cách *Bản tin khẩn công sở* hoặc *Người kể chuyện hài hước* ngay khi bắt đầu ván.
2. **Giọng Lồng Tiếng Nhân Vật NPC (Character Acting):**
   * Mỗi archetype đối thủ có 1 hồ sơ giọng (Voice Profile) riêng biệt bằng tiếng Việt tự nhiên (có nhấn nhá, ngắt nghỉ, thở dài, cười khẩy):
     * *Sếp Minh:* Giọng nam trầm, tốc độ hơi nhanh, áp đặt; chuyển sang gằn giọng khi ở trạng thái `angry`.
     * *Chị Vy Trà Xanh:* Giọng nữ cao, kéo dài chữ ngọt xớt kiểu thảo mai; chuyển sang lắp bắp khi ở trạng thái `shocked`.
     * *Anh Hùng Giám Đốc:* Giọng nam điềm đạm, đều đều kiểu "vẽ bánh vẽ" chuyên nghiệp.
3. **Giọng Đọc Thẻ Bài Của Người Chơi Theo Cảm Xúc (Emotional Card Preview):**
   * Khi người chơi bấm chọn hoặc tung 1 thẻ bài, hệ thống phát giọng đọc câu trả lời của thẻ đó theo đúng thái độ in trên thẻ:
     * **Thẻ Đỏ (Cứng rắn / Tức giận):** Giọng đanh thép, nhấn mạnh âm lượng, tốc độ dứt khoát.
     * **Thẻ Xanh Lá (Vui vẻ / Nhún nhường):** Giọng nhẹ nhàng, hớn hở lấy lòng hoặc hơi run rẩy e dè.
     * **Thẻ Tím (Chiến thuật / Self-help):** Giọng điềm tĩnh, tự tin, mạch lạc đầy sức thuyết phục.

### 4.3. Lớp 3: Kiến trúc Vận hành Âm thanh (Thực tế & Tiết kiệm)

* **Chiến lược "Offline Voice Baking" (Không dùng TTS chạy trực tiếp trên trình duyệt):**
  * *Lý do:* Web Speech API mặc định của trình duyệt đọc tiếng Việt rất cứng (giọng robot), thiếu cảm xúc và thường bị lỗi/mất tiếng trên trình duyệt nhúng của TikTok, Zalo, iOS Safari.
  * *Giải pháp tối ưu:* Vì bản MVP có bộ kịch bản nhánh cố định (10 tình huống $\approx 250$ câu thoại ngắn), đội ngũ dùng công cụ AI Voice diễn xuất cao (ElevenLabs Multilingual v2 / Vbee / Google Cloud Chirp HD / Gemini TTS) **tạo sẵn toàn bộ file giọng nói một lần ở hậu trường**, nén chuẩn `.mp3` / `.opus` ($15\text{KB} - 35\text{KB}$/câu) và lưu trên Cloudflare R2 / CDN.
  * *Lợi ích:* Chi phí gọi API giọng nói khi vận hành $= 0\text{đ}$, giọng diễn cảm chuẩn tiếng Việt 100%, phát mượt trên mọi điện thoại.
* **Cơ chế Chống Đè Giọng (Instant Audio Interruption):**
  * Nếu người chơi bấm nghe thử Thẻ 1 rồi bấm nhanh sang Thẻ 2, kênh Voice phải lập tức `stop()` câu của Thẻ 1 trước khi phát Thẻ 2 (không bao giờ để 2 giọng nói chồng lên nhau gây loạn).
* **Chế độ "Dùng Lén Tại Văn Phòng" (Office Stealth Toggle — Rất quan trọng):**
  * Vì đối tượng là dân công sở hay mở web ngay tại bàn làm việc, thanh công cụ luôn có nút chuyển 1 chạm giữa 3 chế độ:
    * `🔊 Đầy đủ (Giọng nói + SFX)` — Khuyên dùng khi đeo tai nghe / ở nhà.
    * `🎵 Chỉ SFX nhẹ` — Tắt giọng đọc dài, giữ tiếng vuốt bài & ting-ting vui tai.
    * `🔇 Im lặng (Chế độ Công ty)` — Tắt toàn bộ âm thanh, phụ đề động vẫn giữ trọn cảm xúc.
* **Xử lý chính sách Autoplay của iOS / Mobile:**
  * Khởi tạo và mở khóa `AudioContext` ngay tại cú chạm đầu tiên của người dùng ở Màn hình Sảnh (khi bấm chọn Kiếp nạn), đảm bảo khi chuyển vào Sân Đấu thì giọng mở đầu và SFX chạy mượt ngay lập tức mà không bị Safari chặn.
* **Đóng gói Audio Sprite & Preload:**
  * Gộp toàn bộ SFX ngắn vào 1 file Audio Sprite duy nhất (dùng thư viện **Howler.js**). Tải trước (preload) file giọng nói của hiệp $N+1$ ngay trong lúc người chơi đang xem thẻ ở hiệp $N$ để độ trễ chuyển hiệp $= 0\text{ms}$.

---

## 5. PHẠM VI TÍNH NĂNG BẢN MVP (3 MÀN HÌNH CỐT LÕI)

1. **Màn hình 1 — Sảnh Chọn "Kiếp Nạn Công Sở":** Bộ 10 tình huống chia theo 3 Tag (`🔥 Đấu Sếp`, `🐍 Trà Xanh`, `💰 Deal Lương`), hiển thị tỷ lệ sống sót kích thích tính hiếu thắng và nút chọn chế độ Âm thanh. Không bắt đăng ký.
2. **Màn hình 2 — Sân Đấu 3–4 Hiệp (The 60-Second Arena):** 3 thanh chỉ số sinh tồn + Avatar động + Bong bóng thoại tích hợp nút `👁️ X-QUANG` + Tay bài 3 lá có nghe thử giọng điệu và vuốt tung chiêu.
3. **Màn hình 3 — Đóng Dấu Mộc & Mở Khóa Bí Kíp:**
   * Dấu mộc danh hiệu (`CAO THỦ ĐÀM PHÁN`, `THÁNH ÔM VIỆC`, `CHIẾN THẦN HƠN THUA`).
   * **Thẻ Bí Kíp 3D Ánh Kim** tóm tắt nguyên lý sách Self-help trong đúng 3 gạch đầu dòng ngắn.
   * **Nút "Chép Câu Mẫu Dùng Ngay" (1-Tap Copy)** chuẩn văn phong Zalo/Email Việt Nam.
   * **Thẻ Chia Sẻ Kết Quả (Dynamic Share Card)** tự sinh ảnh có dấu mộc & mã QR thách đấu bạn bè.

---

## 6. LUỒNG THU TIỀN KHÔNG CẦN NHẬP LIỆU (FRICTIONLESS MONETIZATION)

* **Miễn phí hoàn toàn (Chưa cần đăng nhập):** Chơi trọn vẹn 3 "Kiếp nạn" mở màn đầy đủ lồng tiếng & sưu tầm 3 Thẻ Bí Kíp đầu tiên.
* **Đăng nhập 1 chạm (Google OAuth):** Lưu tiến độ, bộ sưu tập Thẻ Bí Kíp và mở thêm 2 Kiếp nạn tiếp theo.
* **Gói "Full Giáp Công Sở" ($49.000\text{đ}$ trọn gói Season 1 — Quét mã VietQR 5 giây qua SePay/PayOS):**
  * Mở khóa toàn bộ các Season nhạy cảm (Deal lương, Sống sót đợt Layoff, Trị đồng nghiệp cướp công).
  * Mở tính năng **Quay Ngược Thời Gian (Rewind Turn)** có hiệu ứng tiếng tua băng cassette để thử nhánh đối đáp khác và nghe hết mọi đoạn lồng tiếng ẩn.
  * Mở kho **100 Mẫu Câu Đỡ Đạn Công Sở** bấm Copy 1 chạm.

---

## 7. KIẾN TRÚC CÔNG NGHỆ: NÊN CHỌN NEXT.JS HAY REACT.JS?

Đây là quyết định quan trọng cho giai đoạn MVP. Dưới đây là bảng đối chiếu thực tế dựa trên đặc thù sản phẩm của bạn (Game giao diện nặng Animation/Canvas/Audio + Phễu tăng trưởng từ Mạng xã hội/Google + Thu tiền VietQR):

| Tiêu chí đánh giá | Next.js (App Router) — **KHUYÊN DÙNG** | React.js thuần (Vite SPA) |
| :--- | :--- | :--- |
| **Xử lý Canvas, Animation & Audio** | Đặt toàn bộ Sân Đấu (`Arena`) vào một `'use client'` Component $\rightarrow$ hoạt động **y hệt 100%** như React thuần. | Rất gọn nhẹ, không cần bận tâm ranh giới Server/Client component. |
| **Viral Share Link trên Zalo / Facebook** | **Thắng tuyệt đối:** Dùng `next/og` tự động sinh ảnh Preview (Open Graph) gắn đúng danh hiệu *"Tôi vừa đạt CAO THỦ ĐÀM PHÁN"* khi dán link lên nhóm chat công ty. | Rất yếu: Bot Zalo/Facebook không chạy JS nên mọi link chia sẻ đều chỉ hiện 1 tấm ảnh tĩnh giống hệt nhau, giảm mạnh tỷ lệ bấm. |
| **SEO hút khách từ Google Search** | **Thắng tuyệt đối:** Tự tạo trang đích SSR/SSG cho từng tình huống (VD: `/kiep-nan/tu-choi-ot-toi-thu-sau`) giúp lên top tìm kiếm tự nhiên. | Khó làm SEO bài bản cho từng trang tình huống nếu không cấu hình prerender phức tạp. |
| **API & Thanh toán VietQR (Webhook)** | **Gọn trong 1 dự án:** Viết luôn Route Handlers (`/api/webhook/sepay`, `/api/progress`) ngay trong repo Next.js, triển khai 1 lần là xong. | Phải dựng thêm và vận hành riêng một Backend (Express/NestJS/FastAPI) hoặc Supabase Edge Functions. |
| **Độ khó & Tốc độ code ban đầu** | Nhỉnh hơn một chút (cần lưu ý không gọi `window`/`Audio` ở Server Component). | Rất nhanh và dễ chịu nếu chỉ làm bản thử nghiệm nội bộ thuần giao diện. |

### Khuyến nghị chốt phương án cho bạn:

* **Chọn Next.js (App Router)** nếu bạn định tung sản phẩm này ra thị trường thật để kiếm người dùng từ TikTok/Zalo/Google và bán gói VietQR.
  * *Mẹo triển khai cho mượt:* Hãy áp dụng kiến trúc **"Vỏ Server – Ruột Client"**:
    * Các trang tĩnh/điều hướng (Trang chủ SEO, Trang chi tiết Kiếp nạn, API sinh ảnh Share Card `opengraph-image.tsx`, API nhận Webhook thanh toán) chạy trên **Server**.
    * Toàn bộ phần Game Sân Đấu (Framer Motion, HTML5 Canvas, Rive Avatar, Howler.js Audio Engine) bọc gọn trong 1 module `'use client'` tải động (`dynamic(..., { ssr: false })`) để vừa không bao giờ dính lỗi Hydration của Next.js, vừa giữ tốc độ mượt như React thuần!
* **Chỉ chọn React.js (Vite)** nếu bạn muốn bỏ qua SEO/Share Card/Thanh toán ở giai đoạn này để chỉ dựng nhanh 1 bản prototype gửi bạn bè chơi thử, hoặc bạn đã có sẵn một hệ thống Backend riêng biệt hoàn chỉnh.

### Bộ Tech Stack Đề Xuất Hoàn Chỉnh:

* **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS.
* **Animation & Graphics:** Framer Motion (vật lý thẻ bài & UI spring) + HTML5 Canvas (hạt năng lượng, tia lửa, dấu mộc) + Rive (Avatar nhân vật động siêu nhẹ).
* **Audio Engine:** **Howler.js** (quản lý Audio Sprite cho SFX + kênh Voice riêng có cơ chế chống đè giọng + tự động unlock trên iOS/Android).
* **Lưu trữ & Hạ tầng:** Cloudflare R2 (lưu file giọng lồng tiếng `.mp3`/`.opus` miễn phí băng thông egress), Supabase (Database + Google Login 1 chạm), Vercel hoặc Cloudflare Pages (Hosting).

---

## 8. CHỈ SỐ ĐO LƯỜNG & LỘ TRÌNH 3 TUẦN

### Chỉ số kiểm chứng thành công (KPIs)

* **First-Match Completion Rate:** $\ge 70\%$ người chơi hết ván đầu tiên.
* **Audio Retention Rate:** $\ge 55\%$ người chơi ngoài giờ hành chính giữ bật chế độ âm thanh/lồng tiếng hết ván.
* **Replay Rate:** $\ge 40\%$ bấm "Thử nhánh khác" để nghe phản ứng & giọng điệu khác của Sếp/Đồng nghiệp.
* **Share / Copy Rate:** $\ge 20\%$ chia sẻ ảnh dấu mộc hoặc bấm chép mẫu câu thực chiến.

### Lộ trình thực thi 3 Tuần

* **Tuần 1 – Dựng Khung Next.js + Sân Đấu + Audio Engine:** Khởi tạo dự án Next.js (Vỏ Server – Ruột Client), hoàn thiện vật lý vuốt thẻ 3D, lớp hiệu ứng Canvas, tích hợp Howler.js với bộ SFX chuẩn và nút chuyển 3 chế độ âm thanh (kèm chế độ dùng lén ở công ty).
* **Tuần 2 – Biên tập 10 Kiếp Nạn & Sản xuất Bộ Lồng Tiếng (Voice Baking):** Viết kịch bản nhánh sắc sảo cho 10 tình huống, dựng 3 Avatar biểu cảm, sinh toàn bộ file giọng nói đa sắc thái (giận dữ, thảo mai, vui vẻ, điềm tĩnh) bằng AI Voice, nén nhẹ và đẩy lên CDN.
* **Tuần 3 – Đóng gói SEO, Dynamic Share Card & Thanh toán VietQR:** Hoàn thiện trang Sảnh, tạo ảnh Share Card tự động bằng `next/og` để dán lên Zalo/Facebook đẹp mắt, gắn Google Login + SePay/PayOS VietQR và quay 5 clip gameplay có bật full tiếng để tung lên TikTok/Reels kiểm chứng thị trường.