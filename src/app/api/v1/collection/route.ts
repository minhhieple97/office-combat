import { getContainer } from '@/application/container';
import { listScenariosSchema } from '@/application/dtos/scenario.dto';
import { optionalGuest } from '../_lib/guest';
import { handle, ok, parse } from '../_lib/response';

export function GET(request: Request) {
  return handle(async () => {
    const { locale } = parse(listScenariosSchema, Object.fromEntries(new URL(request.url).searchParams));
    const [{ getCollection }, owner] = await Promise.all([getContainer(), optionalGuest(request)]);
    return ok(await getCollection.execute(locale, owner), { headers: { 'Cache-Control': 'no-store' } });
  });
}
