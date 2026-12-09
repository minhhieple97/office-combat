import { GET as paymentStatus, POST as openCheckout } from "@/app/api/v1/payment/route";
import { env } from "cloudflare:workers";
import { z } from "zod";
import { expect, test } from "vitest";
import { POST as createMatch } from "@/app/api/v1/matches/route";
import { POST as paymentWebhook } from "@/app/api/v1/webhooks/payment/route";
import { data, expectError, openGuestMatch, origin, post } from "./api-requests";

const encoder = new TextEncoder();
const event = { id: 92704, accountNumber: "0000000000", code: "SEVN63DC8E5C", transferType: "in", transferAmount: 49000 };

async function webhookRequest(payload: object, options?: { secret?: string; ageSeconds?: number }) {
  const timestamp = String(Math.floor(Date.now() / 1000) - (options?.ageSeconds ?? 0));
  const body = JSON.stringify(payload, null, 2);
  const secret = options?.secret ?? env.SEPAY_WEBHOOK_SECRET;
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${body}`));
  const digest = Array.from(new Uint8Array(signed), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return new Request(`${origin}/api/v1/webhooks/payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-SePay-Timestamp": timestamp, "X-SePay-Signature": `sha256=${digest}` },
    body,
  });
}

test("SePay settlement grants access exactly once and only to the owner of the matching order", async () => {
  const { cookie } = await openGuestMatch();
  const match = await env.DB.prepare("SELECT guest_token_hash FROM match_sessions LIMIT 1").first<string>("guest_token_hash");
  if (!match) throw new Error("Match storage omitted the guest owner hash.");
  await env.DB.prepare("UPDATE scenarios SET is_premium = 1 WHERE id = 'salary-freeze'").run();
  await env.DB.prepare("INSERT INTO payment_orders (code, owner_key, amount) VALUES (?, ?, ?), (?, ?, ?)")
    .bind(event.code, `guest:${match}`, 49_000, "SECOND-ORDER", "guest:other", 49_000).run();

  const startPremium = () => createMatch(post("/api/v1/matches", { scenarioId: "salary-freeze" }, { cookie }));
  await expectError(await startPremium(), 403, "PREMIUM_REQUIRED");
  await expectError(await paymentWebhook(await webhookRequest(event, { secret: "incorrect-secret" })), 401, "INVALID_SIGNATURE");
  await expectError(await paymentWebhook(await webhookRequest(event, { ageSeconds: 301 })), 401, "INVALID_SIGNATURE");
  const signed = await webhookRequest(event);
  const changedBody = new Request(signed.url, {
    method: "POST", headers: signed.headers, body: (await signed.text()) + "\n",
  });
  await expectError(await paymentWebhook(changedBody), 401, "INVALID_SIGNATURE");
  const wrongAmount = await paymentWebhook(await webhookRequest({ ...event, transferAmount: 1 }));
  expect(await wrongAmount.json()).toEqual({ success: true });
  const otherAccount = await paymentWebhook(await webhookRequest({ ...event, accountNumber: "0000000001" }));
  expect(await otherAccount.json()).toEqual({ success: true });
  await expectError(await startPremium(), 403, "PREMIUM_REQUIRED");

  const deliveries = await Promise.all([webhookRequest(event), webhookRequest(event)]);
  const applied = await Promise.all(deliveries.map(paymentWebhook));
  expect(applied.map(({ status }) => status)).toEqual([200, 200]);
  const bodies = await Promise.all(applied.map((response) => response.json()));
  expect(bodies).toEqual([{ success: true }, { success: true }]);
  expect((await startPremium()).status).toBe(201);

  const other = await openGuestMatch();
  await expectError(
    await createMatch(post("/api/v1/matches", { scenarioId: "salary-freeze" }, { cookie: other.cookie })),
    403,
    "PREMIUM_REQUIRED",
  );
  const conflict = await paymentWebhook(await webhookRequest({ ...event, code: "SECOND-ORDER" }));
  expect(await conflict.json()).toEqual({ success: true });
  const rows = await env.DB.prepare("SELECT code, provider_event_id FROM payment_orders ORDER BY code").all();
  expect(rows.results).toEqual([
    { code: "SECOND-ORDER", provider_event_id: null },
    { code: event.code, provider_event_id: String(event.id) },
  ]);
});

test("checkout creates one guest-owned order, quotes the real reference and confirms only from the webhook", async () => {
  const { cookie } = await openGuestMatch();
  const checkout = () => openCheckout(post("/api/v1/payment", {}, { cookie }));
  const status = (owner?: string) => paymentStatus(new Request(`${origin}/api/v1/payment`, {
    headers: owner ? { cookie: owner } : undefined,
  }));
  await expectError(await checkout(), 503, "PAYMENT_DISABLED");
  await env.DB.prepare("UPDATE scenarios SET is_premium = 1 WHERE id = 'salary-freeze'").run();
  const orderSchema = z.object({ status: z.literal("pending"), code: z.string(), amount: z.number(), qrUrl: z.url() });
  const orders = await Promise.all([checkout(), checkout()]);
  const [order, repeated] = await Promise.all(orders.map((response) => data(response, orderSchema)));
  expect(repeated).toEqual(order);
  if (!order) throw new Error("Checkout did not return an order");
  expect(order.code).toMatch(/^CSTC[A-F0-9]{20}$/);
  expect(order.amount).toBe(49000);
  expect(new URL(order.qrUrl).searchParams.get("des")).toBe(order.code);
  expect(await (await status(cookie)).json()).toEqual({ ok: true, data: { paid: false } });
  const applied = await paymentWebhook(await webhookRequest({ ...event, code: order.code }));
  expect(await applied.json()).toEqual({ success: true });
  expect(await (await status(cookie)).json()).toEqual({ ok: true, data: { paid: true } });
  expect(await (await status()).json()).toEqual({ ok: true, data: { paid: false } });
  expect(await (await checkout()).json()).toEqual({ ok: true, data: { status: "paid" } });
  await expectError(await openCheckout(post("/api/v1/payment", {}, { origin: "https://outside.example", cookie })),
    403, "ORIGIN_MISMATCH");
});
