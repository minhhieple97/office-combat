import { getTranslations } from "next-intl/server";
import { getContainer } from "@/application/container";
import { readChallenge } from "@/application/dtos/challenge.dto";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { endingStamps } from "@/domain/entities/match.entity";
import { ogCard } from "@/modules/shared/server/og-card";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const url = new URL(request.url);
  const stamp = endingStamps.find((code) => code === url.searchParams.get("stamp"));
  const input = listScenariosSchema.safeParse({ locale });
  const token = url.searchParams.get("challenge");
  if (!input.success || (!token && !stamp)) return new Response(null, { status: 404 });

  const [{ listScenarios, getScenario }, site, arena, lobby, pressure] = await Promise.all([
    getContainer(), getTranslations({ locale, namespace: "Site" }), getTranslations({ locale, namespace: "Arena" }),
    getTranslations({ locale, namespace: "Lobby" }), getTranslations({ locale, namespace: "Pressure" }),
  ]);
  const scenario = (await listScenarios.execute(input.data)).find((item) => item.slug === slug);
  if (!scenario) return new Response(null, { status: 404 });
  const loadScenario = () => getScenario(scenario.id, input.data.locale);
  const challenge = await readChallenge(token, loadScenario);
  const stampTitle = !challenge && stamp && scenario.rulesetVersion === "evidence-v2"
    ? (await loadScenario())?.stampTitles?.[stamp] : undefined;
  const title = challenge ? pressure("target", { score: challenge.target }) : stamp ? stampTitle ?? arena(stamp) : null;
  if (!title) return new Response(null, { status: 404 });
  return ogCard({
    title: scenario.title, description: scenario.subtitle,
    label: `${site("title")} · ${lobby("label", { code: scenario.code })}`,
    footer: challenge ? pressure("play") : lobby("play"),
    challenge: {
      stamp: title.toLocaleUpperCase(locale),
      url: new URL(`/${locale}/play/${scenario.slug}${challenge?.query ?? "?rules=classic"}`, url.origin).href,
    },
  });
}
