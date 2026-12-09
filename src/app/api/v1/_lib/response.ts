import type { z } from "zod";
import { DomainError, RateLimitError } from "@/domain/errors/domain-errors";
import type { ApiResponse } from "@/types/api.types";

export function ok<T>(data: T, init?: ResponseInit) {
  return Response.json({ ok: true, data } satisfies ApiResponse<T>, init);
}

export function problem(status: number, code: string, message: string, headers?: HeadersInit) {
  return Response.json({ ok: false, error: { code, message } } satisfies ApiResponse<never>, { status, headers });
}

export async function handle(action: () => Promise<Response>) {
  try {
    return await action();
  } catch (error) {
    if (error instanceof DomainError) {
      const headers = error instanceof RateLimitError
        ? { "Retry-After": String(error.retryAfterSeconds) }
        : undefined;
      return problem(error.status, error.code, error.message, headers);
    }
    console.error("API request failed", error instanceof Error ? error.name : "UnknownError");
    return problem(500, "INTERNAL_ERROR", "The request could not be completed.");
  }
}

export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new DomainError("INVALID_INPUT", "The request contains invalid fields.", 400);
  return parsed.data;
}

export async function requestBytes(request: Request): Promise<Uint8Array<ArrayBuffer>> {
  const bytes = new Uint8Array(16_384);
  const reader = request.body?.getReader();
  if (!reader) return bytes.subarray(0, 0);
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return bytes.subarray(0, size);
      if (size + value.byteLength > bytes.byteLength) {
        await reader.cancel();
        throw new DomainError("BODY_TOO_LARGE", "The request body is too large.", 413);
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function requestText(request: Request): Promise<string> {
  return new TextDecoder().decode(await requestBytes(request));
}

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new DomainError("INVALID_JSON", "A valid JSON body is required.", 400);
  }
}

export async function jsonRequest<T>(schema: z.ZodType<T>, request: Request): Promise<T> {
  return parse(schema, parseJson(await requestText(request)));
}
