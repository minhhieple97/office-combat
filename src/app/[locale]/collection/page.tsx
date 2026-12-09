import { getLocale } from "next-intl/server";
import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { CollectionView } from "@/modules/collection/CollectionView";
import { currentGuest } from "@/modules/shared/server-viewer";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [locale, owner, { getCollection, listScenarios }] = await Promise.all([getLocale(), currentGuest(), getContainer()]);
  const input = listScenariosSchema.parse({ locale });
  const [progress, scenarios] = await Promise.all([getCollection.execute(input.locale, owner), listScenarios.execute(input)]);
  return <CollectionView progress={progress} scenarios={scenarios} />;
}
