const encoder = new TextEncoder();
const secondsTolerance = 300;

export async function verifySePaySignature(request: Request, body: Uint8Array, secret: string): Promise<boolean> {
  const timestamp = request.headers.get("x-sepay-timestamp");
  const signature = request.headers.get("x-sepay-signature");
  if (!timestamp || !/^\d{1,12}$/.test(timestamp) || !signature || !/^sha256=[a-f0-9]{64}$/.test(signature)) {
    return false;
  }
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > secondsTolerance) return false;

  const digest = new Uint8Array(32);
  for (let i = 0; i < digest.length; i++) {
    digest[i] = Number.parseInt(signature.slice(7 + 2 * i, 9 + 2 * i), 16);
  }
  const prefix = encoder.encode(`${timestamp}.`);
  const signed = new Uint8Array(prefix.length + body.length);
  signed.set(prefix);
  signed.set(body, prefix.length);
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, digest, signed);
}
