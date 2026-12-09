import type { ApiResponse } from "@/types/api.types";

export class ApiError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1/${path}`, init);
  const body: ApiResponse<T> = await response.json();
  if (!body.ok) throw new ApiError(body.error.code);
  if (!response.ok) throw new ApiError("INTERNAL_ERROR");
  return body.data;
}

export const jsonPost = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
