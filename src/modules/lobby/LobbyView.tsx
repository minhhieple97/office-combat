"use client";

import { ArrowRight, Paperclip, Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import { Link } from "@/i18n/navigation";
import { BossAvatar } from "@/modules/shared/BossAvatar";
import { CheckoutDialog } from "@/modules/shared/CheckoutDialog";
import { BottomNav, SiteHeader } from "@/modules/shared/SiteChrome";
import { SupportTipTrigger } from "@/modules/support/SupportTipDialog";

const filterClass = "min-h-11 w-full rounded-xl border-2 border-brutal bg-card px-2 text-base font-bold text-card-foreground shadow-brutal sm:text-sm";
const subscribeToHydration = () => () => {};

function topicOf(scenario: ScenarioSummary) {
  return scenario.topic ?? scenario.category;
}

function CaseCard({ scenario, featured, hasPro }: { scenario: ScenarioSummary; featured: boolean; hasPro: boolean }) {
  const t = useTranslations("Lobby");
  const locked = scenario.isPremium && !hasPro;
  return (
    <article className={`brutal-panel flex flex-col gap-3 p-3 sm:p-4 ${featured ? "border-l-[6px] border-l-primary" : ""}`}>
      <div className="flex items-center gap-3">
        <BossAvatar type={scenario.npcType} mood="smug" className={featured ? "size-14" : "size-11"} />
        <div className="min-w-0 flex-1">
          <Badge className={featured ? "bg-primary text-primary-foreground" : "bg-background"}>{t("label", { code: scenario.code })}</Badge>
          <h2 className="mt-1 leading-snug font-black sm:text-lg">{scenario.title}</h2>
        </div>
        {!featured && !locked && <Button asChild size="icon" variant="outline">
          <Link href={`/play/${scenario.slug}`} aria-label={scenario.title}><ArrowRight size={21} /></Link>
        </Button>}
      </div>
      <p className="text-sm leading-relaxed">{scenario.subtitle}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-hard text-(--ink)">{t("survival", { rate: scenario.survivalRatePct })}</Badge>
        <Badge className="bg-background">{locked ? t("premium") : t("rounds")}</Badge>
        {scenario.format && scenario.format !== "duel" && <Badge className="bg-background">{t(`formats.${scenario.format}`)}</Badge>}
      </div>
      {locked ? <CheckoutDialog /> : featured && <Button asChild><Link href={`/play/${scenario.slug}`}><Zap size={18} />{t("play")}</Link></Button>}
    </article>
  );
}

export function LobbyView({ scenarios, hasPro }: { scenarios: ScenarioSummary[]; hasPro: boolean }) {
  const t = useTranslations("Lobby");
  const e = useTranslations("Evidence");
  const [format, setFormat] = useState("all");
  const [topic, setTopic] = useState("all");
  const filtersReady = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const formats = Array.from(new Set(scenarios.map((scenario) => scenario.format ?? "duel")));
  const topics = Array.from(new Set(scenarios.map(topicOf)));
  const visible = scenarios.filter((scenario) =>
    (format === "all" || format === (scenario.format ?? "duel")) &&
    (topic === "all" || topic === topicOf(scenario)));
  return (
    <>
      <SiteHeader />
      <main className="app-frame screen-content">
        <section className="evidence-brief brutal-panel grid gap-2 p-4 sm:p-6">
          <h1 className="text-[1.75rem] leading-snug font-black sm:text-4xl">{t("heading")}</h1>
          <p className="flex items-center gap-2 font-black"><Paperclip size={20} aria-hidden />{e("title")}</p>
          <p className="max-w-prose text-sm leading-snug">{e("brief")}</p>
          <SupportTipTrigger />
        </section>
        <fieldset disabled={!filtersReady} className="my-5 grid grid-cols-2 gap-3 sm:max-w-md">
          <label className="grid min-w-0 gap-1">
            <span className="dossier-label">{t("format")}</span>
            <select value={format} onChange={(event) => setFormat(event.target.value)} className={filterClass}>
              <option value="all">{t("allFormats")}</option>
              {formats.map((value) => <option key={value} value={value}>{t(`formats.${value}`)}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1">
            <span className="dossier-label">{t("topic")}</span>
            <select value={topic} onChange={(event) => setTopic(event.target.value)} className={filterClass}>
              <option value="all">{t("allTopics")}</option>
              {topics.map((value) => <option key={value} value={value}>{t(`topics.${value}`)}</option>)}
            </select>
          </label>
        </fieldset>
        <p className="sr-only" role="status">{t("caseCount", { count: visible.length })}</p>
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((scenario, index) => <CaseCard key={scenario.id} scenario={scenario} featured={index === 0} hasPro={hasPro} />)}
          {visible.length === 0 && <p>{t("empty")}</p>}
        </div>
      </main>
      <BottomNav current="dossiers" />
    </>
  );
}
