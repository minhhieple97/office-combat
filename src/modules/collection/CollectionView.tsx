"use client";

import { Lock, Stamp } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CollectionView as Progress } from "@/application/use-cases/get-collection.usecase";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { endingStamps } from "@/domain/entities/match.entity";
import { playbookEvidence } from "@/domain/entities/evidence.entity";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import { BottomNav, SiteHeader } from "@/modules/shared/SiteChrome";
import { CopyButton } from "@/modules/shared/CopyButton";

export function CollectionView({ progress, scenarios }: { progress: Progress; scenarios: ScenarioSummary[] }) {
  const t = useTranslations("Collection");
  const a = useTranslations("Arena");
  const l = useTranslations("Lobby");
  const e = useTranslations("Evidence");
  const earnedStamps = new Set(progress.stamps);
  const unlocked = new Map(progress.cards.map((card) => [card.scenarioId, card]));

  return (
    <>
      <SiteHeader title={t("heading")} />
      <main className="app-frame screen-content">
        <h1 className="text-[1.75rem] leading-tight font-black sm:text-4xl">{t("heading")}</h1>
        <p className="dossier-label mt-3">{t("summary", { cards: progress.cards.length, total: scenarios.length, stamps: progress.stamps.length })}</p>
        <Tabs defaultValue="playbooks" className="mt-4">
          <TabsList aria-label={t("heading")} className="grid grid-cols-2">
            <TabsTrigger value="playbooks">{t("playbooks")}</TabsTrigger><TabsTrigger value="stamps">{t("stamps")}</TabsTrigger>
          </TabsList>
          <TabsContent value="playbooks" className="mt-5 grid gap-4 sm:grid-cols-2">
            {scenarios.map((scenario) => {
              const card = unlocked.get(scenario.id);
              const exhibit = Object.entries(playbookEvidence).find(([scenarioId]) => scenarioId === scenario.id)?.[1];
              return <article key={scenario.id} className={`brutal-panel p-4 ${card ? "" : "border-dashed"}`}>
                <div className="flex items-center justify-between gap-2">
                  <Badge className={card ? "bg-primary text-primary-foreground" : "bg-background"}>{l("label", { code: scenario.code })}</Badge>
                  {card ? <CopyButton text={card.loot.copyTemplate} compact /> : <Lock size={20} aria-hidden />}
                </div>
                <h2 className="mt-2 font-black">{card?.loot.title ?? t("locked")}</h2>
                <p className="mt-2 text-sm">{card?.loot.bullets[0] ?? t("unlock")}</p>
                {exhibit && <p className="mt-3 border-t-2 border-dashed border-brutal pt-2 text-xs font-bold">
                  {e(card ? "unlocked" : "locked", { name: e(exhibit) })}
                </p>}
              </article>;
            })}
          </TabsContent>
          <TabsContent value="stamps" className="mt-5">
            <ul className="grid gap-4 sm:grid-cols-2">
              {endingStamps.map((stamp) => <li key={stamp} className="brutal-panel flex items-center gap-3 p-4">
                {earnedStamps.has(stamp) ? <Stamp size={21} className="text-soft" /> : <Lock size={19} />}
                <div><h2 className="font-black">{a(stamp)}</h2>{!earnedStamps.has(stamp) && <p className="dossier-label">{t("locked")}</p>}</div>
              </li>)}
            </ul>
          </TabsContent>
        </Tabs>
      </main>
      <BottomNav current="collection" />
    </>
  );
}
