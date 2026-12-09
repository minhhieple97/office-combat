import type { ApiResponse } from "@/types/api.types";

export function GET() {
  return Response.json({ ok: true, data: { status: "ok" } } satisfies ApiResponse<{ status: "ok" }>);
}
