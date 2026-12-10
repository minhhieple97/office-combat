"use client";

import { ArrowUp, Paperclip, Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { TurnView } from "@/application/dtos/match.dto";
import type { CardStyle } from "@/domain/entities/scenario.entity";
import type { EvidenceId } from "@/domain/entities/evidence.entity";
import type { SurvivalStats } from "@/domain/value-objects/survival-stats.vo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ArenaMotion } from "./arena-motion";
import { useCardGesture } from "./use-card-gesture";

type Card = TurnView["cards"][number];

function TacticalCard({ card, selected, disabled, preview, cast, readStyle, attached, motion }: {
  card: Card; selected: boolean; disabled: boolean; readStyle?: CardStyle; attached: boolean; motion: ArenaMotion;
  preview: () => void; cast: (target: DOMRect) => boolean;
}) {
  const t = useTranslations("Pressure");
  const caught = card.style === readStyle;
  const gesture = useCardGesture({ disabled, isSelected: selected, onPreview: preview, onCast: cast, motion });
  return (
    <button type="button" {...gesture} disabled={disabled} aria-pressed={selected} data-style={card.style}
      className={cn("arena-card brutal-panel flex min-h-28 min-w-0 cursor-pointer flex-col justify-between gap-2 p-2 text-left select-none sm:min-h-32",
      selected && "z-10 -translate-y-1 bg-primary text-primary-foreground")}>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <Badge className="rounded-lg bg-(--card-accent) px-1.5 text-[.625rem] tracking-normal text-(--card-ink)">{card.badgeLabel}</Badge>
        {attached && <span aria-hidden className="evidence-clip shrink-0"><Paperclip size={14} /></span>}
      </div>
      <span className="text-xs leading-snug font-black sm:text-sm">{card.shortTitle}</span>
      {readStyle && <span className={cn("dossier-label max-w-full rounded-md border-2 border-brutal px-1 py-0.5 text-[.625rem] tracking-normal text-(--ink)",
        caught ? "bg-hard" : "bg-soft")}>{t(caught ? "caught" : "pivot")}</span>}
    </button>
  );
}

export function TacticalHand({ cards, selected, busy, preview, cast, readStyle, armed, forecast, motion, pressured }: {
  readStyle?: CardStyle; cards: TurnView["cards"]; selected: Card | null; busy: boolean; preview: (card: Card) => void;
  armed?: EvidenceId; forecast?: SurvivalStats;
  cast: (card: Card, target: DOMRectReadOnly) => boolean;
  motion: ArenaMotion; pressured: boolean;
}) {
  const t = useTranslations("Arena");
  const e = useTranslations("Evidence");
  return (
    <>
      <section className="arena-preview brutal-panel grid min-h-[84px] gap-2 p-3" aria-label={t("preview")}>
        {selected ? <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="dossier-label flex items-center gap-2 text-primary"><Volume2 size={16} aria-hidden className="shrink-0" />{selected.shortTitle}</p>
            <Button className="px-2" type="button" disabled={busy} onClick={({ currentTarget }) => cast(selected, currentTarget.getBoundingClientRect())}>
              {armed ? <Paperclip size={16} aria-hidden /> : <ArrowUp size={16} aria-hidden />}{armed ? e("cast") : t("play")}
            </Button>
          </div>
          <p className="text-sm leading-relaxed">{selected.fullLine}</p>
          {forecast && <ImpactPreview impact={forecast} />}
        </> : <p className="self-center text-sm">{t("tap")} <span className="dossier-label mt-1 block text-primary">{t("flick")} ↑</span></p>}
      </section>
      <section className="grid grid-cols-3 items-end gap-2 pt-2" aria-label={t("hand")} data-pressured={pressured || undefined}>
        {cards.map((card) => <TacticalCard key={card.id} card={card} selected={selected?.id === card.id} readStyle={readStyle} disabled={busy}
          attached={!!armed && selected?.id === card.id} motion={motion}
          preview={() => preview(card)} cast={(origin) => cast(card, origin)} />)}
      </section>
    </>
  );
}

function ImpactPreview({ impact }: { impact: NonNullable<Card["impact"]> }) {
  const t = useTranslations("Arena");
  const p = useTranslations("Pressure");
  return (
    <dl aria-label={p("impact")} className="grid grid-cols-3 gap-2 border-t border-current/30 pt-2 text-xs">
      {(["goal", "rapport", "boundary"] as const).map((key) => <div key={key} className="min-w-0">
        <dt>{t(key)}</dt>
        <dd className="font-mono font-extrabold tabular-nums">{impact[key] > 0 ? "+" : ""}{impact[key]}</dd>
      </div>)}
    </dl>
  );
}
