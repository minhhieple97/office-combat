"use client";

import { Lock, Stamp } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CollectionView as Progress } from "@/application/use-cases/get-collection.usecase";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { endingStamps } from "@/domain/entities/match.entity";
import { playbookEvidence } from "@/domain/entities/evidence.entity";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import { Link } from "@/i18n/navigation";
import { BottomNav, SiteHeader } from "@/modules/shared/SiteChrome";
import { CopyButton } from "@/modules/shared/CopyButton";

function PlaybookCard({ scenario, card }: { scenario: ScenarioSummary; card?: Progress["cards"][number] }) {
  const t = useTranslations("Collection");
  const l = useTranslations("Lobby");
  const e = useTranslations("Evidence");
  const expansion = useTranslations("Expansion");
  const exhibit = Object.entries(playbookEvidence).find(([id]) => id === scenario.id)?.[1];

  return (
    <article className={`brutal-panel p-4 ${card ? "" : "border-dashed"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge className={card ? "bg-primary text-primary-foreground" : "bg-background"}>{l("label", { code: scenario.code })}</Badge>
        {card ? <CopyButton text={card.loot.copyTemplate} compact /> : (
          <span className="flex items-center gap-1 text-xs font-bold"><Lock size={16} aria-hidden />{t("locked")}</span>
        )}
      </div>
      <h2 className="mt-2 font-black">{card?.loot.title ?? scenario.title}</h2>
      {card && <p className="mt-1 text-xs font-bold">{scenario.title}</p>}
      {card?.stampTitle && <Badge className="mt-2 bg-background"><Stamp size={14} aria-hidden />{card.stampTitle}</Badge>}
      <p className="mt-2 text-sm">{card?.loot.bullets[0] ?? t("unlock")}</p>
      {card?.perk && <p className="mt-3 border-t-2 border-dashed border-brutal pt-2 text-xs font-bold">
        {t("loadout", { effect: expansion(`perks.${card.perk}`) })}
      </p>}
      {exhibit && <p className="mt-3 border-t-2 border-dashed border-brutal pt-2 text-xs font-bold">
        {e(card ? "unlocked" : "locked", { name: e(exhibit) })}
      </p>}
      {!card && <Button asChild variant="outline" className="mt-3">
        <Link href={`/play/${scenario.slug}`} aria-label={t("openCase", { title: scenario.title })}>{t("open")}</Link>
      </Button>}
    </article>
  );
}

export function CollectionView({ progress, scenarios }: { progress: Progress; scenarios: ScenarioSummary[] }) {
  const t = useTranslations("Collection");
  const a = useTranslations("Arena");
  const earnedStamps = new Set(progress.stamps);
  const unlocked = new Map(progress.cards.map((card) => [card.scenarioId, card]));
  const dossiers = [...scenarios].sort((first, second) => Number(unlocked.has(second.id)) - Number(unlocked.has(first.id)));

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
            {dossiers.map((scenario) => <PlaybookCard key={scenario.id} scenario={scenario} card={unlocked.get(scenario.id)} />)}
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
