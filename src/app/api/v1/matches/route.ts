import { getContainer } from "@/application/container";
import { startMatchSchema } from "@/application/dtos/match.dto";
import { assertSameOrigin, startGuest } from "../_lib/guest";
import { handle, jsonRequest, ok } from "../_lib/response";

export function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const [input, { ownerKey, cookie }, { startMatch }] = await Promise.all([
      jsonRequest(startMatchSchema, request), startGuest(request), getContainer(),
    ]);
    const ip = request.headers.get("cf-connecting-ip") ?? undefined;
    const data = await startMatch.execute({ ...input, ownerKey, ip });
    return ok(data, {
      status: 201,
      headers: cookie ? { "Set-Cookie": cookie, "Cache-Control": "no-store" } : { "Cache-Control": "no-store" },
    });
  });
}
