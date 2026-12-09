import { getContainer } from "@/application/container";
import { matchIdSchema, xraySchema } from "@/application/dtos/match.dto";
import { assertSameOrigin, requireGuest } from "../../../_lib/guest";
import { handle, ok, parse, parseJson, requestText } from "../../../_lib/response";

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    assertSameOrigin(request);
    const id = parse(matchIdSchema, (await params).id);
    const ownerKey = await requireGuest(request);
    const text = await requestText(request);
    const input = parse(xraySchema, text ? parseJson(text) : {});
    const { revealXray } = await getContainer();
    return ok(await revealXray.execute({ id, ownerKey, ...input }));
  });
}
