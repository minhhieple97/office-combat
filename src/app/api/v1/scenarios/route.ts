import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { handle, ok, parse } from "../_lib/response";

export function GET(request: Request) {
  return handle(async () => {
    const input = parse(listScenariosSchema, Object.fromEntries(new URL(request.url).searchParams));
    const { listScenarios } = await getContainer();
    return ok(await listScenarios.execute(input));
  });
}
