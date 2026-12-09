"use client";

import { ArrowRight, Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { CollectionView } from "@/application/use-cases/get-collection.usecase";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { scenarioCategories, type ScenarioSummary } from "@/domain/entities/scenario.entity";
import { Link } from "@/i18n/navigation";
import { BossAvatar } from "@/modules/shared/BossAvatar";
import { CheckoutDialog } from "@/modules/shared/CheckoutDialog";
import { BottomNav, SiteHeader } from "@/modules/shared/SiteChrome";

const filters = ["all", ...scenarioCategories] as const;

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
      </div>
      {locked ? <CheckoutDialog /> : featured && <Button asChild><Link href={`/play/${scenario.slug}`}><Zap size={18} />{t("play")}</Link></Button>}
    </article>
  );
}

export function LobbyView({ scenarios, progress }: { scenarios: ScenarioSummary[]; progress: CollectionView }) {
  const t = useTranslations("Lobby");
  const [filter, setFilter] = useState("all");
  const visible = scenarios.filter((scenario) => filter === "all" || filter === scenario.category);
  return (
    <>
      <SiteHeader actions={<CheckoutDialog compact initiallyPaid={progress.hasPro} />} />
      <main className="app-frame screen-content">
        <section className="brutal-panel border-t-[6px] border-t-primary p-4 sm:p-6">
          <h1 className="text-[1.75rem] leading-snug font-black sm:text-4xl">{t("heading")}</h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed">{t("brief")}</p>
          <dl className="mt-4 grid grid-cols-3 gap-2">
            {([{ key: "played", count: progress.cards.length, total: scenarios.length },
              { key: "loot", count: progress.cards.length, total: scenarios.length },
              { key: "stamps", count: progress.stamps.length, total: 5 }] as const).map(({ key, count, total }) => (
              <div className="rounded-xl border-2 border-brutal bg-background p-2" key={key}>
                <dt className="dossier-label">{t(key)}</dt><dd className="mt-1 font-mono font-extrabold">{t("count", { count, total })}</dd>
              </div>
            ))}
          </dl>
        </section>
        <Tabs value={filter} onValueChange={setFilter} className="mt-5">
          <TabsList aria-label={t("dossiers")} className="mb-4 grid grid-cols-4 gap-1.5 sm:flex sm:gap-2">
            {filters.map((key) => <TabsTrigger className="min-w-0 px-1 text-[.63rem] tracking-normal sm:px-3 sm:text-xs" key={key} value={key}>{t(key, { count: scenarios.length })}</TabsTrigger>)}
          </TabsList>
          <TabsContent value={filter} className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((scenario, index) => <CaseCard key={scenario.id} scenario={scenario} featured={index === 0} hasPro={progress.hasPro} />)}
            {visible.length === 0 && <p>{t("empty")}</p>}
          </TabsContent>
        </Tabs>
      </main>
      <BottomNav current="dossiers" />
    </>
  );
}
