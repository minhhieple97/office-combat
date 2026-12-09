CREATE TABLE `match_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`guest_token_hash` text,
	`scenario_id` text NOT NULL,
	`locale` text DEFAULT 'vi' NOT NULL,
	`current_turn_index` integer DEFAULT 0 NOT NULL,
	`goal_score` integer NOT NULL,
	`rapport_score` integer NOT NULL,
	`boundary_score` integer NOT NULL,
	`history_json` text DEFAULT '[]' NOT NULL,
	`xray_used_count` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`ending_stamp_code` text,
	`created_at` integer NOT NULL,
	`completed_at` integer,
	`completion_write_id` text,
	FOREIGN KEY (`scenario_id`) REFERENCES `scenarios`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "match_has_one_owner" CHECK(("match_sessions"."user_id" IS NULL) != ("match_sessions"."guest_token_hash" IS NULL)),
	CONSTRAINT "match_scores_are_valid" CHECK("match_sessions"."goal_score" BETWEEN 0 AND 100 AND "match_sessions"."rapport_score" BETWEEN 0 AND 100 AND "match_sessions"."boundary_score" BETWEEN 0 AND 100),
	CONSTRAINT "match_completion_is_consistent" CHECK(("match_sessions"."status" = 'in_progress' AND "match_sessions"."completed_at" IS NULL AND "match_sessions"."ending_stamp_code" IS NULL) OR ("match_sessions"."status" = 'completed' AND "match_sessions"."completed_at" IS NOT NULL AND "match_sessions"."ending_stamp_code" IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX `idx_matches_user` ON `match_sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_matches_guest` ON `match_sessions` (`guest_token_hash`);--> statement-breakpoint
CREATE INDEX `idx_matches_scenario` ON `match_sessions` (`scenario_id`);--> statement-breakpoint
CREATE TABLE `payment_orders` (
	`code` text PRIMARY KEY NOT NULL,
	`owner_key` text NOT NULL,
	`amount` integer NOT NULL,
	`provider_event_id` text,
	`paid_at` integer,
	CONSTRAINT "payment_amount_is_positive" CHECK("payment_orders"."amount" > 0),
	CONSTRAINT "payment_settlement_is_consistent" CHECK(("payment_orders"."provider_event_id" IS NULL) = ("payment_orders"."paid_at" IS NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_orders_provider_event_id_unique` ON `payment_orders` (`provider_event_id`);--> statement-breakpoint
CREATE INDEX `idx_orders_owner` ON `payment_orders` (`owner_key`);--> statement-breakpoint
CREATE TABLE `rate_limit_windows` (
	`key` text PRIMARY KEY NOT NULL,
	`window_start` integer NOT NULL,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `scenario_translations` (
	`scenario_id` text NOT NULL,
	`locale` text NOT NULL,
	`title` text NOT NULL,
	`subtitle` text NOT NULL,
	`npc_name` text NOT NULL,
	`intro_narration` text NOT NULL,
	`intro_audio_key` text,
	`loot_book_ref` text NOT NULL,
	`loot_title` text NOT NULL,
	`loot_bullets_json` text NOT NULL,
	`copy_template` text NOT NULL,
	`copy_email_template` text NOT NULL,
	PRIMARY KEY(`scenario_id`, `locale`),
	FOREIGN KEY (`scenario_id`) REFERENCES `scenarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `scenario_turn_translations` (
	`turn_id` text NOT NULL,
	`locale` text NOT NULL,
	`meta_label` text NOT NULL,
	`mood_label` text NOT NULL,
	`speech_text` text NOT NULL,
	`xray_thought` text NOT NULL,
	`audio_r2_key` text,
	PRIMARY KEY(`turn_id`, `locale`),
	FOREIGN KEY (`turn_id`) REFERENCES `scenario_turns`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `scenario_turns` (
	`id` text PRIMARY KEY NOT NULL,
	`scenario_id` text NOT NULL,
	`turn_index` integer NOT NULL,
	`trigger_style` text NOT NULL,
	`mood` text NOT NULL,
	`should_shake` integer DEFAULT false NOT NULL,
	`sfx_trigger` text,
	FOREIGN KEY (`scenario_id`) REFERENCES `scenarios`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "turn_trigger_matches_index" CHECK(("scenario_turns"."turn_index" = 0 AND "scenario_turns"."trigger_style" = 'initial') OR ("scenario_turns"."turn_index" > 0 AND "scenario_turns"."trigger_style" IN ('hard', 'soft', 'tactical')))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_turns_scenario` ON `scenario_turns` (`scenario_id`,`turn_index`,`trigger_style`);--> statement-breakpoint
CREATE TABLE `scenarios` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`code` text NOT NULL,
	`category` text NOT NULL,
	`npc_type` text NOT NULL,
	`is_premium` integer DEFAULT false NOT NULL,
	`survival_rate_pct` integer DEFAULT 15 NOT NULL,
	`initial_goal` integer DEFAULT 50 NOT NULL,
	`initial_rapport` integer DEFAULT 50 NOT NULL,
	`initial_boundary` integer DEFAULT 50 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`published` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `scenarios_slug_unique` ON `scenarios` (`slug`);--> statement-breakpoint
CREATE TABLE `turn_card_translations` (
	`card_id` text NOT NULL,
	`locale` text NOT NULL,
	`badge_label` text NOT NULL,
	`short_title` text NOT NULL,
	`full_line` text NOT NULL,
	`audio_r2_key` text,
	PRIMARY KEY(`card_id`, `locale`),
	FOREIGN KEY (`card_id`) REFERENCES `turn_cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `turn_cards` (
	`id` text PRIMARY KEY NOT NULL,
	`scenario_id` text NOT NULL,
	`turn_index` integer NOT NULL,
	`style` text NOT NULL,
	`voice_emotion` text NOT NULL,
	`delta_goal` integer NOT NULL,
	`delta_rapport` integer NOT NULL,
	`delta_boundary` integer NOT NULL,
	`risk_goal` integer DEFAULT 1 NOT NULL,
	`risk_rapport` integer DEFAULT 1 NOT NULL,
	`risk_boundary` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`scenario_id`) REFERENCES `scenarios`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "card_risks_are_valid" CHECK("turn_cards"."risk_goal" BETWEEN 0 AND 2 AND "turn_cards"."risk_rapport" BETWEEN 0 AND 2 AND "turn_cards"."risk_boundary" BETWEEN 0 AND 2)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_cards_scenario_turn` ON `turn_cards` (`scenario_id`,`turn_index`,`style`);--> statement-breakpoint
CREATE TABLE `user_unlocked_loots` (
	`owner_key` text NOT NULL,
	`scenario_id` text NOT NULL,
	`best_stamp_code` text NOT NULL,
	`unlocked_at` integer NOT NULL,
	PRIMARY KEY(`owner_key`, `scenario_id`),
	FOREIGN KEY (`scenario_id`) REFERENCES `scenarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_loots_scenario` ON `user_unlocked_loots` (`scenario_id`);