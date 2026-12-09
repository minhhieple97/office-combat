import { getContainer } from "@/application/container";
import { synthesizeLineSchema } from "@/application/dtos/voice.dto";
import { assertSameOrigin } from "../../_lib/guest";
import { handle, jsonRequest, ok } from "../../_lib/response";

export function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const input = await jsonRequest(synthesizeLineSchema, request);
    const rateKey = request.headers.get("cf-connecting-ip") ?? "anonymous";
    const { synthesizeLine } = await getContainer();
    return ok(await synthesizeLine.execute(input, rateKey));
  });
}
