"use client";

import { useTranslations } from "next-intl";
import { memo, type RefObject } from "react";
import type { TurnView } from "@/application/dtos/match.dto";
import { Badge } from "@/components/ui/badge";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import { BossAvatar } from "@/modules/shared/BossAvatar";
import { cn } from "@/lib/utils";

export const BossStage = memo(function BossStage({ npc, scenario, thought, speechRef }: {
  npc: TurnView["npc"]; scenario: ScenarioSummary; thought: string | null; speechRef: RefObject<HTMLDivElement | null>;
}) {
  const t = useTranslations("Arena");
  return (
    <section key={npc.id} aria-label={t("stage")} className={cn("brutal-panel flex flex-col gap-3 p-3",
      npc.mood === "angry" && "border-hard", npc.shouldShake && "arena-shake")}>
      <div className="flex items-center gap-3">
        <BossAvatar mood={npc.mood} type={scenario.npcType} animated />
        <div className="min-w-0">
          <Badge className="rounded-xl bg-primary text-primary-foreground">{npc.metaLabel}</Badge>
          <h1 className="mt-1 leading-snug font-black">{scenario.npcName}</h1>
          <p className="dossier-label tracking-normal">{npc.moodLabel}</p>
        </div>
      </div>
      <div ref={speechRef} className={cn("relative rounded-xl border-2 border-brutal bg-background p-3", thought !== null && "xray-bubble")} aria-live="polite">
        {thought !== null ? <><span className="dossier-label text-xray">{t("xrayThought")}</span>
          <p className="font-hand text-[1.45rem] leading-snug font-bold">{thought}</p></>
          : <p className="text-sm leading-relaxed">{npc.speechText}</p>}
      </div>
    </section>
  );
});
