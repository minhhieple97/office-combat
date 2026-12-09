import { env } from "cloudflare:workers";
import { expect, test, vi } from "vitest";
import { z } from "zod";
import { GET as readMedia } from "@/app/media/voice/route";
import { POST as synthesize } from "@/app/api/v1/audio/synthesize/route";
import { POST as createMatch } from "@/app/api/v1/matches/route";
import { R2StorageService } from "@/infrastructure/storage/r2-storage.service";
import { ZeroTTSVoiceProvider } from "@/infrastructure/voice/zerotts-voice.provider";
import { data, expectError, origin, post } from "./api-requests";

const asset = `voices/vi/late-night-ping/${"a".repeat(205)}.opus`;
const synthesisInput = { locale: "vi", text: "Chốt phạm vi trước nhé.", role: "player_card", emotion: "tactical" };

test("an English match only advertises voice assets that exist", async () => {
  const start = () => createMatch(post("/api/v1/matches", { scenarioId: "late-night-ping", locale: "en" }));
  const missing = await start();
  expect(missing.status).toBe(201);
  expect(await missing.json()).toMatchObject({ data: { introAudioUrl: null, turn: {
    npc: { audioUrl: null }, cards: [{ audioUrl: null }, { audioUrl: null }, { audioUrl: null }],
  } } });
  const key = "voices/en/late-night-ping/intro.opus";
  await env.MEDIA_BUCKET.put(key, "OggS");
  try {
    expect(await (await start()).json()).toMatchObject({
      data: { introAudioUrl: `/media/voice?key=${encodeURIComponent(key)}` },
    });
  } finally {
    await env.MEDIA_BUCKET.delete(key);
  }
});

test("writes and reads audio bytes from R2 through the public media route", async () => {
  const ip = "203.0.113.12";
  const synth = (input: unknown) => synthesize(post("/api/v1/audio/synthesize", input, { "cf-connecting-ip": ip }));

  const miss = await synth({ ...synthesisInput, cacheKey: asset });
  expect(await miss.json()).toMatchObject({ ok: true, data: { source: "silent_fallback" } });
  const fixture = Uint8Array.of(79, 103, 103, 83, 0, 2);
  const storage = new R2StorageService(env.MEDIA_BUCKET);
  await storage.put(asset, fixture.buffer, "audio/ogg");
  expect(await storage.read(asset)).toEqual({ bytes: fixture.buffer, contentType: "audio/ogg" });
  const voice = await data(
    await synth({ ...synthesisInput, cacheKey: asset }),
    z.object({ audioUrl: z.string(), mimeType: z.literal("audio/ogg"), source: z.literal("r2_cache") }),
  );
  const url = new URL(voice.audioUrl, origin);
  const audio = await readMedia(new Request(url));
  expect(audio.status).toBe(200);
  expect(audio.headers.get("content-type")).toBe("audio/ogg");
  expect(audio.headers.get("cache-control")).toBe("public, max-age=86400");
  expect(audio.headers.get("cross-origin-resource-policy")).toBe("same-origin");
  expect(audio.headers.has("access-control-allow-origin")).toBe(false);
  expect(new Uint8Array(await audio.arrayBuffer())).toEqual(fixture);
  const range = await readMedia(new Request(url, { headers: { range: "bytes=0-1" } }));
  expect(range.status).toBe(206);
  expect(range.headers.get("content-range")).toBe(`bytes 0-1/${fixture.byteLength}`);
  expect(new Uint8Array(await range.arrayBuffer())).toEqual(fixture.slice(0, 2));
  const unsatisfiable = await readMedia(new Request(url, { headers: { range: "bytes=6-" } }));
  expect(unsatisfiable.status).toBe(416);
  expect(unsatisfiable.headers.get("content-range")).toBe(`bytes */${fixture.byteLength}`);

  const muted = await synth({ ...synthesisInput, cacheKey: asset, audioMode: "muted" });
  expect(await muted.json()).toMatchObject({ ok: true, data: { source: "silent_fallback" } });
  await expectError(await synth({ ...synthesisInput, cacheKey: "voices/en/late-night-ping/intro.opus" }), 400, "INVALID_INPUT");
  await expectError(await readMedia(new Request(`${origin}/media/voice?key=private.txt`)), 400, "INVALID_INPUT");
});

test("concurrent calls admit ten and return 429 with a KV denial marker for the remaining window", async () => {
  const ip = "203.0.113.13";
  const windowStart = 1_800_000_000_000;
  const clock = vi.spyOn(Date, "now").mockReturnValue(windowStart + 1000);
  const call = () => synthesize(post("/api/v1/audio/synthesize", synthesisInput, { "cf-connecting-ip": ip }));

  try {
    const responses = await Promise.all(Array.from({ length: 12 }, call));
    expect(responses.map(({ status }) => status).sort()).toEqual([...Array(10).fill(200), 429, 429]);
    for (const blocked of responses.filter(({ status }) => status === 429)) {
      expect(blocked.headers.get("retry-after")).toBe("59");
      await expectError(blocked, 429, "RATE_LIMITED");
    }
    const markers = await env.APP_KV.list({ prefix: "rate-denied:" });
    expect(markers.keys.some(({ name }) => name.endsWith(`:${windowStart}`))).toBe(true);
    await expectError(await call(), 429, "RATE_LIMITED");
    clock.mockReturnValue(windowStart + 60_000);
    expect((await call()).status).toBe(200);
  } finally {
    clock.mockRestore();
  }
});

test("ZeroTTS writes its audio to a server-derived R2 key and reuses it on the next call", async () => {
  const endpoint = "https://voice.example/synthesize";
  const fixture = Uint8Array.of(82, 73, 70, 70, 0, 0, 0, 0, 87, 65, 86, 69);
  const upstream = vi.fn<typeof fetch>().mockResolvedValueOnce(
    new Response(fixture, { headers: { "content-type": "audio/wav" } }),
  );
  vi.stubGlobal("fetch", upstream);
  try {
    const storage = new R2StorageService(env.MEDIA_BUCKET);
    const provider = new ZeroTTSVoiceProvider(endpoint, storage, "test-token");
    const input = {
      locale: "vi", text: "  Chốt việc trước.  ", role: "player_card", emotion: "tactical",
    } as const;
    const generated = await provider.synthesize({ ...input, cacheKey: "voices/vi/client/one.wav" });
    expect(generated).toMatchObject({ source: "live_provider", mimeType: "audio/wav" });
    const key = new URL(generated.audioUrl, origin).searchParams.get("key");
    if (!key) throw new Error("Voice result did not include an R2 key.");
    expect(key).toMatch(/^voices\/generated\/zerotts\/[0-9a-f]{64}\.wav$/);
    expect(await storage.read(key)).toEqual({ bytes: fixture.buffer, contentType: "audio/wav" });
    expect(await storage.exists("voices/vi/client/one.wav")).toBe(false);
    expect(upstream).toHaveBeenCalledWith(endpoint, expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ text: "Chốt việc trước.", voice: "giahuy", audio_temperature: 0.65, cfg_scale: 1.4 }),
    }));

    const cached = await provider.synthesize({ ...input, text: input.text.trim(), cacheKey: "voices/vi/client/two.wav" });
    expect(cached).toEqual({ ...generated, source: "r2_cache" });
    expect(upstream).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});
