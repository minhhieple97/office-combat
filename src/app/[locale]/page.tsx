import { getLocale } from "next-intl/server";
import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { LobbyView } from "@/modules/lobby/LobbyView";
import { currentGuest } from "@/modules/shared/server-viewer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [locale, owner, { listScenarios, paymentStatus }] = await Promise.all([getLocale(), currentGuest(), getContainer()]);
  const input = listScenariosSchema.parse({ locale });
  const [scenarios, hasPro] = await Promise.all([listScenarios.execute(input), owner ? paymentStatus(owner) : false]);
  return <LobbyView scenarios={scenarios} hasPro={hasPro} />;
}
