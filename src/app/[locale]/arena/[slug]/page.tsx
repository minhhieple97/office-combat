import { getLocale, getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getContainer } from "@/application/container";
import { readChallenge } from "@/application/dtos/challenge.dto";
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

const readLanding = cache(async (slug: string, locale: string, challengeToken?: string, stamp?: EndingStamp) => {
  const { listScenarios, getScenario } = await getContainer();
  const input = listScenariosSchema.parse({ locale });
  const scenario = (await listScenarios.execute(input)).find((entry) => entry.slug === slug);
  if (!scenario) notFound();
  let detail: ReturnType<typeof getScenario> | undefined;
  const loadScenario = () => detail ??= getScenario(scenario.id, input.locale);
  const challenge = await readChallenge(challengeToken, loadScenario);
  const stampTitle = !challenge && stamp && scenario.rulesetVersion === "evidence-v2"
    ? (await loadScenario())?.stampTitles?.[stamp] : undefined;
  return { scenario, stampTitle, challenge };
});

async function readScenario(params: Props["params"], challengeToken: unknown, stamp?: EndingStamp) {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  return readLanding(slug, locale, typeof challengeToken === "string" ? challengeToken : undefined, stamp);
}

export async function generateMetadata({ params, searchParams }: Props) {
  const [{ stamp, challenge }, t, p, locale, requestHeaders] = await Promise.all([
    searchParams, getTranslations("Arena"), getTranslations("Pressure"), getLocale(), headers(),
  ]);
  const result = endingStamps.find((code) => code === stamp);
  const { scenario, stampTitle, challenge: duel } = await readScenario(params, challenge, result);
  const title = duel ? p("shareTitle", { score: duel.target, scenario: scenario.title })
    : result ? t("shareTitle", { stamp: stampTitle ?? t(result), scenario: scenario.title }) : scenario.title;
  const host = requestHeaders.get("host");
  const scheme = requestHeaders.get("x-forwarded-proto") === "http" ? "http" : "https";
  const base = `/${locale}/arena/${scenario.slug}`;
  const image = duel ? `${base}/share-image${duel.query}`
    : result ? `${base}/share-image?stamp=${result}` : `${base}/opengraph-image`;
  return {
    title, description: scenario.subtitle,
    openGraph: { title, description: scenario.subtitle, images: [host ? `${scheme}://${host}${image}` : image] },
  };
}

export default async function ScenarioPage({ params, searchParams }: Props) {
  const [{ stamp, challenge }, t, a, p, depth] = await Promise.all([
    searchParams, getTranslations("Lobby"), getTranslations("Arena"), getTranslations("Pressure"), getTranslations("Depth"),
  ]);
  const result = endingStamps.find((code) => code === stamp);
  const { scenario, stampTitle, challenge: duel } = await readScenario(params, challenge, result);
  const playQuery = duel?.query ?? (result ? "?rules=classic" : "");
  return <>
    <SiteHeader />
    <main className="app-frame screen-content">
      <section className="brutal-panel mx-auto grid max-w-lg justify-items-start gap-4 p-5">
        <Badge className="bg-primary text-primary-foreground">{t("label", { code: scenario.code })}</Badge>
        <h1 className="text-2xl font-black">{scenario.title}</h1>
        <p>{scenario.subtitle}</p>
        {result && !duel && <div className="result-stamp font-black uppercase">{stampTitle ?? a(result)}</div>}
        {duel && <div className="rounded-xl border-[2.5px] border-brutal bg-background p-3">
          <h2 className="dossier-label">{p("target", { score: duel.target })}</h2>
          <p className="mt-1 text-sm">{duel.ghost ? depth("ghostIntro") : p("scoreHint")}</p>
        </div>}
        <Button asChild><Link href={`/play/${scenario.slug}${playQuery}`}>
          {duel ? p("play") : t("play")}
        </Link></Button>
      </section>
    </main>
  </>;
}
