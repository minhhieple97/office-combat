"use client";

import { ArrowUp, Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { TurnView } from "@/application/dtos/match.dto";
import type { CardStyle } from "@/domain/entities/scenario.entity";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCardGesture } from "./use-card-gesture";

type Card = TurnView["cards"][number];

function TacticalCard({ card, selected, disabled, preview, cast, readStyle }: {
  card: Card; selected: boolean; disabled: boolean; readStyle?: CardStyle;
  preview: () => void; cast: (target: DOMRect) => boolean;
}) {
  const t = useTranslations("Pressure");
  const caught = card.style === readStyle;
  const gesture = useCardGesture({ disabled, isSelected: selected, onPreview: preview, onCast: cast });
  return (
    <button type="button" {...gesture} disabled={disabled} aria-pressed={selected} data-style={card.style}
      className={cn("arena-card brutal-panel flex min-h-28 min-w-0 cursor-pointer flex-col justify-between gap-2 p-2 text-left select-none sm:min-h-32",
      selected && "z-10 -translate-y-1 bg-primary text-primary-foreground")}>
      <Badge className="rounded-lg bg-(--card-accent) px-1.5 text-[.625rem] tracking-normal text-(--card-ink)">{card.badgeLabel}</Badge>
      <span className="text-xs leading-snug font-black sm:text-sm">{card.shortTitle}</span>
      {readStyle && <span className={cn("dossier-label max-w-full rounded-md border-2 border-brutal px-1 py-0.5 text-[.625rem] tracking-normal text-(--ink)",
        caught ? "bg-hard" : "bg-soft")}>{t(caught ? "caught" : "pivot")}</span>}
    </button>
  );
}

export function TacticalHand({ cards, selected, busy, preview, cast, readStyle }: {
  readStyle?: CardStyle; cards: TurnView["cards"]; selected: Card | null; busy: boolean; preview: (card: Card) => void;
  cast: (card: Card, target: DOMRectReadOnly) => boolean;
}) {
  const t = useTranslations("Arena");
  return (
    <>
      <section className="arena-preview brutal-panel grid min-h-[84px] gap-2 p-3" aria-label={t("preview")}>
        {selected ? <>
          <div className="flex items-center justify-between gap-2">
            <p className="dossier-label flex items-center gap-2 text-primary"><Volume2 size={16} className="shrink-0" />{selected.shortTitle}</p>
            <Button className="shrink-0 px-2" type="button" disabled={busy} onClick={({ currentTarget }) => cast(selected, currentTarget.getBoundingClientRect())}>
              <ArrowUp size={16} />{t("play")}
            </Button>
          </div>
          <p className="text-sm leading-relaxed">{selected.fullLine}</p>
          {selected.impact && <ImpactPreview impact={selected.impact} />}
        </> : <p className="self-center text-sm">{t("tap")} <span className="dossier-label mt-1 block text-primary">{t("flick")} ↑</span></p>}
      </section>
      <section className="grid grid-cols-3 items-end gap-2 pt-2" aria-label={t("hand")}>
        {cards.map((card) => <TacticalCard key={card.id} card={card} selected={selected?.id === card.id} readStyle={readStyle} disabled={busy}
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
