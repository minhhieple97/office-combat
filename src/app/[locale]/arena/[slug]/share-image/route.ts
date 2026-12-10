import { getTranslations } from "next-intl/server";
import { getContainer } from "@/application/container";
import { readChallengeTarget } from "@/application/dtos/challenge.dto";
import { challengeQuery } from "@/application/dtos/challenge-query";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { endingStamps } from "@/domain/entities/match.entity";
import { ogCard } from "@/modules/shared/server/og-card";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const url = new URL(request.url);
  const stamp = endingStamps.find((code) => code === url.searchParams.get("stamp"));
  const input = listScenariosSchema.safeParse({ locale });
  const target = readChallengeTarget(url.searchParams.get("challenge"));
  const mark = target !== undefined ? { type: "target" as const, target } : stamp ? { type: "stamp" as const, stamp } : null;
  if (!input.success || !mark) return new Response(null, { status: 404 });

  const [{ listScenarios, getScenario }, site, arena, lobby, pressure] = await Promise.all([
    getContainer(), getTranslations({ locale, namespace: "Site" }), getTranslations({ locale, namespace: "Arena" }),
    getTranslations({ locale, namespace: "Lobby" }), getTranslations({ locale, namespace: "Pressure" }),
  ]);
  const scenario = (await listScenarios.execute(input.data)).find((item) => item.slug === slug);
  if (!scenario) return new Response(null, { status: 404 });
  const stampTitle = mark.type === "stamp" && scenario.rulesetVersion === "evidence-v2"
    ? (await getScenario(scenario.id, input.data.locale))?.stampTitles?.[mark.stamp] : undefined;
  return ogCard({
    title: scenario.title, description: scenario.subtitle,
    label: `${site("title")} · ${lobby("label", { code: scenario.code })}`,
    footer: mark.type === "target" ? pressure("play") : lobby("play"),
    challenge: {
      stamp: (mark.type === "target" ? pressure("target", { score: mark.target }) : stampTitle ?? arena(mark.stamp)).toLocaleUpperCase(locale),
      url: new URL(`/${locale}/play/${scenario.slug}${mark.type === "target" ? challengeQuery(mark.target) : "?rules=classic"}`, url.origin).href,
    },
  });
}
