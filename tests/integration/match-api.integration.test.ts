import { getContainer } from "@/application/container";
import { GET as getCollection } from "@/app/api/v1/collection/route";
import { POST as createMatch } from "@/app/api/v1/matches/route";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { z } from "zod";
import { POST as playCard } from "@/app/api/v1/matches/[id]/turn/route";
import { POST as revealXray } from "@/app/api/v1/matches/[id]/xray/route";
import { data, expectError, openGuestMatch, origin, post } from "./api-requests";

const playableTurn = z.looseObject({
  turnIndex: z.number(),
  npc: z.looseObject({ triggerStyle: z.string() }),
  cards: z.array(z.looseObject({ id: z.string(), style: z.string() })),
});
const startResult = z.looseObject({
  matchId: z.string(),
  introNarration: z.string(),
  introAudioUrl: z.string().nullable(),
  turn: playableTurn,
});
const nextResult = z.looseObject({ turn: playableTurn });

function cardId(turn: { cards: readonly { style: string; id: string }[] }, style: string) {
  const card = turn.cards.find((entry) => entry.style === style);
  if (!card) throw new Error(`The hand omitted the ${style} card.`);
  return card.id;
}

function matchActions(id: string, guestCookie: string) {
  const params = Promise.resolve({ id });
  return {
    play: (playedCard: string, turnIndex: number, cookie = guestCookie, evidenceId?: string) =>
      playCard(post(`/api/v1/matches/${id}/turn`, { cardId: playedCard, turnIndex, evidenceId }, { cookie }), { params }),
    xray: (turnIndex: number, cookie = guestCookie) =>
      revealXray(post(`/api/v1/matches/${id}/xray`, { turnIndex }, { cookie }), { params }),
  };
}

test("only the guest owner can reveal the current thought and complete an idempotent three-round match", async () => {
  await env.MEDIA_BUCKET.put("voices/vi/late-night-ping/intro.opus", new Uint8Array([1, 2, 3]));
  const { response, cookie } = await openGuestMatch();
  expect(response.headers.get("set-cookie")).toMatch(/HttpOnly; SameSite=Lax.*; Secure/);
  const start = await data(response, startResult);
  expect(start.introNarration).toContain("22");
  expect(start.introAudioUrl).toContain("intro.opus");
  expect(start.turn.turnIndex).toBe(0);
  expect(start.turn.cards).toHaveLength(3);
  expect(start.turn.npc).not.toHaveProperty("xrayThought");
  expect(start).not.toHaveProperty("loot");
  for (const card of start.turn.cards) expect(card).not.toHaveProperty("delta");

  const game = matchActions(start.matchId, cookie);
  const firstCard = cardId(start.turn, "tactical");
  const intruder = await openGuestMatch();
  await expectError(await game.xray(0, intruder.cookie), 404, "MATCH_NOT_FOUND");
  await expectError(await game.play(firstCard, 0, intruder.cookie), 404, "MATCH_NOT_FOUND");
  await expectError(await game.play("not-in-this-hand", 0), 409, "INVALID_TURN");
  const thought = await data(await game.xray(0), z.object({ xrayThought: z.string() }));
  expect(thought.xrayThought).toContain("khỏi phải hỏi khách");

  const second = await data(await game.play(firstCard, 0), nextResult);
  expect(second.turn.npc.triggerStyle).toBe("tactical");
  expect(second.turn.turnIndex).toBe(1);
  await expectError(await game.play(firstCard, 0), 409, "INVALID_TURN");
  await expectError(await game.xray(0), 409, "INVALID_TURN");

  const secondCard = cardId(second.turn, "tactical");
  const third = await data(await game.play(secondCard, 1), nextResult);
  expect(third.turn.npc.triggerStyle).toBe("tactical");
  const thirdCard = cardId(third.turn, "tactical");
  const finishes = await Promise.all([game.play(thirdCard, 2), game.play(thirdCard, 2)]);
  expect(finishes.map(({ status }) => status).sort()).toEqual([200, 409]);
  for (const finish of finishes) {
    if (finish.status === 409) await expectError(finish, 409, "INVALID_TURN");
    else expect(await finish.json()).toMatchObject({
      ok: true,
      data: {
        status: "completed",
        endingStampCode: "MASTER_NEGOTIATOR",
        stats: { goal: 91, rapport: 78, boundary: 85 },
        loot: { bullets: [expect.any(String), expect.any(String), expect.any(String)] },
      },
    });
  }

  const match = await env.DB.prepare(
    "SELECT status, current_turn_index, xray_used_count, guest_token_hash, history_json, ruleset FROM match_sessions WHERE id = ?",
  ).bind(start.matchId).first();
  expect(match).toMatchObject({
    status: "completed",
    ruleset: "classic",
    current_turn_index: 3,
    xray_used_count: 1,
    history_json: JSON.stringify([firstCard, secondCard, thirdCard]),
  });
  const hash = z.object({ guest_token_hash: z.string().regex(/^[a-f0-9]{64}$/) }).parse(match).guest_token_hash;
  expect(cookie).not.toContain(hash);
  const loot = await env.DB.prepare("SELECT scenario_id, best_stamp_code FROM user_unlocked_loots WHERE owner_key = ?")
    .bind(`guest:${hash}`).all();
  expect(loot.results).toEqual([{ scenario_id: "late-night-ping", best_stamp_code: "MASTER_NEGOTIATOR" }]);
  await expectError(await game.play(thirdCard, 2), 409, "INVALID_TURN");

  const collection = (owner: string) => getCollection(new Request(`${origin}/api/v1/collection?locale=en`, {
    headers: { cookie: owner },
  }));
  const saved = await collection(cookie);
  expect(saved.headers.get("Cache-Control")).toBe("no-store");
  expect(await saved.json()).toMatchObject({ ok: true, data: {
    cards: [{ scenarioId: "late-night-ping", scenarioTitle: "The 10:30 PM Slack ping", stamp: "MASTER_NEGOTIATOR" }],
    stamps: ["MASTER_NEGOTIATOR"], hasPro: false,
  } });
  expect(await (await collection(intruder.cookie)).json()).toEqual({
    ok: true, data: { cards: [], stamps: [], hasPro: false },
  });
});

test("an evidence turn fences concurrent submits, rejects strangers and rebuilds the English receipt", async () => {
  const { response, cookie } = await openGuestMatch(undefined, { ruleset: "evidence-v1" });
  const start = await data(response, startResult);
  const game = matchActions(start.matchId, cookie);
  const opening = cardId(start.turn, "tactical");
  await expectError(await game.play(opening, 0, cookie, "notes"), 409, "INVALID_TURN");
  const { turn } = await data(await game.play(opening, 0), nextResult);
  const soft = cardId(turn, "soft");
  const outsider = await openGuestMatch();
  await expectError(await game.play(soft, 1, outsider.cookie, "notes"), 404, "MATCH_NOT_FOUND");
  await expectError(await game.play(soft, 1, cookie, "timestamp"), 409, "INVALID_TURN");
  await expectError(await game.play(soft, 1, cookie, "external"), 400, "INVALID_INPUT");

  const writes = await Promise.all([game.play(soft, 1, cookie, "notes"), game.play(soft, 1, cookie, "notes")]);
  expect(writes.map(({ status }) => status).sort()).toEqual([200, 409]);
  const row = await env.DB.prepare(
    "SELECT guest_token_hash, history_json, evidence_json FROM match_sessions WHERE id = ?",
  ).bind(start.matchId).first();
  expect(row).toMatchObject({
    history_json: JSON.stringify([opening, soft]),
    evidence_json: JSON.stringify({ available: ["notes"], filed: { id: "notes", turnIndex: 1 } }),
  });
  const hash = z.object({ guest_token_hash: z.string() }).parse(row).guest_token_hash;
  const { resumeMatch } = await getContainer();
  const resume = await resumeMatch.execute(start.matchId, "late-night-ping", `guest:${hash}`, "en");
  expect(resume).toMatchObject({
    status: "active",
    match: { stats: { goal: 80, rapport: 71, boundary: 66 }, turn: { hearing: { options: [], filed: { id: "notes", turnIndex: 1 } } } },
    journal: [{ index: 0 }, { index: 1, evidenceId: "notes", stats: { goal: 18, rapport: 12, boundary: 5 } }],
  });
  if (resume?.status !== "active") throw new Error("Could not resume committed turn.");
  const final = cardId(resume.match.turn, "tactical");
  await expectError(await game.play(final, 2, cookie, "notes"), 409, "INVALID_TURN");
  expect(await (await game.play(final, 2)).json()).toMatchObject({
    ok: true, data: { status: "completed", stats: { goal: 95, rapport: 81, boundary: 65 }, evidence: { score: 65, filed: { id: "notes", turnIndex: 1 } } },
  });
});

test("new unlocks update the next match loadout only, and missing voice assets yield no URL in either locale", async () => {
  const owner = await openGuestMatch(undefined, { ruleset: "evidence-v1" });
  const first = await data(owner.response, startResult);
  expect(first).toMatchObject({ introAudioUrl: null, turn: { npc: { audioUrl: null } } });
  const firstGame = matchActions(first.matchId, owner.cookie);
  const hard = cardId(first.turn, "hard");
  const roundTwo = await data(await firstGame.play(hard, 0), nextResult);
  expect(roundTwo.turn).toMatchObject({ hearing: { options: [{ id: "notes" }] } });
  const lost = await firstGame.play(cardId(roundTwo.turn, "hard"), 1);
  expect(await lost.json()).toMatchObject({ ok: true, data: { status: "completed", evidence: { score: 0, filed: null } } });

  const replay = await openGuestMatch(owner.cookie, { ruleset: "evidence-v1", locale: "en" });
  const start = await data(replay.response, startResult);
  expect(start).toMatchObject({ introAudioUrl: null, turn: { npc: { audioUrl: null } } });
  const game = matchActions(start.matchId, owner.cookie);
  const next = await data(await game.play(cardId(start.turn, "tactical"), 0), nextResult);
  expect(next.turn).toMatchObject({ hearing: { options: [{ id: "notes" }, { id: "timestamp" }] } });
  await expectError(await game.play(cardId(next.turn, "hard"), 1, owner.cookie, "revision"), 409, "INVALID_TURN");
  const row = await env.DB.prepare("SELECT evidence_json FROM match_sessions WHERE id = ?").bind(first.matchId).first();
  expect(row?.evidence_json).toBe(JSON.stringify({ available: ["notes"], filed: null }));
});

test("competing cards keep the winning branch and completion keeps the best stamp for a returning guest", async () => {
  const first = await openGuestMatch();
  const firstStart = await data(first.response, startResult);
  const firstGame = matchActions(firstStart.matchId, first.cookie);
  const styles = ["soft", "hard"];
  const rivals = await Promise.all(styles.map((style) => firstGame.play(cardId(firstStart.turn, style), 0)));
  expect(rivals.map(({ status }) => status).sort()).toEqual([200, 409]);
  const accepted = rivals[0]?.ok ? rivals[0] : rivals[1];
  if (!accepted) throw new Error("No card was accepted.");
  const second = await data(accepted, nextResult);
  const winningStyle = rivals[0]?.ok ? "soft" : "hard";
  expect(second.turn.npc.triggerStyle).toBe(winningStyle);
  const lost = await firstGame.play(cardId(second.turn, winningStyle), 1);
  expect(await lost.json()).toMatchObject({ ok: true, data: { status: "completed" } });

  const initial = await env.DB.prepare(
    "SELECT owner_key, best_stamp_code, unlocked_at FROM user_unlocked_loots WHERE owner_key = (SELECT 'guest:' || guest_token_hash FROM match_sessions WHERE id = ?)",
  ).bind(firstStart.matchId).first();
  expect(initial).toMatchObject({
    best_stamp_code: winningStyle === "soft" ? "YES_MAN" : "BRIDGE_BURNER",
  });
  const unlocked = z.object({ owner_key: z.string(), unlocked_at: z.number() }).parse(initial);

  const replay = await openGuestMatch(first.cookie);
  expect(replay.response.headers.get("set-cookie")).toBeNull();
  const replayStart = await data(replay.response, startResult);
  const replayGame = matchActions(replayStart.matchId, replay.cookie);
  const roundTwo = await data(await replayGame.play(cardId(replayStart.turn, "tactical"), 0), nextResult);
  const roundThree = await data(await replayGame.play(cardId(roundTwo.turn, "tactical"), 1), nextResult);
  const finish = await replayGame.play(cardId(roundThree.turn, "tactical"), 2);
  expect(await finish.json()).toMatchObject({
    ok: true, data: { status: "completed", endingStampCode: "MASTER_NEGOTIATOR" },
  });

  const loot = await env.DB.prepare(
    "SELECT best_stamp_code, unlocked_at FROM user_unlocked_loots WHERE owner_key = ?",
  ).bind(unlocked.owner_key).all();
  expect(loot.results).toEqual([{ best_stamp_code: "MASTER_NEGOTIATOR", unlocked_at: unlocked.unlocked_at }]);
});

test("pressure survives concurrent turns and a locale change with one committed history", async () => {
  const opened = await openGuestMatch(undefined, { ruleset: "pressure-v1" });
  const start = await data(opened.response, startResult);
  const game = matchActions(start.matchId, opened.cookie);
  const first = cardId(start.turn, "tactical");
  const second = await data(await game.play(first, 0), nextResult);
  expect(second.turn).toMatchObject({ readStyle: "tactical" });

  const secondCard = cardId(second.turn, "soft");
  const rivals = await Promise.all([game.play(secondCard, 1), game.play(secondCard, 1)]);
  expect(rivals.map(({ status }) => status).sort()).toEqual([200, 409]);
  const winningResponse = rivals.find(({ ok }) => ok);
  if (!winningResponse) throw new Error("Neither turn was accepted.");
  const next = await data(winningResponse, nextResult);
  expect(next.turn).toMatchObject({ readStyle: "soft" });

  const row = await env.DB.prepare(
    "SELECT ruleset, history_json, guest_token_hash FROM match_sessions WHERE id = ?",
  ).bind(start.matchId).first();
  expect(row).toMatchObject({ ruleset: "pressure-v1", history_json: JSON.stringify([first, secondCard]) });
  const hash = z.object({ guest_token_hash: z.string() }).parse(row).guest_token_hash;
  const { resumeMatch } = await getContainer();
  const resumed = await resumeMatch.execute(start.matchId, "late-night-ping", `guest:${hash}`, "en");
  expect(resumed).toMatchObject({
    status: "active",
    match: { turn: { readStyle: "soft" }, stats: { goal: 83, rapport: 71, boundary: 70 } },
    journal: [{ index: 0 }, { index: 1, stats: { goal: 21, rapport: 12, boundary: 9 } }],
  });

  const finish = await game.play(cardId(next.turn, "tactical"), 2);
  expect(await finish.json()).toMatchObject({
    ok: true, data: { challengeScore: 81, ghostQuery: "?challenge=ghost-v1.tst", stats: { goal: 98, rapport: 81, boundary: 82 },
      whatIf: [
        { played: { shortTitle: "Hỏi hạn thật" } },
        { played: { shortTitle: "Nhận cả phụ lục" } },
        { played: { shortTitle: "Nhắn lại cam kết" } },
      ],
    },
  });
  expect(await resumeMatch.execute(start.matchId, "late-night-ping", `guest:${hash}`, "en")).toMatchObject({
    status: "completed", result: {
      challengeScore: 81, ghostQuery: "?challenge=ghost-v1.tst", whatIf: [
        { played: { shortTitle: "Find the deadline" } },
        { played: { shortTitle: "Take the appendix too" } },
        { played: { shortTitle: "Confirm the handoff" } },
      ],
    },
    journal: [{ score: 59 }, { score: 70 }, { score: 81 }],
  });
});

test("a playbook earned in the original dossier unlocks a localized reveal in an owned expansion match", async () => {
  const { response, cookie } = await openGuestMatch();
  const start = await data(response, startResult);
  const legacy = matchActions(start.matchId, cookie);
  const second = await data(await legacy.play(cardId(start.turn, "tactical"), 0), nextResult);
  const third = await data(await legacy.play(cardId(second.turn, "tactical"), 1), nextResult);
  expect((await legacy.play(cardId(third.turn, "tactical"), 2)).ok).toBe(true);

  const input = { scenarioId: "cc-all", loadoutId: "late-night-ping", ruleset: "evidence-v2" };
  const stranger = await openGuestMatch();
  const open = (body: unknown, guest: string) => createMatch(post("/api/v1/matches", body, { cookie: guest }));
  await expectError(await open(input, stranger.cookie), 403, "LOADOUT_LOCKED");
  await expectError(await open({ ...input, ruleset: "pressure-v1" }, cookie), 400, "INVALID_LOADOUT");

  const match = await open(input, cookie);
  expect(match.status).toBe(201);
  const active = await data(match, startResult);
  expect(active).toMatchObject({ ruleset: "evidence-v2", loadoutPerk: "read-room", introAudioUrl: null });
  expect(active.turn).not.toHaveProperty("loadoutXray");
  const game = matchActions(active.matchId, cookie);
  const joined = await data(await game.play(cardId(active.turn, "tactical"), 0), nextResult);
  expect(joined.turn).toMatchObject({
    witness: { name: "Giám đốc Lan" }, twist: { style: "hard", focus: "boundary" }, loadoutXray: expect.any(String),
    npc: { audioUrl: null }, cards: expect.arrayContaining([expect.objectContaining({ audioUrl: null })]),
  });
  expect(joined.turn.npc).not.toHaveProperty("xrayThought");
  const row = await env.DB.prepare("SELECT ruleset, loadout_perk, guest_token_hash FROM match_sessions WHERE id = ?")
    .bind(active.matchId).first();
  expect(row).toMatchObject({ ruleset: "evidence-v2", loadout_perk: "read-room" });
  const hash = z.object({ guest_token_hash: z.string() }).parse(row).guest_token_hash;
  const { resumeMatch } = await getContainer();
  const resumed = await resumeMatch.execute(active.matchId, "cc-all", `guest:${hash}`, "en");
  expect(resumed).toMatchObject({ match: { loadoutPerk: "read-room", turn: {
    witness: { name: "Lan, the director" }, loadoutXray: expect.any(String),
  } } });
  const localizedTurn = z.object({ loadoutXray: z.string() });
  if (resumed?.status !== "active") throw new Error("Could not resume the equipped match.");
  expect(localizedTurn.parse(resumed.match.turn).loadoutXray).not.toBe(localizedTurn.parse(joined.turn).loadoutXray);
  const forecast = z.object({ style: z.string(), impact: z.object({ goal: z.number(), rapport: z.number(), boundary: z.number() }) });
  const expected = forecast.parse(resumed.match.turn.cards.find((card) => card.style === "hard")).impact;
  const roundThree = await data(await game.play(cardId(joined.turn, "hard"), 1), nextResult);
  expect(roundThree.turn).not.toHaveProperty("twist");
  expect(roundThree.turn).not.toHaveProperty("loadoutXray");
  const after = await resumeMatch.execute(active.matchId, "cc-all", `guest:${hash}`, "en");
  expect(after?.journal[1]?.stats).toEqual(expected);
  expect(await (await game.play(cardId(roundThree.turn, "soft"), 2)).json()).toMatchObject({
    data: { status: "completed", stampTitle: expect.any(String) },
  });
});
