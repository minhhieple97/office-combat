# AGENTS.md — Quy Chuẩn Triển Khai cho AI Coding Agents

Tài liệu này là nguồn quy chuẩn bắt buộc cho mọi AI Coding Agents khi khởi tạo, phát triển, sửa lỗi hoặc tái cấu trúc dự án **Công Sở Thực Chiến (*Workplace Sparring Arena*)**.

> **Tài liệu tham chiếu gốc (Đọc trước khi làm việc):**
>
> * Nghiệp vụ & trải nghiệm game: `prd_mvp_cong_so_thuc_chien.md`
> * Kiến trúc hệ thống, Schema SQLite D1 & Hợp đồng API: `tech_spec_cong_so_thuc_chien.md`

---

## 1. BỐI CẢNH & MỤC TIÊU SẢN PHẨM

* **Sản phẩm:** Responsive Web App game thẻ bài đối kháng tâm lý công sở (*Zero-Typing Tactical Card-Battler*). Người dùng chỉ **chạm để nghe thử giọng điệu** và **vuốt thẻ bài để tung chiêu** (tuyệt đối không bắt người dùng gõ văn bản ở bản MVP).
* **Trải nghiệm đặc trưng:** Phong cách *Neo-Brutalism Công Sở x Comic Noir*, hỗ trợ đầy đủ **Light Mode & Dark Mode**, **Song ngữ Tiếng Việt (`vi`) & Tiếng Anh (`en`)**, hiệu ứng hạt/tia X-Quang/đóng dấu mộc trên **HTML5 Canvas**, và hệ thống **SFX + Lồng tiếng đa cảm xúc** có chế độ *"Dùng lén tại công ty"*.
* **Hạ tầng:** 100% hệ sinh thái **Cloudflare** (Workers qua `@opennextjs/cloudflare`, D1 SQLite, R2, KV, Turnstile, Queues).

---

## 2. STACK CÔNG NGHỆ & RÀNG BUỘC RUNTIME

* **Framework:** Next.js (App Router) + React 19 + TypeScript (Strict Mode).
* **UI & Animation:** Tailwind CSS + `shadcn/ui` (Radix UI) + `framer-motion` + HTML5 Canvas API + `howler` (Audio Engine).
* **Database:** Cloudflare D1 (SQLite) + Drizzle ORM (`drizzle-orm/d1`).
* **i18n & Theme:** `next-intl` (`locales: ['vi', 'en']`, `defaultLocale: 'vi'`) + `next-themes` (`attribute="class"`).
* **Validation & Auth:** `zod` + Better Auth (Drizzle D1 Adapter, hỗ trợ Guest Session nâng cấp lên Google OAuth).
* **Testing:** Vitest (Unit) + `@cloudflare/vitest-pool-workers` (Integration với D1/R2/KV thật) + Playwright (E2E Mobile & Desktop).
* **AI & Voice (Triển khai sau nhưng phải sẵn sàng cắm thay):**
  * LLM: Adapter cho `@google/genai` (MVP dùng `NoopMockLLMProvider`).
  * Voice: Adapter cho `zeroweight-ai/ZeroTTS` (MVP dùng `StaticR2VoiceProvider` đọc file đã bake từ ZeroTTS lưu trên R2).

### Ràng buộc Cloudflare Workers (`workerd` + `nodejs_compat`)

* **CẤM** import các module Native C++ của Node.js (như `better-sqlite3`, `sharp`, `canvas` phía server, `fs` ghi file runtime).
* **BẮT BUỘC** truy cập bindings (`DB`, `MEDIA_BUCKET`, `APP_KV`, `vars`) thông qua helper tập trung `src/infrastructure/cloudflare/env.ts` dùng `getCloudflareContext()`.
* **CẤM** lưu trạng thái phiên chơi hoặc rate limit trong biến toàn cục (in-memory global variable) của Worker; luôn lưu vào **D1** hoặc **KV**.

---

## 3. LUẬT KIẾN TRÚC BẮT BUỘC (CLEAN ARCHITECTURE GUARDRAILS)

Mọi tệp mã nguồn phải tuân thủ tuyệt đối chiều phụ thuộc hướng vào lõi (**Dependency Rule**):

```text
[app/ & modules/]  --->  [application/]  --->  [domain/]  <---  [infrastructure/]
```

1. **Lớp Domain (`src/domain/`) — Bất khả xâm phạm:**
   * 100% Pure TypeScript. **CẤM** import từ `next/*`, `react`, `drizzle-orm`, `howler`, `@google/genai`, hay bất kỳ thư viện hạ tầng/UI nào.
   * Chứa Entities, Value Objects (`SurvivalStats`, `Locale`, `VoiceEmotion`), `ArenaStateMachine`, Domain Errors và **Ports** (`src/domain/ports/*.port.ts`).
   * Mọi tính toán điểm số (`goal`, `rapport`, `boundary` kẹp trong $[0, 100]$), điều kiện knock-out sớm và logic chốt Dấu Mộc phải nằm hoàn toàn ở đây.
2. **Lớp Application (`src/application/`) — Điều phối nghiệp vụ:**
   * Chỉ phụ thuộc vào `src/domain/` và `zod`.
   * Chia nhỏ thành các Use Case độc lập (1 file = 1 Use Case: `start-match.usecase.ts`, `play-card.usecase.ts`...) và DTO riêng biệt trong `src/application/dtos/`.
   * Tiêm phụ thuộc (Dependency Injection) tập trung tại `src/application/container.ts`.
3. **Lớp Infrastructure (`src/infrastructure/`) — Dễ thay thế:**
   * Implement các Port trong `src/domain/ports/` (`D1ScenarioRepository`, `KVCacheService`, `R2StorageService`, `GeminiLLMProvider`, `ZeroTTSVoiceProvider`, `StaticR2VoiceProvider`, `InMemory*Repository` cho test).
   * Việc chuyển đổi giữa Mock/Static sang Gemini/ZeroTTS chỉ được phép thay đổi bằng biến môi trường tại `container.ts`, **không sửa code ở Domain hay UI**.
4. **Lớp Presentation (`src/app/` & `src/modules/`) — Vỏ Server, Ruột Client:**
   * `src/app/api/**` và `src/app/[locale]/**/page.tsx` phải **cực kỳ mỏng**: chỉ validate input bằng `zod`, gọi Use Case từ `container.ts`, và trả response chuẩn hóa `ApiResponse<T>`.
   * Toàn bộ phần Sân Đấu (Canvas FX, Howler Audio, Framer Motion drag/flick) đặt trong `src/modules/arena/` với `'use client'` và tải an toàn tránh lỗi Hydration (`ssr: false` hoặc guard `typeof window !== 'undefined'`).
   * Tách riêng file types dùng chung tại `src/types/`.

---

## 4. QUY TẮC VIẾT CODE, i18n, THEME & TRẢI NGHIỆM (UX)

### TypeScript & Clean Code

* Bắt buộc `"strict": true` và `"noUncheckedIndexedAccess": true`.
* **CẤM dùng `any`**. Dùng `unknown` kết hợp `zod.safeParse()` để thu hẹp kiểu.
* Không viết hàm quá dài ($> 60$ dòng) hoặc component ôm đồm vừa gọi API vừa vẽ Canvas vừa xử lý âm thanh — tách riêng Custom Hook (`useArenaController`), Engine class (`FxCanvasEngine`, `SoundManager`) và Presentational Components.
* Mọi API Route phải trả về chuẩn `ApiResponse<T>` (`{ ok: true, data }` hoặc `{ ok: false, error: { code, message } }`).

### Đa ngôn ngữ (`vi` & `en`)

* **CẤM** viết cứng chuỗi text hiển thị UI trong JSX/TSX. Toàn bộ text giao diện phải khai báo đồng thời trong `messages/vi.json` và `messages/en.json`.
* Dữ liệu động (Kịch bản, Lời thoại NPC, Suy nghĩ X-Quang, Lá bài, Thẻ Bí Kíp, Audio R2 Key) phải truy vấn từ bảng `*_translations` theo `locale`.
* Dùng **slug trung lập giống nhau** cho cả `/vi/arena/[slug]` và `/en/arena/[slug]` để chuyển ngôn ngữ không bao giờ bị 404.

### Dark Mode & Light Mode (Neo-Brutalism)

* **CẤM** hardcode màu nền/chữ tĩnh (`bg-white`, `text-black`, `#fbf7ee`) làm hỏng Dark Mode.
* Mọi component `shadcn/ui` và custom component bắt buộc sử dụng semantic CSS variables (`bg-background`, `text-foreground`, `bg-card`, `border-brutal`, `shadow-brutal`, `--accent-tactical`, `--accent-hard`, `--accent-soft`, `--accent-xray`).
* `FxCanvasEngine` phải đọc token màu từ CSS variables theo theme hiện tại khi render hạt và sóng xung kích.

### Audio & Zero-Typing UX

* Mọi hành động chạm thẻ mới phải gọi `soundManager.stopVoice()` ngay trước khi phát giọng câu mới (**Instant Voice Interruption** — cấm để 2 giọng đọc đè lên nhau).
* Thanh điều hướng luôn có nút `AudioStealthToggle` 3 trạng thái (`full` | `sfx_only` | `muted`), lưu vào `localStorage`. Mặc định khởi tạo `AudioContext` ở cú chạm đầu tiên của người dùng để không bị iOS Safari / TikTok WebView chặn.

---

## 5. HỢP ĐỒNG CÁC LỆNH TIÊU CHUẨN (`package.json` SCRIPTS)

Agent phải thiết lập và sử dụng thống nhất các lệnh sau:

```bash
pnpm dev                # Chạy Next.js dev server cục bộ
pnpm cf-typegen         # Sinh src/types/cloudflare-env.d.ts từ wrangler.jsonc
pnpm typecheck          # tsc --noEmit (bắt buộc 0 lỗi)
pnpm lint               # ESLint + kiểm tra boundary import
pnpm db:generate        # drizzle-kit generate (tạo SQL migration cho D1)
pnpm db:migrate:local   # wrangler d1 migrations apply DB --local
pnpm db:seed:local      # Chạy scripts/seed-d1.ts nạp dữ liệu mẫu song ngữ vi/en
pnpm test:unit          # Vitest chạy tests/unit/ (Domain + Application)
pnpm test:integration   # Vitest Workers Pool chạy tests/integration/ (D1/R2/KV thật)
pnpm test:e2e           # Playwright chạy tests/e2e/ (Mobile 390x844 & Desktop)
pnpm test               # Chạy tuần tự: typecheck -> lint -> unit -> integration
pnpm preview            # Build qua @opennextjs/cloudflare & chạy thử trên workerd local
pnpm deploy             # Triển khai lên Cloudflare Workers
```

---

## 6. QUY TRÌNH KIỂM CHỨNG TRƯỚC KHI BÁO HOÀN THÀNH (DEFINITION OF DONE)

Coding Agent **KHÔNG ĐƯỢC** tuyên bố hoàn thành một task/phase cho đến khi tự xác minh toàn bộ danh sách sau:

* \[ \] `pnpm typecheck` pass với $0$ lỗi, không có `any` hay `@ts-ignore`.
* \[ \] `pnpm lint` pass, không vi phạm Dependency Rule (không có import hạ tầng/React trong `src/domain/`).
* \[ \] Mọi thay đổi UI đã có đủ bản dịch ở cả `messages/vi.json` và `messages/en.json`, hiển thị chuẩn trên cả **Light Mode** và **Dark Mode**.
* \[ \] Mọi logic mới ở `src/domain/` và `src/application/` đều có Unit Test tương ứng và `pnpm test:unit` pass 100% (coverage lõi $\ge 90\%$).
* \[ \] Mọi thay đổi Schema D1, Repository, KV, R2 hoặc API Route đều có Integration Test trên Miniflare và `pnpm test:integration` pass 100%.
* \[ \] Khi hoàn thiện giao diện hoặc luồng chơi, `pnpm test:e2e` pass trên cả viewport Mobile (`390x844`) và Desktop (`1280x800`).
* \[ \] Không để lộ secret key hoặc thông tin nhạy cảm trong code, log hay file commit.

---

## 7. BỘ PROMPT GIAO VIỆC THEO TỪNG PHASE (COPY-PASTE CHO AGENT)

Chạy tuần tự từng Prompt bên dưới (khuyên dùng phiên làm việc sạch cho mỗi Phase để giữ ngữ cảnh sắc gọn):

### Prompt Phase 1 — Khởi tạo Scaffold, Cloudflare, i18n & Theme

> Đọc kỹ `AGENTS.md` và `tech_spec_cong_so_thuc_chien.md`. Hãy thực hiện **Phase 1**:
>
> 1. Khởi tạo Next.js (App Router) + TypeScript Strict + Tailwind CSS + `shadcn/ui` + `@opennextjs/cloudflare` + `wrangler.jsonc` (bindings: `DB`, `MEDIA_BUCKET`, `NEXT_INC_CACHE_R2_BUCKET`, `APP_KV`) và `open-next.config.ts`.
> 2. Cấu hình `next-intl` cho 2 ngôn ngữ `vi` (mặc định) và `en` kèm `messages/vi.json`, `messages/en.json` và `LocaleSwitcher`.
> 3. Cấu hình `next-themes` với bộ CSS Variables Neo-Brutalism cho cả Light Mode và Dark Mode trong `src/app/globals.css` cùng component `ThemeToggle`.
> 4. Cấu hình đầy đủ Vitest (`vitest.config.ts`), Workers Pool (`vitest.integration.config.ts`), Playwright (`playwright.config.ts`) và toàn bộ scripts trong `package.json`.
> 5. Tạo route `/api/v1/health` và kiểm chứng `pnpm typecheck && pnpm lint` chạy pass không lỗi.

### Prompt Phase 2 — Domain Core, Ports & Pure Unit Tests

> Đọc `AGENTS.md` và `tech_spec_cong_so_thuc_chien.md`. Hãy thực hiện **Phase 2**:
>
> 1. Xây dựng toàn bộ `src/domain/` thuần TypeScript (tuyệt đối không import thư viện ngoài): Entities (`Scenario`, `MatchSession`), Value Objects (`SurvivalStats`, `Locale`, `VoiceEmotion`), `ArenaStateMachine` (tính điểm 3 chỉ số, knock-out sớm khi chạm $0$, chốt 5 loại Dấu Mộc), `CardShuffler` (deterministic theo seed), Domain Errors và toàn bộ Interfaces trong `src/domain/ports/` (bao gồm `ILLMProvider` và `IVoiceProvider`).
> 2. Xây dựng `src/application/` gồm Zod DTOs (`dtos/`), các Use Cases (`list-scenarios`, `start-match`, `play-card`, `complete-match`, `synthesize-line`), `VoiceRouterService` và `InMemory` Repositories cho test.
> 3. Viết đầy đủ Unit Tests trong `tests/unit/` đạt coverage $\ge 90\%$ cho toàn bộ Domain & Application. Chạy `pnpm test:unit` và `pnpm typecheck` đảm bảo pass 100%.

### Prompt Phase 3 — Cloudflare D1 SQLite, R2, KV, Adapters & Integration Tests

> Đọc `AGENTS.md` và `tech_spec_cong_so_thuc_chien.md`. Hãy thực hiện **Phase 3**:
>
> 1. Tạo Drizzle ORM schema cho SQLite/D1 trong `src/infrastructure/db/schema.ts`, sinh migration SQL và viết `scripts/seed-d1.ts` nạp đầy đủ 3 tình huống mẫu song ngữ (`vi` & `en`): `late-night-ping`, `credit-stealer`, `salary-freeze`.
> 2. Triển khai các Infrastructure Adapters: `D1ScenarioRepository`, `D1MatchRepository`, `KVCacheService`, `R2StorageService`, `TurnstileVerifier`.
> 3. Triển khai các AI/Voice Adapters cắm-là-chạy: `NoopMockLLMProvider`, `GeminiLLMProvider` (dùng `@google/genai`, cấu hình qua env), `StaticR2VoiceProvider` (MVP mặc định), `ZeroTTSVoiceProvider` (HTTP adapter cho `zeroweight-ai/ZeroTTS`), và nối toàn bộ tại `src/application/container.ts`.
> 4. Viết các API Route Handlers mỏng tại `src/app/api/v1/**` (scenarios, matches, turn, xray, audio/synthesize).
> 5. Viết và chạy pass 100% `tests/integration/` sử dụng `@cloudflare/vitest-pool-workers` (test D1 migrations/seed, luồng chơi đủ 3 hiệp qua API, KV cache/rate limit, R2 read/write).

### Prompt Phase 4 — Giao diện Game, Animation, Canvas FX & Audio Engine

> Đọc `AGENTS.md`, `prd_mvp_cong_so_thuc_chien.md` và `tech_spec_cong_so_thuc_chien.md` (có thể tham khảo UX từ `cong_so_thuc_chien_demo.html`). Hãy thực hiện **Phase 4**:
>
> 1. Xây dựng `src/modules/arena/canvas/fx-canvas-engine.ts` (particles Neo-Brutalist, shockwave, X-ray dust tự thích ứng Light/Dark Mode) và `src/modules/arena/audio/sound-manager.ts` (Howler.js SFX + kênh lồng tiếng có cơ chế chống đè giọng + 3 chế độ `AudioStealthToggle` lưu `localStorage`).
> 2. Xây dựng 3 màn hình sử dụng `shadcn/ui` + `framer-motion` trong `src/modules/`:
>    * `LobbyView`: Lọc tag, tỷ lệ sống sót, số Bí Kíp đã mở, `ThemeToggle`, `LocaleSwitcher`, `AudioStealthToggle`.
>    * `ArenaClientView`: 3 thanh chỉ số đàn hồi + dấu chấm dự báo rủi ro kiểu Reigns + Avatar biểu cảm động SVG + Bong bóng thoại có tia quét X-Quang + Tay bài 3 lá hỗ trợ chạm xem/nghe thử và kéo-vuốt hất lên 3D.
>    * `ResultView`: Hiệu ứng đóng dấu mộc "CỘP!" kèm rung khung hình, Thẻ Bí Kíp 3D ánh kim Holographic, và tab Câu Mẫu Zalo/Email bấm Copy 1 chạm.
> 3. Xây dựng Dynamic OG Image (`src/app/[locale]/arena/[slug]/opengraph-image.tsx`) hỗ trợ song ngữ `vi`/`en`.
> 4. Chạy `pnpm typecheck && pnpm lint && pnpm test:unit && pnpm test:integration` đảm bảo mọi kiểm thử đều pass.

### Prompt Phase 5 — Playwright E2E, ZeroTTS Voice Baking & Cloudflare Deploy

> Đọc `AGENTS.md` và `tech_spec_cong_so_thuc_chien.md`. Hãy thực hiện **Phase 5**:
>
> 1. Viết đầy đủ bộ test E2E Playwright trong `tests/e2e/` kiểm tra trên cả Mobile (`390x844`, touch) và Desktop (`1280x800`) cho 5 luồng: chơi trọn 3 hiệp Zero-Typing + X-Quang + Copy mẫu câu, chuyển đổi ngôn ngữ `vi <-> en`, chuyển đổi & lưu Dark/Light Mode, chuyển đổi 3 chế độ `AudioStealthToggle`, và kiểm tra HTTP 200 cho Dynamic OG Image.
> 2. Viết script `scripts/bake-voices-zerotts.py` đọc lời thoại `vi` từ dữ liệu seed, ánh xạ nhân vật sang 8 preset giọng của `zeroweight-ai/ZeroTTS`, xuất file `.opus` nhẹ và kèm hướng dẫn upload lên Cloudflare R2 (`wrangler r2 object put`).
> 3. Chạy toàn bộ `pnpm test && pnpm test:e2e && pnpm preview` và hoàn thiện workflow CI/CD tại `.github/workflows/ci-cd.yml`.