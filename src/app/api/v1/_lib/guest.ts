import { DomainError } from "@/domain/errors/domain-errors";
import type { MatchOwnerKey } from "@/domain/entities/match.entity";

export const guestCookie = "arena_guest";
const guestTokenPattern = /^[0-9a-f]{64}$/;

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    throw new DomainError("ORIGIN_MISMATCH", "This request must come from the arena.", 403);
  }
}

function readGuestToken(request: Request) {
  const cookies = request.headers.get("cookie")?.split(";") ?? [];
  const token = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${guestCookie}=`))
    ?.slice(guestCookie.length + 1);
  return token && guestTokenPattern.test(token) ? token : undefined;
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function ownerFor(token: string): Promise<MatchOwnerKey> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return `guest:${hex(new Uint8Array(digest))}`;
}

function newGuest(request: Request) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  const cookie = `${guestCookie}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`;
  return { token, cookie };
}

export function initializeGuest(request: Request) {
  if (!readGuestToken(request)) return newGuest(request).cookie;
}

export async function startGuest(request: Request) {
  const existing = readGuestToken(request);
  if (existing) return { ownerKey: await ownerFor(existing) };
  const { token, cookie } = newGuest(request);
  return { ownerKey: await ownerFor(token), cookie };
}

export function guestOwner(token?: string) {
  return token && guestTokenPattern.test(token) ? ownerFor(token) : undefined;
}

export function optionalGuest(request: Request) {
  return guestOwner(readGuestToken(request));
}

export function requireGuest(request: Request) {
  const token = readGuestToken(request);
  if (!token) throw new DomainError("MATCH_NOT_FOUND", "Match not found.", 404);
  return ownerFor(token);
}
