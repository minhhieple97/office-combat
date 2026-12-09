import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { ArenaClientView } from "@/modules/arena/ArenaClientView";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, locale, { listScenarios, turnstileSiteKey }] = await Promise.all([params, getLocale(), getContainer()]);
  const input = listScenariosSchema.parse({ locale });
  const scenarios = await listScenarios.execute(input);
  const index = scenarios.findIndex((item) => item.slug === slug);
  const scenario = scenarios[index];
  if (!scenario) notFound();
  return <ArenaClientView scenario={scenario} locale={input.locale} siteKey={turnstileSiteKey} nextSlug={scenarios[index + 1]?.slug} />;
}
