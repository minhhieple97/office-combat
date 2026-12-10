import { getContainer } from "@/application/container";
import { GET as getCollection } from "@/app/api/v1/collection/route";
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
  introAudioUrl: z.string(),
  turn: playableTurn,
});
const nextResult = z.looseObject({ turn: playableTurn });

function cardId(turn: z.infer<typeof playableTurn>, style: string) {
  const card = turn.cards.find((entry) => entry.style === style);
  if (!card) throw new Error(`The hand omitted the ${style} card.`);
  return card.id;
}

function matchActions(id: string, guestCookie: string) {
  const params = Promise.resolve({ id });
  return {
    play: (playedCard: string, turnIndex: number, cookie = guestCookie) =>
      playCard(post(`/api/v1/matches/${id}/turn`, { cardId: playedCard, turnIndex }, { cookie }), { params }),
    xray: (turnIndex: number, cookie = guestCookie) =>
      revealXray(post(`/api/v1/matches/${id}/xray`, { turnIndex }, { cookie }), { params }),
  };
}

test("only the guest owner can reveal the current thought and complete an idempotent three-round match", async () => {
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
    ok: true, data: { challengeScore: 81, stats: { goal: 98, rapport: 81, boundary: 82 } },
  });
});
