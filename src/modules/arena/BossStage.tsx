"use client";

import { CornerDownRight, Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import { memo, type RefObject } from "react";
import type { TurnView } from "@/application/dtos/match.dto";
import { Badge } from "@/components/ui/badge";
import type { NpcMood, ScenarioSummary } from "@/domain/entities/scenario.entity";
import { twistBonus, twistPenalty } from "@/domain/engine/expansion-rules";
import { BossAvatar } from "@/modules/shared/BossAvatar";
import { cn } from "@/lib/utils";
import type { ArenaMotion } from "./arena-motion";

const witnessReactions: Partial<Record<NpcMood, NpcMood>> = { angry: "shocked", impressed: "impressed" };

function OpponentPortraits({ turn, scenario, motion }: { turn: TurnView; scenario: ScenarioSummary; motion: ArenaMotion }) {
  const expansion = useTranslations("Expansion");
  const { npc, witness } = turn;
  const mood = npc.mood;
  const witnessMood = witnessReactions[mood] ?? "suspicious";
  return <div className={witness ? "grid grid-cols-[minmax(0,4fr)_minmax(0,3fr)] items-start gap-2" : undefined}>
    <div className={cn("flex min-w-0 items-center gap-3", witness && "gap-2 sm:gap-3")}>
      <BossAvatar mood={mood} type={scenario.npcType} animated className={witness ? "size-11 sm:size-16" : undefined} />
      <div className="min-w-0">
        <Badge className={cn("rounded-xl bg-primary text-primary-foreground", witness && "px-1.5 tracking-normal")}>{npc.metaLabel}</Badge>
        <h1 className="mt-1 leading-snug font-black break-words">{scenario.npcName}</h1>
        <p className="dossier-label tracking-normal">{npc.moodLabel}</p>
      </div>
    </div>
    {witness && <div role="group" aria-label={expansion("witness")} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border-2 border-brutal bg-background p-1.5 sm:flex-nowrap">
      <BossAvatar mood={witnessMood} type={witness.npcType} animated={motion === "full"} witness className="size-9 sm:size-11" />
      <div className="min-w-0">
        <p className="dossier-label tracking-normal">{expansion("witness")}</p>
        <p className="text-xs leading-snug font-extrabold break-words">{witness.name}</p>
      </div>
    </div>}
  </div>;
}

export const BossStage = memo(function BossStage({ turn, scenario, thought, speechRef, motion }: {
  turn: TurnView; scenario: ScenarioSummary; thought: string | null; speechRef: RefObject<HTMLDivElement | null>; motion: ArenaMotion;
}) {
  const t = useTranslations("Arena");
  const expansion = useTranslations("Expansion");
  const { npc, twist, loadoutXray } = turn;
  return (
    <section key={npc.id} aria-label={t("stage")} className={cn("brutal-panel flex flex-col gap-3 p-3",
      npc.mood === "angry" && "border-hard", npc.shouldShake && "arena-shake")}>
      <OpponentPortraits turn={turn} scenario={scenario} motion={motion} />
      {twist && <TwistNotice twist={twist} />}
      {thought !== null && loadoutXray && <p className="text-sm leading-relaxed">{npc.speechText}</p>}
      <div ref={speechRef} className={cn("relative rounded-xl border-2 border-brutal bg-background p-3", thought !== null && "xray-bubble")} aria-live="polite">
        {thought !== null ? <><span className="dossier-label text-xray">{t("xrayThought")}</span>
          {loadoutXray && <span className="ml-2 inline-flex items-center gap-1 text-xs font-extrabold text-xray">
            <Eye size={13} aria-hidden />{expansion("activation.read-room")}
          </span>}
          <p className="font-hand text-[1.45rem] leading-snug font-bold">{thought}</p></>
          : <p className="text-sm leading-relaxed">{npc.speechText}</p>}
      </div>
    </section>
  );
});

function TwistNotice({ twist }: { twist: NonNullable<TurnView["twist"]> }) {
  const t = useTranslations("Arena");
  const expansion = useTranslations("Expansion");
  const pressure = useTranslations("Pressure");
  return <div role="note" aria-label={expansion("twist")} className="rounded-lg border-2 border-brutal border-s-[5px] border-s-primary bg-background px-2 py-1.5">
    {twist.text && <p className="flex items-start gap-1.5 text-xs leading-snug font-extrabold">
      <CornerDownRight size={15} aria-hidden className="shrink-0" />{twist.text}
    </p>}
    <p className="mt-1 text-xs leading-snug">{expansion("twistTrade", {
      style: pressure(twist.style), stat: t(twist.focus), bonus: twistBonus, penalty: twistPenalty,
    })}</p>
  </div>;
}
