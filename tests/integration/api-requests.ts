import { expect } from "vitest";
import { z } from "zod";
import { POST as createMatch } from "@/app/api/v1/matches/route";
import type { ArenaRuleset } from "@/domain/entities/match.entity";

export const origin = "https://arena.example";

export function post(path: string, body: unknown, headers?: HeadersInit) {
  const requestHeaders = new Headers(headers);
  requestHeaders.set("content-type", "application/json");
  return new Request(new URL(path, origin), {
    method: "POST",
    headers: requestHeaders,
    body: JSON.stringify(body),
  });
}

export async function data<T>(response: Response, schema: z.ZodType<T>) {
  const body: unknown = await response.json();
  expect(body).toMatchObject({ ok: true });
  return z.object({ data: schema }).parse(body).data;
}

export async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ ok: false, error: { code } });
}

export async function openGuestMatch(existingCookie?: string, options: { ruleset?: ArenaRuleset; locale?: "vi" | "en" } = {}) {
  const headers = existingCookie ? { cookie: existingCookie } : undefined;
  const response = await createMatch(post("/api/v1/matches", { scenarioId: "late-night-ping", ...options }, headers));
  const cookie = response.headers.get("set-cookie")?.split(";")[0] ?? existingCookie;
  if (!cookie) throw new Error("Guest response did not set a cookie.");
  expect(response.status).toBe(201);
  return { response, cookie };
}
