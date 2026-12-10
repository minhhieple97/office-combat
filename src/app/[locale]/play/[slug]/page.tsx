import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { getContainer } from "@/application/container";
import { readChallengeTarget } from "@/application/dtos/challenge.dto";
import { matchIdSchema } from "@/application/dtos/match.dto";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { ArenaClientView } from "@/modules/arena/ArenaClientView";
import { currentGuest } from "@/modules/shared/server-viewer";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ match?: string | string[]; rules?: string | string[]; challenge?: string | string[] }>;
}) {
  const [{ slug }, locale, { listScenarios, resumeMatch, listLoadouts, turnstileSiteKey }, query] =
    await Promise.all([params, getLocale(), getContainer(), searchParams]);
  const input = listScenariosSchema.parse({ locale });
  const scenarios = await listScenarios.execute(input);
  const index = scenarios.findIndex((item) => item.slug === slug);
  const scenario = scenarios[index];
  if (!scenario) notFound();
  const matchId = matchIdSchema.safeParse(query.match);
  const owner = await currentGuest();
  const resumed = matchId.success && owner ? await resumeMatch.execute(matchId.data, scenario.id, owner, input.locale) : null;
  const target = readChallengeTarget(query.challenge);
  const ruleset = target !== undefined || query.rules === "pressure-v1" ? "pressure-v1"
    : query.rules === "classic" ? "classic" : scenario.rulesetVersion ?? "evidence-v1";
  const loadoutOptions = !resumed && owner && (ruleset === "evidence-v1" || ruleset === "evidence-v2")
    ? await listLoadouts(owner, input.locale) : [];
  return <ArenaClientView key={`${input.locale}:${slug}:${ruleset}:${target}:${matchId.data ?? ""}`} ruleset={ruleset} target={target} scenario={scenario} locale={input.locale}
    siteKey={turnstileSiteKey} nextSlug={scenarios[index + 1]?.slug} resumed={resumed} loadoutOptions={loadoutOptions} unavailable={!!query.match && !resumed} />;
}
