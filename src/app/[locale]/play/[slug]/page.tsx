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
  const [{ slug }, locale, { listScenarios, resumeMatch, turnstileSiteKey }, query] =
    await Promise.all([params, getLocale(), getContainer(), searchParams]);
  const input = listScenariosSchema.parse({ locale });
  const scenarios = await listScenarios.execute(input);
  const index = scenarios.findIndex((item) => item.slug === slug);
  const scenario = scenarios[index];
  if (!scenario) notFound();
  const matchId = matchIdSchema.safeParse(query.match);
  const owner = matchId.success ? await currentGuest() : undefined;
  const resumed = matchId.success && owner ? await resumeMatch.execute(matchId.data, scenario.id, owner, input.locale) : null;
  const target = readChallengeTarget(query.challenge);
  const ruleset = target !== undefined || query.rules === "pressure-v1" ? "pressure-v1"
    : query.rules === "classic" ? "classic" : "evidence-v1";
  return <ArenaClientView key={`${input.locale}:${slug}:${ruleset}:${target}:${matchId.data ?? ""}`} ruleset={ruleset} target={target} scenario={scenario} locale={input.locale}
    siteKey={turnstileSiteKey} nextSlug={scenarios[index + 1]?.slug} resumed={resumed} unavailable={!!query.match && !resumed} />;
}
