# TÀI LIỆU ĐẶC TẢ KỸ THUẬT & KIẾN TRÚC HỆ THỐNG (TECHNICAL SPECIFICATION)

**Dự án:** Công Sở Thực Chiến (*Workplace Sparring Arena*)\
**Phiên bản Spec:** 1.0 (Engineering Blueprint for AI Coding Agents)\
**Kiến trúc:** Clean Architecture + Feature-Sliced Modules + Ports & Adapters (Hexagonal)\
**Hạ tầng mục tiêu:** 100% Cloudflare Ecosystem (Workers, D1 SQLite, R2, KV, Turnstile, Queues, Observability)

---

## 0. CHỈ DẪN BẮT BUỘC DÀNH CHO CODING AGENTS (AGENT GUARDRAILS)

> **Đọc kỹ trước khi sinh bất kỳ dòng code nào:**
>
> 1. **Tuyệt đối tuân thủ Dependency Rule:** `src/domain/` **KHÔNG ĐƯỢC** import từ `next/*`, `drizzle-orm`, `@cloudflare/*`, `react`, hay bất kỳ thư viện hạ tầng nào. Mọi logic game phải là Pure TypeScript có thể chạy test độc lập.
> 2. **Strict TypeScript:** Bật `"strict": true`, `"noUncheckedIndexedAccess": true`. Cấm dùng `any` (dùng `unknown` + `zod` schema để parse).
> 3. **Cloudflare Runtime First:** Ứng dụng chạy trên Cloudflare Workers (`workerd` với `nodejs_compat`) thông qua `@opennextjs/cloudflare`. Không dùng các thư viện Native C++ Node.js (như `better-sqlite3`, `sharp` trực tiếp trong runtime).
> 4. **Vỏ Server – Ruột Client:** Các trang App Router (`page.tsx`), SEO Metadata, OG Image và API Route Handlers chạy trên Server/Worker. Toàn bộ Game Arena (Canvas, Framer Motion, Howler.js) bọc trong `'use client'` module và load an toàn không lỗi Hydration.
> 5. **Pluggable AI & Voice:** Ở giai đoạn MVP, mặc định tiêm (`inject`) `StaticR2VoiceProvider` và `NoopMockLLMProvider` thông qua DI Container. Giao diện `ILLMProvider` và `IVoiceProvider` phải sẵn sàng để bật `GeminiLLMProvider` và `ZeroTTSVoiceProvider` chỉ bằng cách đổi biến môi trường.
> 6. **Song ngữ & Theme mặc định:** Mọi chuỗi hiển thị UI bắt buộc đi qua `next-intl` (`vi`, `en`). Mọi màu sắc bắt buộc dùng CSS variables tương thích cả **Light Mode** và **Dark Mode** — cấm hardcode mã màu hex trực tiếp trong component (trừ các hằng số theme token).

---

## 1. BẢN ĐỒ CÔNG NGHỆ (TECH STACK & CLOUDFLARE ECOSYSTEM)

### 1.1. Tận dụng Toàn Diện Hệ Sinh Thái Cloudflare

| Dịch vụ Cloudflare | Binding Name | Vai trò trong Hệ thống |
| :--- | :--- | :--- |
| **Cloudflare Workers** | *(Runtime)* | Chạy toàn bộ Next.js App Router (SSR, API Routes, OG Image) qua adapter **`@opennextjs/cloudflare`**. |
| **Cloudflare D1 (SQLite)** | `DB` | Cơ sở dữ liệu quan hệ SQLite phân tán: lưu Scenarios, Translations (`vi`/`en`), Match Sessions, User Progress, Loot Collection & Orders. |
| **Cloudflare R2** | `MEDIA_BUCKET` | Lưu trữ Object miễn phí phí băng thông tải ra (Egress \$0): chứa file giọng đọc đã bake từ ZeroTTS (`.opus`/`.mp3`), Audio Sprite SFX, và bộ nhớ đệm tăng dần (OpenNext Incremental Cache). |
| **Cloudflare KV** | `APP_KV` | Cache tốc độ cao ở Edge: cache payload kịch bản đã gom ngôn ngữ theo key `scenario:{slug}:{locale}`, bộ đếm Rate Limiting chống spam API, Feature Flags (`ENABLE_GEMINI`, `VOICE_PROVIDER`). |
| **Cloudflare Turnstile** | *(Env Key)* | Xác thực chống bot vô hình (Invisible Challenge) bảo vệ các endpoint khách chơi ẩn danh (`Guest Session`) và endpoint gọi AI tương lai. |
| **Cloudflare Queues** | `ASYNC_QUEUE` | *(Chuẩn bị sẵn cho Phase 2)* Xử lý bất đồng bộ các tác vụ nặng: gọi ZeroTTS bake giọng hàng loạt đẩy lên R2, ghi log phân tích gameplay, xử lý webhook thanh toán VietQR có cơ chế retry. |
| **Workers Observability** | *(Config)* | Thu thập structured logs, theo dõi lỗi runtime, độ trễ API và chỉ số hoàn thành ván đấu ngay trên Cloudflare Dashboard. |

### 1.2. Frontend, ORM, Auth & Testing Stack

* **Core Framework:** Next.js 15+ (App Router), React 19, TypeScript 5.x (Strict).
* **Styling & UI Kit:** Tailwind CSS v4 (hoặc v3.4+), **shadcn/ui** (Radix UI primitives) tùy biến theo phong cách *Neo-Brutalism Công Sở*.
* **Theming:** `next-themes` (`attribute="class"`, hỗ trợ `light`, `dark`, `system`).
* **Internationalization (i18n):** `next-intl` (hỗ trợ locale routing `/vi/...` và `/en/...`, tự động nhận diện trình duyệt).
* **Animation, Canvas & Audio:** `framer-motion` (vật lý vuốt thẻ 3D & spring UI), HTML5 Canvas API (lớp hạt/tia X-Quang/dấu mộc 60fps), `howler` (Audio Sprite SFX + kênh lồng tiếng chống đè giọng).
* **Database ORM:** **Drizzle ORM** (`drizzle-orm/d1`) + `drizzle-kit` (quản lý schema & SQL migrations cực nhẹ cho SQLite/D1).
* **Validation:** `zod` (dùng chung cho API DTO, Environment variables, Scenario JSON payload và Form).
* **Authentication:** **Better Auth** (hỗ trợ Google OAuth 1 chạm + Guest Anonymous Session tự động nâng cấp lên tài khoản thật, có Drizzle D1 adapter).
* **Testing Suite:**
  * Unit & Integration: **Vitest** + **`@cloudflare/vitest-pool-workers`** (chạy D1 SQLite, R2, KV thật trên Miniflare cục bộ).
  * End-to-End (E2E): **Playwright** (test đa viewport Mobile 390×844 & Desktop, test tương tác chạm/vuốt, theme, i18n).

---

## 2. KIẾN TRÚC THƯ MỤC CHUẨN CLEAN ARCHITECTURE

Tổ chức mã nguồn theo hướng kết hợp **Clean Architecture** (ở tầng lõi và backend) với **Feature Modules** (ở tầng giao diện) để dễ bảo trì, thay thế từng mảnh mà không gây hiệu ứng domino.

```text
workplace-sparring-arena/
├── .github/workflows/
│   └── ci-cd.yml                      # Lint, Typecheck, Unit, Integration, E2E, OpenNext Deploy
├── drizzle/
│   └── migrations/                    # Các file SQL migration sinh bởi drizzle-kit
├── messages/
│   ├── vi.json                        # Từ điển giao diện tĩnh Tiếng Việt
│   └── en.json                        # Từ điển giao diện tĩnh Tiếng Anh
├── scripts/
│   ├── seed-d1.ts                     # Nạp dữ liệu 10 Kiếp nạn song ngữ (vi/en) vào D1
│   └── bake-voices-zerotts.py         # Script offline gọi ZeroTTS tạo file âm thanh -> đẩy R2
├── src/
│   ├── app/                           # [PRESENTATION - ROUTING SHELL] (Mỏng, không chứa logic nghiệp vụ)
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── scenarios/route.ts
│   │   │       ├── matches/
│   │   │       │   ├── route.ts               # POST: Khởi tạo ván đấu
│   │   │       │   └── [id]/
│   │   │       │       ├── turn/route.ts      # POST: Tung thẻ bài 1 hiệp
│   │   │       │       └── xray/route.ts      # POST: Ghi nhận mở Kính X-Quang
│   │   │       ├── audio/synthesize/route.ts  # POST: Endpoint TTS (Pluggable Voice Provider)
│   │   │       ├── webhooks/payment/route.ts  # POST: Nhận Webhook VietQR (SePay/PayOS)
│   │   │       └── health/route.ts
│   │   ├── [locale]/                  # Dynamic Locale Segment ('vi' | 'en')
│   │   │   ├── layout.tsx             # NextIntlClientProvider + ThemeProvider + Fonts
│   │   │   ├── page.tsx               # Màn hình 1: Sảnh Chọn Kiếp Nạn (SSR SEO)
│   │   │   ├── arena/[slug]/
│   │   │   │   ├── page.tsx           # Màn hình 2 & 3: Sân Đấu + Kết Quả
│   │   │   │   └── opengraph-image.tsx# Tự động sinh ảnh Share Card (Zalo/FB/X)
│   │   │   └── collection/page.tsx    # Kho Thẻ Bí Kíp 3D & Câu Mẫu đã mở khóa
│   │   └── globals.css                # Tailwind + Neo-Brutalist Light/Dark CSS Tokens
│   │
│   ├── domain/                        # [DOMAIN LAYER - 100% PURE TYPESCRIPT, ZERO DEPS]
│   │   ├── entities/
│   │   │   ├── scenario.entity.ts     # Scenario, Turn, Card, LootCard
│   │   │   ├── match.entity.ts        # MatchSession, TurnHistory, EndingStamp
│   │   │   └── user-progress.entity.ts
│   │   ├── value-objects/
│   │   │   ├── survival-stats.vo.ts   # Goal, Rapport, Boundary (Clamp 0..100, Immutable)
│   │   │   ├── locale.vo.ts           # 'vi' | 'en'
│   │   │   └── voice-emotion.vo.ts    # 'angry' | 'cheerful' | 'tactical' | 'smug' | 'narrator'
│   │   ├── engine/
│   │   │   ├── arena-state-machine.ts # Pure functions: tính điểm, kiểm tra knock-out, chốt dấu mộc
│   │   │   └── card-shuffler.ts       # Deterministic shuffle theo seed để dễ test
│   │   ├── errors/
│   │   │   └── domain-errors.ts       # ScenarioNotFoundError, InvalidTurnError, RateLimitError
│   │   └── ports/                     # [INTERFACES / CONTRACTS ĐỂ DỄ THAY THẾ]
│   │       ├── scenario.repository.port.ts
│   │       ├── match.repository.port.ts
│   │       ├── cache.service.port.ts
│   │       ├── storage.service.port.ts
│   │       ├── llm.provider.port.ts   # Hợp đồng cho Gemini API / OpenAI / Claude
│   │       └── voice.provider.port.ts # Hợp đồng cho ZeroTTS / Static R2 / ElevenLabs
│   │
│   ├── application/                   # [APPLICATION LAYER - USE CASES & SERVICES]
│   │   ├── dtos/
│   │   │   ├── scenario.dto.ts        # Zod schemas + TypeScript DTOs
│   │   │   ├── match.dto.ts
│   │   │   └── voice.dto.ts
│   │   ├── use-cases/
│   │   │   ├── list-scenarios.usecase.ts
│   │   │   ├── start-match.usecase.ts
│   │   │   ├── play-card.usecase.ts
│   │   │   ├── complete-match.usecase.ts
│   │   │   └── synthesize-line.usecase.ts
│   │   ├── services/
│   │   │   ├── voice-router.service.ts # Điều tuyến giọng nói theo locale + chế độ cache R2
│   │   │   └── rate-limiter.service.ts
│   │   └── container.ts               # Composition Root (DI Factory tạo UseCases từ CloudflareEnv)
│   │
│   ├── infrastructure/                # [INFRASTRUCTURE LAYER - ADAPTERS CỤ THỂ]
│   │   ├── cloudflare/
│   │   │   └── env.ts                 # Helper lấy `getCloudflareContext()` an toàn từ OpenNext
│   │   ├── db/
│   │   │   ├── schema.ts              # Định nghĩa bảng Drizzle ORM cho SQLite/D1
│   │   │   └── client.ts              # Khởi tạo Drizzle D1 instance
│   │   ├── repositories/
│   │   │   ├── d1-scenario.repository.ts
│   │   │   ├── d1-match.repository.ts
│   │   │   └── memory/                # In-memory repositories phục vụ Unit Test cực nhanh
│   │   │       ├── in-memory-scenario.repository.ts
│   │   │       └── in-memory-match.repository.ts
│   │   ├── cache/
│   │   │   └── kv-cache.service.ts    # Adapter cho Cloudflare KV
│   │   ├── storage/
│   │   │   └── r2-storage.service.ts  # Adapter cho Cloudflare R2
│   │   ├── security/
│   │   │   └── turnstile.verifier.ts  # Verify token Cloudflare Turnstile
│   │   ├── ai/                        # [LLM ADAPTERS - CẮM LÀ CHẠY]
│   │   │   ├── noop-llm.provider.ts   # Dùng cho MVP tĩnh (Zero cost)
│   │   │   └── gemini-llm.provider.ts # Adapter sẵn sàng cho @google/genai (Phase 2)
│   │   └── voice/                     # [VOICE ADAPTERS - CẮM LÀ CHẠY]
│   │       ├── static-r2-voice.provider.ts  # MVP: Trả URL file .opus/.mp3 đã bake trên R2
│   │       ├── zerotts-voice.provider.ts    # Adapter gọi ZeroTTS HTTP/Worker microservice (VI)
│   │       └── fallback-tts.provider.ts     # Placeholder cho tiếng Anh (EN) sau này
│   │
│   ├── modules/                       # [PRESENTATION - FEATURE MODULES]
│   │   ├── lobby/
│   │   │   ├── components/            # ScenarioCard, CategoryFilterBar, CollectionStats
│   │   │   └── LobbyView.tsx
│   │   ├── arena/
│   │   │   ├── canvas/
│   │   │   │   └── fx-canvas-engine.ts# Engine HTML5 Canvas (Particles, Shockwave, X-Ray Dust)
│   │   │   ├── audio/
│   │   │   │   └── sound-manager.ts   # Howler.js wrapper: SFX + Voice Interruption + Stealth Mode
│   │   │   ├── components/
│   │   │   │   ├── SurvivalMeters.tsx # 3 thanh chỉ số + dấu chấm Reigns + delta bay lên
│   │   │   │   ├── NpcAvatarSvg.tsx   # Avatar biểu cảm động (angry/smug/shocked/impressed)
│   │   │   │   ├── SpeechBubbleXray.tsx
│   │   │   │   └── TacticalCardHand.tsx # Cơ chế kéo/vuốt 3D bằng Framer Motion / Pointer
│   │   │   ├── hooks/
│   │   │   │   └── useArenaController.ts
│   │   │   └── ArenaClientView.tsx    # 'use client' wrapper chính của game
│   │   ├── result/
│   │   │   ├── components/
│   │   │   │   ├── StampSlamCard.tsx  # Hiệu ứng đóng dấu mộc "CỘP!"
│   │   │   │   ├── HoloLootCard.tsx   # Thẻ bí kíp 3D ánh kim nghiêng theo chuột/ngón tay
│   │   │   │   └── CopyTemplateBox.tsx# 1-Tap Copy có fallback
│   │   │   └── ResultView.tsx
│   │   └── shared/
│   │       ├── ThemeToggle.tsx        # Nút chuyển Dark/Light Mode mượt
│   │       ├── LocaleSwitcher.tsx     # Nút chuyển VI / EN giữ nguyên đường dẫn
│   │       └── AudioStealthToggle.tsx # 3 nấc: Full Audio / Chỉ SFX / Chế độ Công ty (Im lặng)
│   │
│   ├── components/
│   │   └── ui/                        # Các component chuẩn shadcn/ui (Button, Card, Badge, Tabs, Dialog, Toast)
│   ├── i18n/
│   │   ├── routing.ts                 # Cấu hình locales: ['vi', 'en'], defaultLocale: 'vi'
│   │   └── request.ts
│   ├── types/                         # Shared TypeScript Definitions
│   │   ├── cloudflare-env.d.ts        # Sinh tự động bởi `wrangler types`
│   │   ├── api.types.ts               # ApiResponse<T>, PaginatedResponse<T>, ErrorCode
│   │   └── audio.types.ts             # AudioMode, SfxEventName, VoicePresetId
│   └── middleware.ts                  # Kết hợp next-intl routing + Security headers
│
├── tests/
│   ├── unit/                          # Vitest pure unit tests (Domain + Application)
│   ├── integration/                   # Vitest + @cloudflare/vitest-pool-workers (D1, R2, KV, API)
│   └── e2e/                           # Playwright full browser tests (Mobile + Desktop)
├── wrangler.jsonc                     # Cấu hình toàn bộ bindings Cloudflare
├── open-next.config.ts                # Cấu hình @opennextjs/cloudflare + R2 cache
├── drizzle.config.ts                  # Cấu hình Drizzle Kit cho D1
├── components.json                    # Cấu hình shadcn/ui
├── vitest.config.ts                   # Cấu hình Unit Test
├── vitest.integration.config.ts       # Cấu hình Workers Pool Integration Test
└── playwright.config.ts               # Cấu hình E2E Test
```

---

## 3. THIẾT KẾ CƠ SỞ DỮ LIỆU SQLITE TRÊN CLOUDFLARE D1 (DRIZZLE ORM)

### 3.1. Nguyên tắc thiết kế SQLite cho Đa ngôn ngữ & Hiệu năng Edge

* **Tách bảng dịch (`*_i18n`):** Mọi nội dung cần hiển thị song ngữ (`vi`, `en`) được tách sang bảng dịch với khóa chính kép `(entity_id, locale)`. Khi mở rộng sang tiếng Nhật (`ja`) hoặc Hàn (`ko`), chỉ cần chèn thêm dòng dữ liệu mới, **không phải sửa cấu trúc bảng**.
* **Định danh & Thời gian:** Dùng `TEXT` (UUIDv7 hoặc `nanoid`) làm khóa chính, dùng `INTEGER` (Unix epoch milliseconds) cho timestamp để SQLite sắp xếp và đánh index cực nhanh.
* **Audio Key tách theo ngôn ngữ:** Mỗi bản ghi câu thoại dịch (`turn_i18n`, `card_i18n`) gắn trực tiếp cột `audio_r2_key` tương ứng với ngôn ngữ đó (VD: `voices/vi/late_zalo/t1_boss.opus` vs `voices/en/late_zalo/t1_boss.opus`).

### 3.2. Schema mẫu (`src/infrastructure/db/schema.ts`)

```typescript
import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core';

// 1. Bảng Tình Huống (Ngôn ngữ trung lập - Logic cốt lõi)
export const scenarios = sqliteTable('scenarios', {
  id: text('id').primaryKey(), // VD: 'late_zalo'
  slug: text('slug').notNull().unique(),
  code: text('code').notNull(), // VD: '#01'
  category: text('category', { enum: ['boss', 'traxanh', 'salary'] }).notNull(),
  npcType: text('npc_type', { enum: ['boss', 'traxanh', 'hr'] }).notNull(),
  isPremium: integer('is_premium', { mode: 'boolean' }).notNull().default(false),
  survivalRatePct: integer('survival_rate_pct').notNull().default(15),
  initialGoal: integer('initial_goal').notNull().default(50),
  initialRapport: integer('initial_rapport').notNull().default(50),
  initialBoundary: integer('initial_boundary').notNull().default(50),
  sortOrder: integer('sort_order').notNull().default(0),
  published: integer('published', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at').notNull(),
});

// 2. Bản dịch Tình huống + Thẻ Bí Kíp (vi / en)
export const scenarioTranslations = sqliteTable(
  'scenario_translations',
  {
    scenarioId: text('scenario_id')
      .notNull()
      .references(() => scenarios.id, { onDelete: 'cascade' }),
    locale: text('locale', { enum: ['vi', 'en'] }).notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle').notNull(),
    npcName: text('npc_name').notNull(),
    introNarration: text('intro_narration').notNull(), // Giọng dẫn chuyện mở màn
    introAudioKey: text('intro_audio_key'),            // Key file trên Cloudflare R2
    lootBookRef: text('loot_book_ref').notNull(),
    lootTitle: text('loot_title').notNull(),
    lootBulletsJson: text('loot_bullets_json').notNull(), // JSON string: string[] (3 gạch đầu dòng)
    copyTemplate: text('copy_template').notNull(),
  },
  (t) => [primaryKey({ columns: [t.scenarioId, t.locale] })]
);

// 3. Bảng Hiệp Đấu & Phản Ứng Theo Nhánh
export const scenarioTurns = sqliteTable(
  'scenario_turns',
  {
    id: text('id').primaryKey(),
    scenarioId: text('scenario_id')
      .notNull()
      .references(() => scenarios.id, { onDelete: 'cascade' }),
    turnIndex: integer('turn_index').notNull(), // 0, 1, 2
    // 'initial' cho hiệp 0; 'hard' | 'soft' | 'tactical' cho nhánh phản ứng ở hiệp >= 1
    triggerStyle: text('trigger_style', { enum: ['initial', 'hard', 'soft', 'tactical'] }).notNull(),
    mood: text('mood', { enum: ['calm', 'smug', 'suspicious', 'angry', 'shocked', 'impressed'] }).notNull(),
    shouldShake: integer('should_shake', { mode: 'boolean' }).notNull().default(false),
    sfxTrigger: text('sfx_trigger'), // VD: 'boss_slam', 'zalo_ping', 'traxanh_chime'
  },
  (t) => [index('idx_turns_scenario').on(t.scenarioId, t.turnIndex)]
);

// 4. Bản dịch Lời thoại NPC + Suy nghĩ X-Quang + Audio R2
export const scenarioTurnTranslations = sqliteTable(
  'scenario_turn_translations',
  {
    turnId: text('turn_id')
      .notNull()
      .references(() => scenarioTurns.id, { onDelete: 'cascade' }),
    locale: text('locale', { enum: ['vi', 'en'] }).notNull(),
    metaLabel: text('meta_label').notNull(),   // VD: 'Zalo Công Ty • 22:31'
    moodLabel: text('mood_label').notNull(),   // VD: 'NỔI ĐÓA' / 'FURIOUS'
    speechText: text('speech_text').notNull(),
    xrayThought: text('xray_thought').notNull(),
    audioR2Key: text('audio_r2_key'),          // File lồng tiếng NPC trên R2
  },
  (t) => [primaryKey({ columns: [t.turnId, t.locale] })]
);

// 5. Bảng Lá Bài Phản Đòn (3 lá mỗi hiệp)
export const turnCards = sqliteTable(
  'turn_cards',
  {
    id: text('id').primaryKey(),
    scenarioId: text('scenario_id')
      .notNull()
      .references(() => scenarios.id, { onDelete: 'cascade' }),
    turnIndex: integer('turn_index').notNull(),
    style: text('style', { enum: ['hard', 'soft', 'tactical'] }).notNull(),
    voiceEmotion: text('voice_emotion', { enum: ['angry', 'cheerful', 'tactical'] }).notNull(),
    deltaGoal: integer('delta_goal').notNull(),
    deltaRapport: integer('delta_rapport').notNull(),
    deltaBoundary: integer('delta_boundary').notNull(),
    riskGoal: integer('risk_goal').notNull().default(1),       // 0 | 1 | 2 (Dấu chấm Reigns)
    riskRapport: integer('risk_rapport').notNull().default(1),
    riskBoundary: integer('risk_boundary').notNull().default(1),
  },
  (t) => [index('idx_cards_scenario_turn').on(t.scenarioId, t.turnIndex)]
);

// 6. Bản dịch Lá Bài + Giọng đọc thử theo cảm xúc
export const turnCardTranslations = sqliteTable(
  'turn_card_translations',
  {
    cardId: text('card_id')
      .notNull()
      .references(() => turnCards.id, { onDelete: 'cascade' }),
    locale: text('locale', { enum: ['vi', 'en'] }).notNull(),
    badgeLabel: text('badge_label').notNull(), // VD: 'CỨNG RẮN' / 'BLUNT'
    shortTitle: text('short_title').notNull(), // In trên mặt lá bài
    fullLine: text('full_line').notNull(),     // Hiện khi xem trước & đọc thoại
    audioR2Key: text('audio_r2_key'),          // Giọng đọc cảm xúc trên R2
  },
  (t) => [primaryKey({ columns: [t.cardId, t.locale] })]
);

// 7. Bảng Phiên Chơi (Hỗ trợ cả Guest ẩn danh lẫn User đã đăng nhập)
export const matchSessions = sqliteTable(
  'match_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id'),             // Null nếu là Guest
    guestTokenHash: text('guest_token_hash'),
    scenarioId: text('scenario_id')
      .notNull()
      .references(() => scenarios.id),
    locale: text('locale', { enum: ['vi', 'en'] }).notNull().default('vi'),
    currentTurnIndex: integer('current_turn_index').notNull().default(0),
    goalScore: integer('goal_score').notNull(),
    rapportScore: integer('rapport_score').notNull(),
    boundaryScore: integer('boundary_score').notNull(),
    historyJson: text('history_json').notNull().default('[]'), // Mảng các cardId đã đánh
    xrayUsedCount: integer('xray_used_count').notNull().default(0),
    status: text('status', { enum: ['in_progress', 'completed'] }).notNull().default('in_progress'),
    endingStampCode: text('ending_stamp_code'), // 'MASTER_NEGOTIATOR' | 'YES_MAN' | 'BRIDGE_BURNER' | 'EMPTY_HANDED' | 'SURVIVOR'
    createdAt: integer('created_at').notNull(),
    completedAt: integer('completed_at'),
  },
  (t) => [
    index('idx_matches_user').on(t.userId),
    index('idx_matches_guest').on(t.guestTokenHash),
  ]
);

// 8. Bộ Sưu Tập Bí Kíp Đã Mở Khóa của Người Dùng
export const userUnlockedLoots = sqliteTable(
  'user_unlocked_loots',
  {
    ownerKey: text('owner_key').notNull(), // 'user:{id}' hoặc 'guest:{hash}'
    scenarioId: text('scenario_id')
      .notNull()
      .references(() => scenarios.id, { onDelete: 'cascade' }),
    bestStampCode: text('best_stamp_code').notNull(),
    unlockedAt: integer('unlocked_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerKey, t.scenarioId] })]
);
```

---

## 4. KIẾN TRÚC PORTS & ADAPTERS CHO LLM (GEMINI) & VOICE (ZEROTTS)

Để đảm bảo yêu cầu **"tạm thời triển khai sau, nhưng viết sao cho cực kỳ dễ thay thế, mở rộng và cập nhật"**, hệ thống khóa chặt tầng nghiệp vụ thông qua các Interface (Ports) bất biến.

### 4.1. Hợp đồng LLM (`src/domain/ports/llm.provider.port.ts`)

```typescript
import type { Locale } from '../value-objects/locale.vo';

export interface CustomScenarioPrompt {
  userSituation: string;
  npcArchetype: 'boss' | 'traxanh' | 'hr';
  locale: Locale;
}

export interface GeneratedScenarioDraft {
  title: string;
  openingSpeech: string;
  openingXray: string;
  suggestedCards: Array<{
    style: 'hard' | 'soft' | 'tactical';
    shortTitle: string;
    fullLine: string;
  }>;
}

export interface ILLMProvider {
  readonly providerName: string;
  isAvailable(): boolean;
  generateScenarioDraft(input: CustomScenarioPrompt): Promise<GeneratedScenarioDraft>;
  critiqueCustomReply(input: {
    context: string;
    userReply: string;
    locale: Locale;
  }): Promise<{ scoreDelta: { goal: number; rapport: number; boundary: number }; coachTip: string }>;
}
```

* **MVP Implementation (`NoopMockLLMProvider`):** Trả về dữ liệu mock hoặc throw `FeatureNotEnabledError` rõ ràng; không tốn chi phí và không cần API key khi chạy MVP thẻ bài.
* **Phase 2 Implementation (`GeminiLLMProvider`):** Dùng SDK chính thức `@google/genai`, cấu hình Structured JSON Output (Zod-to-JSON-Schema) với model `gemini-2.5-flash` (nhanh, rẻ cho đối đáp công sở). Đổi nhà cung cấp trong `container.ts` dựa vào biến môi trường `LLM_PROVIDER=none|gemini`.

### 4.2. Hợp đồng Giọng nói & Kiến trúc tích hợp ZeroTTS (`src/domain/ports/voice.provider.port.ts`)

Dựa trên đặc tính thực tế của **`zeroweight-ai/ZeroTTS`** (model TTS tiếng Việt mã nguồn mở MIT, nhẹ \~202M tham số, chạy CPU nhanh gấp 2 lần thời gian thực RTF $\approx 0.5\times$, TTFA $\approx 70\text{ms}$, đi kèm 8 bộ giọng preset `maichi`, `baotrang`, `kimoanh`, `hamy`, `giahuy`, `huuduc`, `quangminh`, `tiendat` và hỗ trợ voice latents `.npz`):

```typescript
import type { Locale } from '../value-objects/locale.vo';
import type { VoiceEmotion } from '../value-objects/voice-emotion.vo';

export type VoiceCharacterRole =
  | 'narrator'
  | 'npc_boss'
  | 'npc_traxanh'
  | 'npc_hr'
  | 'player_card';

export interface VoiceSynthesisRequest {
  text: string;
  locale: Locale;
  role: VoiceCharacterRole;
  emotion: VoiceEmotion;
  cacheKey?: string; // Dùng để tra cứu/ghi vào Cloudflare R2
}

export interface VoiceSynthesisResult {
  audioUrl: string;          // URL phát trực tiếp từ Cloudflare R2 CDN hoặc Blob/Stream URL
  mimeType: 'audio/ogg' | 'audio/mpeg' | 'audio/wav';
  source: 'r2_cache' | 'live_provider' | 'silent_fallback';
  durationMs?: number;
}

export interface IVoiceProvider {
  readonly providerName: string;
  supportsLocale(locale: Locale): boolean;
  synthesize(request: VoiceSynthesisRequest): Promise<VoiceSynthesisResult>;
}
```

#### Chiến lược 2 Giai đoạn cho ZeroTTS (Vừa tối ưu chi phí, vừa chuẩn Clean Architecture):

1. **Giai đoạn MVP — Offline Voice Baking vào Cloudflare R2 (`StaticR2VoiceProvider`):**
   * Vì Cloudflare Workers không chạy trực tiếp Python/ONNX 202M params trong giới hạn RAM Worker, hệ thống cung cấp sẵn script `scripts/bake-voices-zerotts.py`.
   * Script đọc kịch bản Tiếng Việt từ D1/JSON, gọi thư viện Python `zerotts` (chạy trên máy local hoặc GitHub Actions CPU — **miễn phí 100%**) với bản đồ ánh xạ nhân vật sang preset giọng của ZeroTTS:
     * `narrator` $\rightarrow$ `tiendat` (sôi nổi, năng lượng cao) hoặc `baotrang` (tin tức, rõ ràng)
     * `npc_boss` $\rightarrow$ `quangminh` (dứt khoát) / `huuduc` (trầm, điềm đạm áp đặt)
     * `npc_traxanh` $\rightarrow$ `hamy` (trẻ, cao, biểu cảm)
     * `player_card` (`cheerful` / `tactical` / `angry`) $\rightarrow$ `maichi` / `giahuy` kết hợp tùy chỉnh `audio_temperature` và `cfg_scale` của ZeroTTS.
   * File xuất `.wav` được nén sang `.opus` (qua `ffmpeg` 32kbps, siêu nhẹ \~15–25KB/câu) rồi upload thẳng lên **Cloudflare R2** (`MEDIA_BUCKET`).
   * Khi người dùng chơi trên Web, `StaticR2VoiceProvider` trả ngay URL CDN của R2 với độ trễ $0\text{ms}$.
2. **Giai đoạn Mở rộng — Real-time Voice Router (`VoiceRouterService` + `ZeroTTSVoiceProvider`):**
   * Khi bật chế độ tình huống động (tạo từ Gemini), `VoiceRouterService` kiểm tra:
     1. Kiểm tra `R2StorageService.exists(cacheKey)` $\rightarrow$ Có thì trả ngay (Read-Through Cache).
     2. Nếu chưa có và `locale === 'vi'` $\rightarrow$ gọi `ZeroTTSVoiceProvider` (HTTP adapter gọi tới ZeroTTS FastAPI/ONNX service chạy trên Cloudflare Containers hoặc CPU VPS giá rẻ).
     3. Nếu `locale === 'en'` $\rightarrow$ tự động định tuyến sang `EnglishVoiceProvider` (dễ cắm Kokoro/ElevenLabs/Gemini TTS sau này mà không sửa bất kỳ dòng code nào của game).
     4. Ghi ngược file vừa sinh vào R2 để lần sau không bao giờ phải sinh lại câu trùng lặp.

---

## 5. ĐẶC TẢ ĐA NGÔN NGỮ (i18n: VI & EN) & DARK / LIGHT MODE

### 5.1. Đa ngôn ngữ (`next-intl`)

* **Routing:**
  * Tiếng Việt (mặc định): `/vi`, `/vi/arena/tin-nhan-zalo-22h30`
  * Tiếng Anh: `/en`, `/en/arena/late-night-slack-ping` (hoặc dùng chung `slug` chuẩn hóa `/en/arena/late-zalo-2230` để liên kết mượt khi bấm nút chuyển ngôn ngữ ngay giữa trận!).
  * **Quy ước Agent:** Dùng chung `slug` cố định giữa `vi` và `en` (VD: `late-night-ping`, `credit-stealer`, `salary-freeze`) để nút `LocaleSwitcher` chuyển đổi ngôn ngữ ngay lập tức mà không gặp lỗi 404.
* **Bản địa hóa (Localization) thay vì dịch máy (Translation):**
  * Bản `vi`: Bối cảnh *Zalo công ty 22:30*, *Chị Vy Trà Xanh*, *Bánh vẽ KPI*.
  * Bản `en`: Bối cảnh *10:30 PM Slack Ping*, *Credit-Stealing Coworker*, *Budget Freeze Salary Review* — giữ nguyên cấu trúc kịch bản & chỉ số trong SQLite, chỉ thay bảng `*_translations`.

### 5.2. Hệ thống Dark Mode & Light Mode (Neo-Brutalism + shadcn/ui Tokens)

Tích hợp `next-themes` với CSS Variables trong `src/app/globals.css`. Thiết kế đảm bảo cả 2 chế độ đều giữ trọn bản sắc **Neo-Brutalism** (viền sắc nét, bóng đổ cứng, độ tương phản cao đạt chuẩn WCAG AA):

```css
:root {
  /* Light Mode: Hồ Sơ Công Sở Ban Ngày */
  --background: #fbf7ee;           /* Giấy hồ sơ ấm */
  --foreground: #121215;           /* Mực đen đậm */
  --card: #ffffff;
  --card-foreground: #121215;
  --primary: #ffe600;              /* Vàng Post-it */
  --primary-foreground: #121215;
  --accent-tactical: #7c3aed;      /* Tím Chiến thuật */
  --accent-hard: #ff3b30;          /* Đỏ Cứng rắn */
  --accent-soft: #10b981;          /* Xanh Nhún nhường */
  --accent-xray: #06b6d4;          /* Xanh Tia X-Quang */
  --border-brutal: #121215;
  --shadow-brutal: 4px 4px 0px #121215;
  --dot-pattern: rgba(18, 18, 21, 0.08);
}

.dark {
  /* Dark Mode: "OT 22:30 Comic Noir" — Êm mắt ban đêm, nổi bật thẻ bài */
  --background: #0e0f14;           /* Nền tối sâu */
  --foreground: #f4f4f5;
  --card: #181a22;                 /* Bề mặt thẻ tối */
  --card-foreground: #f4f4f5;
  --primary: #ffe600;              /* Giữ vàng Post-it làm điểm sáng thương hiệu */
  --primary-foreground: #0e0f14;
  --accent-tactical: #a78bfa;      /* Tím sáng dễ đọc trên nền tối */
  --accent-hard: #fb7185;
  --accent-soft: #34d399;
  --accent-xray: #22d3ee;
  --border-brutal: #e4e4e7;        /* Viền sáng sắc nét kiểu Neo-Brutal Dark */
  --shadow-brutal: 4px 4px 0px #000000;
  --dot-pattern: rgba(255, 230, 0, 0.08);
}
```

* **Lưu ý cho Canvas Engine (`fx-canvas-engine.ts`):** Đọc màu viền hạt từ `getComputedStyle(document.documentElement)` theo theme hiện tại để hạt hiệu ứng trên Canvas luôn tương phản đẹp ở cả Dark Mode lẫn Light Mode.

---

## 6. CẤU HÌNH HẠ TẦNG CLOUDFLARE (`wrangler.jsonc` & `open-next.config.ts`)

### 6.1. `wrangler.jsonc`

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "workplace-sparring-arena",
  "main": ".open-next/worker.js",
  "compatibility_date": "2026-12-08",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS"
  },
  "observability": {
    "enabled": true
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "workplace-sparring-db",
      "database_id": "<REPLACE_WITH_D1_ID>",
      "migrations_dir": "drizzle/migrations"
    }
  ],
  "r2_buckets": [
    {
      "binding": "MEDIA_BUCKET",
      "bucket_name": "workplace-sparring-media"
    },
    {
      "binding": "NEXT_INC_CACHE_R2_BUCKET",
      "bucket_name": "workplace-sparring-next-cache"
    }
  ],
  "kv_namespaces": [
    {
      "binding": "APP_KV",
      "id": "<REPLACE_WITH_KV_ID>"
    }
  ],
  "vars": {
    "LLM_PROVIDER": "none",
    "VOICE_PROVIDER": "static_r2",
    "PUBLIC_R2_CDN_URL": "https://media.yourdomain.com"
  }
}
```

### 6.2. Quản lý Biến Môi Trường & Secrets (Qua `wrangler secret put`)

* `GEMINI_API_KEY`: Chỉ dùng khi `LLM_PROVIDER=gemini`.
* `ZEROTTS_API_URL` & `ZEROTTS_API_TOKEN`: Chỉ dùng khi `VOICE_PROVIDER=zerotts`.
* `TURNSTILE_SECRET_KEY` & `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: Chống bot cho Guest Session.
* `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: Xác thực 1 chạm.
* `SEPAY_WEBHOOK_SECRET`: Xác thực chữ ký giao dịch VietQR.

---

## 7. HỢP ĐỒNG API RESTFUL (`/api/v1/*`)

Tất cả API trả về cấu trúc chuẩn hóa `ApiResponse<T>` định nghĩa trong `src/types/api.types.ts`:

```typescript
export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; details?: unknown } };
```

| Endpoint | Method | Chức năng & Ghi chú Kỹ thuật |
| :--- | :--- | :--- |
| `/api/v1/scenarios?locale=vi&category=all` | `GET` | Trả danh sách Kiếp nạn. Ưu tiên đọc từ **Cloudflare KV** (TTL 300s), miss mới query **D1**. |
| `/api/v1/matches` | `POST` | Khởi tạo ván đấu mới (`scenarioId`, `locale`, `turnstileToken?`). Tạo `matchId`, lưu vào D1, trả về trạng thái Hiệp 1 + 3 lá bài đã xáo trộn + audio URLs. |
| `/api/v1/matches/[id]/turn` | `POST` | Gửi nước đi (`cardId`, `turnIndex`). Kiểm tra **Idempotency** (`turnIndex === currentTurnIndex`), gọi `ArenaStateMachine` tính điểm, cập nhật D1, trả về phản ứng NPC ở hiệp tiếp theo hoặc Dấu Mộc kết quả + Thẻ Bí Kíp nếu kết thúc. |
| `/api/v1/matches/[id]/xray` | `POST` | Ghi nhận sự kiện dùng Kính X-Quang (tăng `xrayUsedCount` trong D1) và trả về `xrayThought` (tránh lộ toàn bộ suy nghĩ của các hiệp sau ngay trong payload đầu tiên). |
| `/api/v1/audio/synthesize` | `POST` | Nhận `VoiceSynthesisRequest`, đi qua `VoiceRouterService` (R2 Cache $\rightarrow$ ZeroTTS/Fallback). Áp dụng Rate Limit trên KV. |
| `/api/v1/webhooks/payment` | `POST` | Nhận thông báo chuyển khoản VietQR, xác thực chữ ký, nâng cấp quyền người dùng trong D1 theo cơ chế Idempotent transaction. |

---

## 8. CHIẾN LƯỢC KIỂM THỬ TOÀN DIỆN (UNIT, INTEGRATION & E2E)

Coding Agents bắt buộc phải viết test song song với code theo mô hình Kim tự tháp Kiểm thử (Testing Pyramid).

### 8.1. Unit Tests (`tests/unit/` — Chạy bằng `pnpm test:unit`)

* **Công cụ:** Vitest (môi trường Node thuần, chạy xong trong $< 2$ giây).
* **Phạm vi bắt buộc ($\ge 90\%$ coverage cho `src/domain/` & `src/application/`):**
  * `arena-state-machine.test.ts`: Kiểm tra cộng/trừ 3 chỉ số, giới hạn biên $[0, 100]$, điều kiện knock-out sớm khi có chỉ số chạm $0$, và phân loại chính xác 5 loại Dấu Mộc (`CAO THỦ ĐÀM PHÁN`, `THÁNH ÔM VIỆC`, `CHIẾN THẦN HƠN THUA`, `TRẮNG TAY MỤC TIÊU`, `SỐNG SÓT`).
  * `play-card.usecase.test.ts`: Dùng `InMemoryScenarioRepository` & `InMemoryMatchRepository` để kiểm tra luồng chơi hết 3 hiệp, từ chối gửi trùng hiệp (Idempotency), từ chối `cardId` không thuộc hiệp hiện tại.
  * `voice-router.service.test.ts`: Kiểm tra fallback khi R2 miss, kiểm tra routing `vi` $\rightarrow$ `ZeroTTSVoiceProvider`, `en` $\rightarrow$ `FallbackTTSProvider`, và kiểm tra tính năng ngắt giọng khi chế độ im lặng bật.

### 8.2. Integration Tests (`tests/integration/` — Chạy bằng `pnpm test:integration`)

* **Công cụ:** Vitest + **`@cloudflare/vitest-pool-workers`** (mô phỏng chính xác runtime `workerd` với D1 SQLite, R2, KV thật trong bộ nhớ cục bộ — cô lập sạch sau mỗi test case).
* **Phạm vi bắt buộc:**
  * `d1-scenario.repository.integration.test.ts`: Chạy toàn bộ SQL migrations vào D1 test, nạp seed song ngữ (`vi`, `en`), kiểm tra truy vấn trả đúng dữ liệu theo `locale` và không bị lẫn ngôn ngữ.
  * `match-api.integration.test.ts`: Gọi trực tiếp luồng `POST /api/v1/matches` $\rightarrow$ 3 lần `POST /api/v1/matches/[id]/turn` $\rightarrow$ xác minh bản ghi `match_sessions` chuyển sang `completed` và `user_unlocked_loots` được mở khóa trong D1.
  * `kv-cache-and-ratelimit.integration.test.ts`: Xác minh hit/miss cache kịch bản trên KV và chặn request vượt ngưỡng tần suất (trả HTTP `429`).
  * `r2-voice-cache.integration.test.ts`: Xác minh đọc/ghi file audio mẫu vào `MEDIA_BUCKET` trên R2 giả lập.

### 8.3. End-to-End Tests (`tests/e2e/` — Chạy bằng `pnpm test:e2e`)

* **Công cụ:** **Playwright** chạy trên 2 profile thiết bị: **Mobile Chrome (`390×844` — Touch enabled)** và **Desktop Chrome (`1280×800`)**.
* **Các kịch bản E2E cốt lõi bắt buộc pass trước khi merge:**
  1. **Zero-Typing Full Gameplay Loop:** Mở `/vi` $\rightarrow$ Chọn Kiếp nạn #01 $\rightarrow$ Bấm `👁️ X-QUANG` thấy lộ suy nghĩ thật $\rightarrow$ Thực hiện thao tác chạm/kéo thẻ bài qua đủ 3 hiệp $\rightarrow$ Xác nhận xuất hiện Dấu Mộc kết quả và Thẻ Bí Kíp 3D $\rightarrow$ Bấm tab Câu Mẫu & nút Copy 1 chạm thấy thông báo thành công.
  2. **i18n Switching Flow:** Chuyển từ `/vi` sang `/en` ngay tại Sảnh và tại Sân Đấu $\rightarrow$ Xác nhận toàn bộ UI, lời thoại NPC và tên lá bài chuyển sang Tiếng Anh mượt mà không lỗi 404.
  3. **Dark / Light Mode Persistence:** Bấm nút đổi Dark Mode $\rightarrow$ Xác nhận thẻ `<html>` có class `dark` và biến CSS `--background` đổi đúng mã tối $\rightarrow$ Reload trang vẫn giữ nguyên Dark Mode.
  4. **Audio Stealth Mode (Chế độ Công ty):** Chuyển giữa 3 chế độ `Full` / `SFX Only` / `Muted` $\rightarrow$ Xác nhận lưu trạng thái vào `localStorage` và không phát sinh uncaught audio errors trên trình duyệt không có tương tác trước.
  5. **Dynamic OG Share Image:** Gọi `GET /vi/arena/late-zalo/opengraph-image` trả về HTTP `200` với header `Content-Type: image/png`.

---

## 9. LỘ TRÌNH TRIỂN KHAI THEO PHA CHO CODING AGENTS (EXECUTION PLAN)

Coding Agents nên thực hiện tuần tự từng Phase và chạy pass toàn bộ test của Phase đó trước khi sang Phase tiếp theo:

* **Phase 1 — Project Scaffold & Cloudflare Foundation:**
  * Khởi tạo Next.js + TypeScript + Tailwind + `shadcn/ui` + `@opennextjs/cloudflare` + `wrangler.jsonc`.
  * Thiết lập `next-intl` (`vi`, `en`) và `next-themes` (Light/Dark Neo-Brutalist CSS tokens).
  * Thiết lập Vitest, Workers Pool và Playwright config; chạy lệnh `pnpm cf-typegen` sinh `cloudflare-env.d.ts`.
* **Phase 2 — Domain Core & Pure Unit Tests:**
  * Code toàn bộ `src/domain/` (Entities, Value Objects, `ArenaStateMachine`, Ports cho Repo/Cache/Storage/LLM/Voice).
  * Viết và chạy pass 100% `tests/unit/` cho Domain & Application Use Cases.
* **Phase 3 — D1 SQLite, R2, KV & Infrastructure Adapters:**
  * Viết Drizzle schema (`src/infrastructure/db/schema.ts`), tạo SQL migration, viết `scripts/seed-d1.ts` cho 3–5 tình huống song ngữ `vi`/`en` đầu tiên.
  * Triển khai `D1ScenarioRepository`, `D1MatchRepository`, `KVCacheService`, `R2StorageService`, `NoopMockLLMProvider`, `GeminiLLMProvider` (skeleton sẵn sàng), `StaticR2VoiceProvider`, `ZeroTTSVoiceProvider` (skeleton gọi HTTP API).
  * Viết API Route Handlers (`/api/v1/*`) và chạy pass toàn bộ `tests/integration/` trên Miniflare.
* **Phase 4 — High-Impact UI, Canvas FX & Howler Audio Engine:**
  * Dựng 3 màn hình (`LobbyView`, `ArenaClientView`, `ResultView`) sử dụng `shadcn/ui` kết hợp Framer Motion (kéo/vuốt thẻ 3D), `fx-canvas-engine.ts` (hạt, tia X-Quang, bụi dấu mộc) và `sound-manager.ts` (SFX + Voice Interruption + nút Chế độ Công ty).
  * Tạo Dynamic OG Image (`opengraph-image.tsx`) tự sinh ảnh kết quả song ngữ.
* **Phase 5 — E2E Verification, Voice Baking & Production Deploy:**
  * Viết và chạy pass toàn bộ bộ test Playwright (`tests/e2e/`) trên cả Mobile & Desktop.
  * Chạy script `scripts/bake-voices-zerotts.py` sinh file giọng Tiếng Việt từ ZeroTTS, nén `.opus` và upload lên Cloudflare R2.
  * Chạy `pnpm run deploy` đẩy toàn bộ ứng dụng lên Cloudflare Workers.