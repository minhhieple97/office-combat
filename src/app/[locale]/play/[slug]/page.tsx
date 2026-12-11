import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { getContainer } from "@/application/container";
import { readChallenge } from "@/application/dtos/challenge.dto";
import { matchIdSchema, type ResumedMatch } from "@/application/dtos/match.dto";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import type { ArenaRuleset } from "@/domain/entities/match.entity";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import { ArenaClientView } from "@/modules/arena/ArenaClientView";
import { currentGuest } from "@/modules/shared/server-viewer";

export const dynamic = "force-dynamic";

function acceptsChallenge(resumed: ResumedMatch | null) {
  if (!resumed) return true;
  return resumed.status === "active" ? resumed.match.ruleset === "pressure-v1" : resumed.result.challengeScore !== undefined;
}

function openingRules(requested: unknown, challenged: boolean, defaultRuleset: ScenarioSummary["rulesetVersion"]): ArenaRuleset {
  if (challenged || requested === "pressure-v1") return "pressure-v1";
  return requested === "classic" ? "classic" : defaultRuleset ?? "evidence-v1";
}

export default async function Page({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ match?: string | string[]; rules?: string | string[]; challenge?: string | string[] }>;
}) {
  const [{ slug }, locale, { listScenarios, getScenario, resumeMatch, listLoadouts, turnstileSiteKey }, query] =
    await Promise.all([params, getLocale(), getContainer(), searchParams]);
  const input = listScenariosSchema.parse({ locale });
  const scenarios = await listScenarios.execute(input);
  const index = scenarios.findIndex((item) => item.slug === slug);
  const scenario = scenarios[index];
  if (!scenario) notFound();
  const matchId = matchIdSchema.safeParse(query.match);
  const owner = await currentGuest();
  const resumed = matchId.success && owner ? await resumeMatch.execute(matchId.data, scenario.id, owner, input.locale) : null;
  const challenge = acceptsChallenge(resumed) ? await readChallenge(query.challenge, () => getScenario(scenario.id, input.locale)) : undefined;
  const ruleset = openingRules(query.rules, !!challenge, scenario.rulesetVersion);
  const loadoutOptions = !resumed && owner && (ruleset === "evidence-v1" || ruleset === "evidence-v2")
    ? await listLoadouts(owner, input.locale) : [];
  return <ArenaClientView key={`${input.locale}:${slug}:${ruleset}:${challenge?.query}:${matchId.data ?? ""}`} ruleset={ruleset} challenge={challenge} scenario={scenario} locale={input.locale}
    siteKey={turnstileSiteKey} nextSlug={scenarios[index + 1]?.slug} resumed={resumed} loadoutOptions={loadoutOptions} unavailable={!!query.match && !resumed} />;
}
