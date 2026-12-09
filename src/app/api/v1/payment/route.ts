import { getContainer } from '@/application/container';
import { assertSameOrigin, optionalGuest, startGuest } from '../_lib/guest';
import { handle, ok } from '../_lib/response';

const noCache = { 'Cache-Control': 'no-store' };

export function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const [{ openCheckout }, { cookie, ownerKey }] = await Promise.all([getContainer(), startGuest(request)]);
    const checkout = await openCheckout.execute(ownerKey);
    return ok(checkout, { headers: cookie ? { ...noCache, 'Set-Cookie': cookie } : noCache });
  });
}

export function GET(request: Request) {
  return handle(async () => {
    const [{ paymentStatus }, owner] = await Promise.all([getContainer(), optionalGuest(request)]);
    return ok({ paid: owner ? await paymentStatus(owner) : false }, { headers: noCache });
  });
}
