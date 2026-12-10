import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { arenaRulesets } from "@/domain/entities/match.entity";
import { loadoutPerks, npcTypes, scenarioFormats, scenarioRulesetVersions, scenarioTopics, statKeys } from "@/domain/entities/scenario.entity";

const locales = ["vi", "en"] as const;
const styles = ["hard", "soft", "tactical"] as const;
const endingStamps = ["MASTER_NEGOTIATOR", "YES_MAN", "BRIDGE_BURNER", "EMPTY_HANDED", "SURVIVOR"] as const;

export const scenarios = sqliteTable("scenarios", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  code: text("code").notNull(),
  category: text("category", { enum: ["boss", "traxanh", "salary"] }).notNull(),
  npcType: text("npc_type", { enum: npcTypes }).notNull(),
  rulesetVersion: text("ruleset_version", { enum: scenarioRulesetVersions }).notNull().default("evidence-v1"),
  format: text("format", { enum: scenarioFormats }).notNull().default("duel"),
  topic: text("topic", { enum: scenarioTopics }),
  loadoutPerk: text("loadout_perk", { enum: loadoutPerks }),
  witnessNpcType: text("witness_npc_type", { enum: npcTypes }),
  twistFocus: text("twist_focus", { enum: statKeys }),
  twistStyle: text("twist_style", { enum: styles }),
  isPremium: integer("is_premium", { mode: "boolean" }).notNull().default(false),
  survivalRatePct: integer("survival_rate_pct").notNull().default(15),
  initialGoal: integer("initial_goal").notNull().default(50),
  initialRapport: integer("initial_rapport").notNull().default(50),
  initialBoundary: integer("initial_boundary").notNull().default(50),
  sortOrder: integer("sort_order").notNull().default(0),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
});

export const scenarioTranslations = sqliteTable("scenario_translations", {
  scenarioId: text("scenario_id").notNull().references(() => scenarios.id, { onDelete: "cascade" }),
  locale: text("locale", { enum: locales }).notNull(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
  npcName: text("npc_name").notNull(),
  witnessName: text("witness_name"),
  twistText: text("twist_text"),
  stampTitlesJson: text("stamp_titles_json"),
  introNarration: text("intro_narration").notNull(),
  introAudioKey: text("intro_audio_key"),
  lootBookRef: text("loot_book_ref").notNull(),
  lootTitle: text("loot_title").notNull(),
  lootBulletsJson: text("loot_bullets_json").notNull(),
  copyTemplate: text("copy_template").notNull(),
  copyEmailTemplate: text("copy_email_template").notNull(),
}, (table) => [primaryKey({ columns: [table.scenarioId, table.locale] })]);

export const scenarioTurns = sqliteTable("scenario_turns", {
  id: text("id").primaryKey(),
  scenarioId: text("scenario_id").notNull().references(() => scenarios.id, { onDelete: "cascade" }),
  turnIndex: integer("turn_index").notNull(),
  triggerStyle: text("trigger_style", { enum: ["initial", ...styles] }).notNull(),
  mood: text("mood", { enum: ["calm", "smug", "suspicious", "angry", "shocked", "impressed"] }).notNull(),
  shouldShake: integer("should_shake", { mode: "boolean" }).notNull().default(false),
  sfxTrigger: text("sfx_trigger"),
}, (table) => [
  uniqueIndex("idx_turns_scenario").on(table.scenarioId, table.turnIndex, table.triggerStyle),
  check("turn_trigger_matches_index", sql`(${table.turnIndex} = 0 AND ${table.triggerStyle} = 'initial') OR (${table.turnIndex} > 0 AND ${table.triggerStyle} IN ('hard', 'soft', 'tactical'))`),
]);

export const scenarioTurnTranslations = sqliteTable("scenario_turn_translations", {
  turnId: text("turn_id").notNull().references(() => scenarioTurns.id, { onDelete: "cascade" }),
  locale: text("locale", { enum: locales }).notNull(),
  metaLabel: text("meta_label").notNull(),
  moodLabel: text("mood_label").notNull(),
  speechText: text("speech_text").notNull(),
  xrayThought: text("xray_thought").notNull(),
  audioR2Key: text("audio_r2_key"),
}, (table) => [primaryKey({ columns: [table.turnId, table.locale] })]);

export const turnCards = sqliteTable("turn_cards", {
  id: text("id").primaryKey(),
  scenarioId: text("scenario_id").notNull().references(() => scenarios.id, { onDelete: "cascade" }),
  turnIndex: integer("turn_index").notNull(),
  style: text("style", { enum: styles }).notNull(),
  voiceEmotion: text("voice_emotion", { enum: ["angry", "cheerful", "tactical"] }).notNull(),
  deltaGoal: integer("delta_goal").notNull(),
  deltaRapport: integer("delta_rapport").notNull(),
  deltaBoundary: integer("delta_boundary").notNull(),
  riskGoal: integer("risk_goal").notNull().default(1),
  riskRapport: integer("risk_rapport").notNull().default(1),
  riskBoundary: integer("risk_boundary").notNull().default(1),
}, (table) => [
  uniqueIndex("idx_cards_scenario_turn").on(table.scenarioId, table.turnIndex, table.style),
  check("card_risks_are_valid", sql`${table.riskGoal} BETWEEN 0 AND 2 AND ${table.riskRapport} BETWEEN 0 AND 2 AND ${table.riskBoundary} BETWEEN 0 AND 2`),
]);

export const turnCardTranslations = sqliteTable("turn_card_translations", {
  cardId: text("card_id").notNull().references(() => turnCards.id, { onDelete: "cascade" }),
  locale: text("locale", { enum: locales }).notNull(),
  badgeLabel: text("badge_label").notNull(),
  shortTitle: text("short_title").notNull(),
  fullLine: text("full_line").notNull(),
  audioR2Key: text("audio_r2_key"),
}, (table) => [primaryKey({ columns: [table.cardId, table.locale] })]);

export const matchSessions = sqliteTable("match_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  guestTokenHash: text("guest_token_hash"),
  scenarioId: text("scenario_id").notNull().references(() => scenarios.id),
  locale: text("locale", { enum: locales }).notNull().default("vi"),
  ruleset: text("ruleset", { enum: arenaRulesets }).notNull().default("classic"),
  evidenceJson: text("evidence_json"),
  loadoutPerk: text("loadout_perk", { enum: loadoutPerks }),
  currentTurnIndex: integer("current_turn_index").notNull().default(0),
  goalScore: integer("goal_score").notNull(),
  rapportScore: integer("rapport_score").notNull(),
  boundaryScore: integer("boundary_score").notNull(),
  historyJson: text("history_json").notNull().default("[]"),
  xrayUsedCount: integer("xray_used_count").notNull().default(0),
  status: text("status", { enum: ["in_progress", "completed"] }).notNull().default("in_progress"),
  endingStampCode: text("ending_stamp_code", { enum: endingStamps }),
  createdAt: integer("created_at").notNull(),
  completedAt: integer("completed_at"),
  completionWriteId: text("completion_write_id"),
}, (table) => [
  index("idx_matches_user").on(table.userId),
  index("idx_matches_guest").on(table.guestTokenHash),
  index("idx_matches_scenario").on(table.scenarioId),
  check("match_has_one_owner", sql`(${table.userId} IS NULL) != (${table.guestTokenHash} IS NULL)`),
  check("match_scores_are_valid", sql`${table.goalScore} BETWEEN 0 AND 100 AND ${table.rapportScore} BETWEEN 0 AND 100 AND ${table.boundaryScore} BETWEEN 0 AND 100`),
  check("match_completion_is_consistent", sql`(${table.status} = 'in_progress' AND ${table.completedAt} IS NULL AND ${table.endingStampCode} IS NULL) OR (${table.status} = 'completed' AND ${table.completedAt} IS NOT NULL AND ${table.endingStampCode} IS NOT NULL)`),
]);

export const userUnlockedLoots = sqliteTable("user_unlocked_loots", {
  ownerKey: text("owner_key").notNull(),
  scenarioId: text("scenario_id").notNull().references(() => scenarios.id, { onDelete: "cascade" }),
  bestStampCode: text("best_stamp_code", { enum: endingStamps }).notNull(),
  unlockedAt: integer("unlocked_at").notNull(),
}, (table) => [
  primaryKey({ columns: [table.ownerKey, table.scenarioId] }),
  index("idx_loots_scenario").on(table.scenarioId),
]);

export const paymentOrders = sqliteTable("payment_orders", {
  code: text("code").primaryKey(),
  ownerKey: text("owner_key").notNull(),
  amount: integer("amount").notNull(),
  providerEventId: text("provider_event_id").unique(),
  paidAt: integer("paid_at"),
}, (table) => [
  index("idx_orders_owner").on(table.ownerKey),
  check("payment_amount_is_positive", sql`${table.amount} > 0`),
  check("payment_settlement_is_consistent", sql`(${table.providerEventId} IS NULL) = (${table.paidAt} IS NULL)`),
]);

export const rateLimitWindows = sqliteTable("rate_limit_windows", {
  key: text("key").primaryKey(),
  windowStart: integer("window_start").notNull(),
  count: integer("count").notNull(),
});
