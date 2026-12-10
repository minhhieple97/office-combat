ALTER TABLE `match_sessions` ADD `loadout_perk` text;--> statement-breakpoint
ALTER TABLE `scenario_translations` ADD `witness_name` text;--> statement-breakpoint
ALTER TABLE `scenario_translations` ADD `twist_text` text;--> statement-breakpoint
ALTER TABLE `scenario_translations` ADD `stamp_titles_json` text;--> statement-breakpoint
ALTER TABLE `scenarios` ADD `ruleset_version` text DEFAULT 'evidence-v1' NOT NULL;--> statement-breakpoint
ALTER TABLE `scenarios` ADD `format` text DEFAULT 'duel' NOT NULL;--> statement-breakpoint
ALTER TABLE `scenarios` ADD `topic` text;--> statement-breakpoint
ALTER TABLE `scenarios` ADD `loadout_perk` text;--> statement-breakpoint
ALTER TABLE `scenarios` ADD `witness_npc_type` text;--> statement-breakpoint
ALTER TABLE `scenarios` ADD `twist_focus` text;--> statement-breakpoint
ALTER TABLE `scenarios` ADD `twist_style` text;