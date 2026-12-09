import { getContainer } from "@/application/container";
import { paymentEventSchema } from "@/application/dtos/payment.dto";
import { handle, parse, parseJson, problem, requestBytes } from "../../_lib/response";
import { verifySePaySignature } from "./signature";

export function POST(request: Request) {
  return handle(async () => {
    const { settlePayment, paymentSecret } = await getContainer();
    if (!paymentSecret || !settlePayment) return problem(503, "PAYMENT_DISABLED", "Payment webhooks are disabled.");

    const body = await requestBytes(request);
    if (!await verifySePaySignature(request, body, paymentSecret)) {
      return problem(401, "INVALID_SIGNATURE", "The webhook signature is invalid.");
    }

    const event = parse(paymentEventSchema, parseJson(new TextDecoder().decode(body)));
    await settlePayment.execute(event);
    return Response.json({ success: true });
  });
}
