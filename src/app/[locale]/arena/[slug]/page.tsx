import { getLocale, getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { endingStamps } from "@/domain/entities/match.entity";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/modules/shared/SiteChrome";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ stamp?: string | string[] }>;
};

async function readScenario(params: Props["params"]) {
  const [{ slug }, locale, { listScenarios }] = await Promise.all([params, getLocale(), getContainer()]);
  const scenario = (await listScenarios.execute(listScenariosSchema.parse({ locale }))).find((entry) => entry.slug === slug);
  if (!scenario) notFound();
  return scenario;
}

export async function generateMetadata({ params, searchParams }: Props) {
  const [scenario, { stamp }, t, locale, requestHeaders] = await Promise.all([
    readScenario(params), searchParams, getTranslations("Arena"), getLocale(), headers(),
  ]);
  const result = endingStamps.find((code) => code === stamp);
  const title = result ? t("shareTitle", { stamp: t(result), scenario: scenario.title }) : scenario.title;
  const host = requestHeaders.get("host");
  const scheme = requestHeaders.get("x-forwarded-proto") === "http" ? "http" : "https";
  const image = result
    ? `/${locale}/arena/${scenario.slug}/share-image?stamp=${result}`
    : `/${locale}/arena/${scenario.slug}/opengraph-image`;
  return {
    title, description: scenario.subtitle,
    openGraph: { title, description: scenario.subtitle, images: [host ? `${scheme}://${host}${image}` : image] },
  };
}

export default async function ScenarioPage({ params, searchParams }: Props) {
  const [scenario, { stamp }, t, a] = await Promise.all([readScenario(params), searchParams, getTranslations("Lobby"), getTranslations("Arena")]);
  const result = endingStamps.find((code) => code === stamp);
  return <>
    <SiteHeader />
    <main className="app-frame screen-content">
      <section className="brutal-panel mx-auto grid max-w-lg justify-items-start gap-4 p-5">
        <Badge className="bg-primary text-primary-foreground">{t("label", { code: scenario.code })}</Badge>
        <h1 className="text-2xl font-black">{scenario.title}</h1>
        <p>{scenario.subtitle}</p>
        {result && <div className="result-stamp font-black uppercase">{a(result)}</div>}
        <Button asChild><Link href={`/play/${scenario.slug}`}>{t("play")}</Link></Button>
      </section>
    </main>
  </>;
}
