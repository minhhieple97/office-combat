import { getContainer } from "@/application/container";
import { matchIdSchema, playCardSchema } from "@/application/dtos/match.dto";
import { assertSameOrigin, requireGuest } from "../../../_lib/guest";
import { handle, jsonRequest, ok, parse } from "../../../_lib/response";

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    assertSameOrigin(request);
    const [{ id: matchId }, ownerKey, input, { playCard }] = await Promise.all([
      params, requireGuest(request), jsonRequest(playCardSchema, request), getContainer(),
    ]);
    const id = parse(matchIdSchema, matchId);
    return ok(await playCard.execute({ id, ownerKey, ...input }));
  });
}
