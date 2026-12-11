"use client";

import { ArrowRight, RotateCcw, Share2, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, type PointerEvent } from "react";
import { challengeQuery } from "@/application/dtos/challenge-query";
import type { ChallengeView } from "@/application/dtos/challenge.dto";
import type { CompletedMatchResult, MatchJournalEntry } from "@/application/dtos/match.dto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { compareChallengeScore } from "@/domain/engine/pressure-rules";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import { Link } from "@/i18n/navigation";
import { CopyButton } from "@/modules/shared/CopyButton";
import { SupportTipAfterMatch } from "@/modules/support/SupportTipDialog";
import type { ArenaMotion } from "./arena-motion";
import { soundManager } from "./audio/sound-manager";
import { GhostResult } from "./GhostReceipt";
import { SurvivalMeters } from "./SurvivalMeters";
import { WhatIfPanel } from "./WhatIfPanel";

export function ResultView({ result, scenario, nextSlug, stampFx, holoFx, challenge, journal, motion, activation }: {
  result: CompletedMatchResult; scenario: ScenarioSummary; nextSlug?: string; challenge?: ChallengeView; journal: MatchJournalEntry[];
  stampFx: (node: Element, won: boolean, label: string) => void; holoFx: (node: Element) => void; motion: ArenaMotion;
  activation?: CompletedMatchResult["loadoutActivation"];
}) {
  const t = useTranslations("Arena");
  const p = useTranslations("Pressure");
  const e = useTranslations("Evidence");
  const comic = useTranslations("Comic");
  const expansion = useTranslations("Expansion");
  const stamp = useRef<HTMLDivElement>(null);
  const status = result.stampTitle ?? t(result.endingStampCode);
  const won = result.endingStampCode === "MASTER_NEGOTIATOR" || result.endingStampCode === "SURVIVOR";
  const reaction = comic(won ? "win" : "loss");
  const { loot, challengeScore, evidence } = result;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (stamp.current) stampFx(stamp.current, won, reaction);
      soundManager.playSfx(won ? "stamp_win" : "stamp");
    });
    return () => cancelAnimationFrame(frame);
  }, [stampFx, won, reaction]);

  return (
    <div className="relative grid gap-4">
      <section ref={stamp} className="brutal-panel arena-shake grid overflow-clip justify-items-center gap-3 p-4 text-center">
        <Badge className="bg-primary text-primary-foreground">{t("outcome")}</Badge>
        <h1 className="text-xl font-black">{scenario.title}</h1>
        <div className="result-stamp max-w-full" data-outcome={won ? "win" : "loss"}>
          <p className="font-black uppercase">{status} <span className="whitespace-nowrap">· {t("impact")}</span></p>
        </div>
      </section>
      <SurvivalMeters stats={result.stats} round={3} />
      {challengeScore !== undefined && <PressureResult score={challengeScore} target={challenge?.target} result={result} scenario={scenario} />}
      {challenge?.ghost && <GhostResult ghost={challenge.ghost} journal={journal} />}
      {evidence && <section aria-label={e("debrief")} className="brutal-panel border-s-[6px] border-s-primary p-3">
        <p className="dossier-label">{p("score")}</p>
        <p className="font-mono text-2xl font-extrabold">{e("score", { score: evidence.score })}</p>
        <p className="mt-1 text-sm">{evidence.filed
          ? e("receipt", { name: e(evidence.filed.id), round: evidence.filed.turnIndex + 1 })
          : e("unused")}</p>
        {activation && <p className="mt-1 text-sm font-extrabold">{expansion(`activation.${activation}`)}</p>}
      </section>}
      {result.whatIf && <WhatIfPanel rounds={result.whatIf} stamps={result.whatIfStamps} />}
      <LootPanel loot={loot} holoFx={holoFx} motion={motion} />
      <TemplatePanel loot={loot} />
      <ResultActions result={result} scenario={scenario} nextSlug={nextSlug} challenge={challenge} />
      <SupportTipAfterMatch matchId={result.matchId} />
    </div>
  );
}

function ResultActions({ result, scenario, nextSlug, challenge }: {
  result: CompletedMatchResult; scenario: ScenarioSummary; nextSlug?: string; challenge?: ChallengeView;
}) {
  const t = useTranslations("Arena");
  const p = useTranslations("Pressure");
  const locale = useLocale();
  const original = result.challengeScore === undefined && !result.evidence;
  const rulesQuery = result.evidence ? "" : original ? "?rules=classic" : "?rules=pressure-v1";
  const nextCase = nextSlug ? `/play/${nextSlug}${rulesQuery}` : "/";
  const retry = `/${locale}/play/${scenario.slug}${challenge?.query ?? rulesQuery}`;
  return <div className="grid grid-cols-2 gap-3">
    {original ? <ShareResultButton result={result} scenario={scenario} /> :
      <Button asChild variant="outline" className="px-2"><a href={retry}>
        <RotateCcw aria-hidden size={16} className="shrink-0" />{p("retry")}
      </a></Button>}
    <Button asChild><Link href={nextCase}>{t("next")}<ArrowRight size={18} /></Link></Button>
  </div>;
}

function PressureResult({ score, target, result, scenario }: {
  score: number; target?: number; result: CompletedMatchResult; scenario: ScenarioSummary;
}) {
  const t = useTranslations("Pressure");
  return (
    <section aria-label={t("score")} className="brutal-panel grid gap-3 p-3">
      <div className="flex items-center gap-3">
        <p className="rounded-xl border-[2.5px] border-brutal bg-primary px-3 py-2 font-mono text-2xl font-extrabold text-primary-foreground">
          {score}<span className="text-xs">/100</span>
        </p>
        <div>
          <h2 className="dossier-label">{t("score")}</h2>
          <p className="text-xs">{t("scoreHint")}</p>
        </div>
      </div>
      {target !== undefined && <p className="rounded-lg border-[2.5px] border-brutal bg-background p-2 text-sm">
        {t("target", { score: target })} <strong>{t(compareChallengeScore(score, target))}</strong>
      </p>}
      <ShareResultButton result={result} scenario={scenario} />
    </section>
  );
}

function ShareResultButton({ result, scenario }: { result: CompletedMatchResult; scenario: ScenarioSummary }) {
  const t = useTranslations("Arena");
  const p = useTranslations("Pressure");
  const locale = useLocale();
  const { notify, toast } = useToast();
  const score = result.challengeScore;

  async function share() {
    const url = new URL(`/${locale}/arena/${scenario.slug}`, window.location.origin);
    if (score === undefined) url.searchParams.set("stamp", result.endingStampCode);
    else url.search = result.ghostQuery ?? challengeQuery(score);
    const title = score === undefined ? t("shareTitle", { stamp: result.stampTitle ?? t(result.endingStampCode), scenario: scenario.title })
      : p("shareTitle", { score, scenario: scenario.title });
    try {
      if (navigator.share) await navigator.share({ title, url: url.href });
      else {
        await navigator.clipboard.writeText(url.href);
        notify(t("shared"));
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) notify(t("copyFailed"));
    }
  }

  return <><Button type="button" variant={score === undefined ? "outline" : "default"} onClick={share}>
    <Share2 size={18} aria-hidden />{score === undefined ? t("share") : p("share")}
  </Button>{toast}</>;
}

function LootPanel({ loot, holoFx, motion }: { loot: CompletedMatchResult["loot"]; holoFx: (node: Element) => void; motion: ArenaMotion }) {
  const t = useTranslations("Arena");
  function tilt(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch" || motion !== "full") return;
    const node = event.currentTarget;
    const box = node.getBoundingClientRect();
    node.style.setProperty("--holo-x", `${((event.clientX - box.left) / box.width - .5) * 15}deg`);
    node.style.setProperty("--holo-y", `${((event.clientY - box.top) / box.height - .5) * -12}deg`);
  }
  return (
    <section className="brutal-panel holo-loot p-4" onPointerEnter={(event) => holoFx(event.currentTarget)} onPointerMove={tilt}
      onPointerLeave={({ currentTarget }) => { currentTarget.style.removeProperty("--holo-x"); currentTarget.style.removeProperty("--holo-y"); }}>
      <div className="flex items-center justify-between gap-2"><p className="dossier-label">{t("reward")}</p><Sparkles size={22} aria-hidden /></div>
      <p className="mt-2 text-xs">{loot.bookRef}</p><h2 className="mt-1 text-lg font-black tracking-tight">{loot.title}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{loot.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
    </section>
  );
}

function TemplatePanel({ loot }: { loot: CompletedMatchResult["loot"] }) {
  const t = useTranslations("Arena");
  return (
    <section className="brutal-panel p-3">
      <h2 className="dossier-label mb-3">{t("templates")}</h2>
      <Tabs defaultValue="chat">
        <TabsList aria-label={t("templates")}><TabsTrigger value="chat">{t("chat")}</TabsTrigger><TabsTrigger value="email">{t("email")}</TabsTrigger></TabsList>
        {([{ id: "chat", text: loot.copyTemplate }, { id: "email", text: loot.copyEmailTemplate }] as const).map(({ id, text }) => (
          <TabsContent key={id} value={id} className="mt-4 grid gap-3">
            <blockquote className="rounded-xl border-2 border-brutal bg-background p-3 text-sm leading-relaxed whitespace-pre-line">{text}</blockquote>
            <CopyButton text={text} />
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
