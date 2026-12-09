import { getLocale } from "next-intl/server";
import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { LobbyView } from "@/modules/lobby/LobbyView";
import { currentGuest } from "@/modules/shared/server-viewer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [locale, owner, { listScenarios, getCollection }] = await Promise.all([getLocale(), currentGuest(), getContainer()]);
  const input = listScenariosSchema.parse({ locale });
  const [scenarios, progress] = await Promise.all([listScenarios.execute(input), getCollection.execute(input.locale, owner)]);
  return <LobbyView scenarios={scenarios} progress={progress} />;
}
