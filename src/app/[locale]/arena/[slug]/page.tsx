import { getLocale, getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getContainer } from "@/application/container";
import { readChallengeTarget } from "@/application/dtos/challenge.dto";
import { challengeQuery } from "@/application/dtos/challenge-query";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { endingStamps, type EndingStamp } from "@/domain/entities/match.entity";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/modules/shared/SiteChrome";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ stamp?: string | string[]; challenge?: string | string[] }>;
};

async function readScenario(params: Props["params"], stamp?: EndingStamp) {
  const [{ slug }, locale, { listScenarios, getScenario }] = await Promise.all([params, getLocale(), getContainer()]);
  const input = listScenariosSchema.parse({ locale });
  const scenario = (await listScenarios.execute(input)).find((entry) => entry.slug === slug);
  if (!scenario) notFound();
  const stampTitle = stamp && scenario.rulesetVersion === "evidence-v2"
    ? (await getScenario(scenario.id, input.locale))?.stampTitles?.[stamp] : undefined;
  return { scenario, stampTitle };
}

export async function generateMetadata({ params, searchParams }: Props) {
  const [{ stamp, challenge }, t, p, locale, requestHeaders] = await Promise.all([
    searchParams, getTranslations("Arena"), getTranslations("Pressure"), getLocale(), headers(),
  ]);
  const result = endingStamps.find((code) => code === stamp);
  const target = readChallengeTarget(challenge);
  const { scenario, stampTitle } = await readScenario(params, target === undefined ? result : undefined);
  const title = target !== undefined ? p("shareTitle", { score: target, scenario: scenario.title })
    : result ? t("shareTitle", { stamp: stampTitle ?? t(result), scenario: scenario.title }) : scenario.title;
  const host = requestHeaders.get("host");
  const scheme = requestHeaders.get("x-forwarded-proto") === "http" ? "http" : "https";
  const base = `/${locale}/arena/${scenario.slug}`;
  const image = target !== undefined ? `${base}/share-image${challengeQuery(target)}`
    : result ? `${base}/share-image?stamp=${result}` : `${base}/opengraph-image`;
  return {
    title, description: scenario.subtitle,
    openGraph: { title, description: scenario.subtitle, images: [host ? `${scheme}://${host}${image}` : image] },
  };
}

export default async function ScenarioPage({ params, searchParams }: Props) {
  const [{ stamp, challenge }, t, a, p] = await Promise.all([
    searchParams, getTranslations("Lobby"), getTranslations("Arena"), getTranslations("Pressure"),
  ]);
  const result = endingStamps.find((code) => code === stamp);
  const target = readChallengeTarget(challenge);
  const { scenario, stampTitle } = await readScenario(params, result);
  const playQuery = target !== undefined ? challengeQuery(target) : result ? "?rules=classic" : "";
  return <>
    <SiteHeader />
    <main className="app-frame screen-content">
      <section className="brutal-panel mx-auto grid max-w-lg justify-items-start gap-4 p-5">
        <Badge className="bg-primary text-primary-foreground">{t("label", { code: scenario.code })}</Badge>
        <h1 className="text-2xl font-black">{scenario.title}</h1>
        <p>{scenario.subtitle}</p>
        {result && <div className="result-stamp font-black uppercase">{stampTitle ?? a(result)}</div>}
        {target !== undefined && <div className="rounded-xl border-[2.5px] border-brutal bg-background p-3">
          <h2 className="dossier-label">{p("target", { score: target })}</h2>
          <p className="mt-1 text-sm">{p("scoreHint")}</p>
        </div>}
        <Button asChild><Link href={`/play/${scenario.slug}${playQuery}`}>
          {target === undefined ? t("play") : p("play")}
        </Link></Button>
      </section>
    </main>
  </>;
}
