"use client";

import { Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { ChallengeView } from "@/application/dtos/challenge.dto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ArenaRuleset } from "@/domain/entities/match.entity";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import { repeatPenalty } from "@/domain/engine/pressure-rules";
import { Link } from "@/i18n/navigation";
import { EvidenceBrief } from "./EvidencePanel";
import { LoadoutPicker, type LoadoutOption } from "./LoadoutPicker";
import { Turnstile } from "./Turnstile";

export function ArenaOpening({ scenario, ruleset, challenge, siteKey, loadoutOptions, interactive, busy, start }: {
  scenario: ScenarioSummary; ruleset: ArenaRuleset; challenge?: ChallengeView; siteKey?: string;
  loadoutOptions: readonly LoadoutOption[]; interactive: boolean; busy: boolean;
  start: (token?: string, loadoutId?: string, onVerificationFailed?: () => void) => boolean;
}) {
  const t = useTranslations("Arena");
  const p = useTranslations("Pressure");
  const e = useTranslations("Evidence");
  const depth = useTranslations("Depth");
  const [token, setToken] = useState("");
  const [verificationAttempt, setVerificationAttempt] = useState(0);
  const [loadoutId, setLoadoutId] = useState<string>();
  const isEvidence = ruleset.startsWith("evidence-");

  function begin() {
    start(token || undefined, isEvidence ? loadoutId : undefined, () => {
      setToken("");
      setVerificationAttempt((attempt) => attempt + 1);
    });
  }

  return <section className="brutal-panel grid gap-3 p-4">
    <Badge className="bg-primary text-primary-foreground">{t("intro")}</Badge>
    <h1 className="text-xl font-black">{scenario.title}</h1>
    <p className="text-sm leading-relaxed">{scenario.subtitle}</p>
    {isEvidence && <>
      <EvidenceBrief />
      <LoadoutPicker options={loadoutOptions} selected={loadoutId} disabled={busy}
        select={(id) => setLoadoutId((current) => current === id ? undefined : id)} />
    </>}
    {ruleset === "pressure-v1" && <div className="rounded-xl border-[2.5px] border-brutal bg-background p-3">
      <h2 className="dossier-label">{challenge ? p("target", { score: challenge.target }) : p("title")}</h2>
      {challenge?.ghost && <p className="mt-1 text-sm font-bold">{depth("ghostIntro")}</p>}
      <p className="mt-1 text-sm leading-snug">{p("intro", { penalty: repeatPenalty })}</p>
    </div>}
    {siteKey && <Turnstile key={verificationAttempt} siteKey={siteKey} onToken={setToken} />}
    <Button disabled={!interactive || busy || (!!siteKey && !token)} onClick={begin}>
      <Zap size={19} aria-hidden />{busy ? t("starting") : t("start")}
    </Button>
    {!challenge && <div className="flex flex-wrap justify-center gap-x-4 text-xs font-extrabold underline underline-offset-4">
      {ruleset !== "classic" && <Link className="flex min-h-11 items-center" href={`/play/${scenario.slug}?rules=classic`}>{p("classic")}</Link>}
      {ruleset !== "pressure-v1" && <Link className="flex min-h-11 items-center" href={`/play/${scenario.slug}?rules=pressure-v1`}>{p("newRules")}</Link>}
      {!isEvidence && <Link className="flex min-h-11 items-center" href={`/play/${scenario.slug}`}>{e("title")}</Link>}
    </div>}
  </section>;
}
