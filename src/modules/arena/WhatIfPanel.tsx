"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import type { CompletedMatchResult } from "@/application/dtos/match.dto";
import { Button } from "@/components/ui/button";
import type { WhatIfRound } from "@/domain/engine/match-replay";
import { statKeys } from "@/domain/entities/scenario.entity";

export function WhatIfPanel({ rounds, stamps }: {
  rounds: WhatIfRound[]; stamps: CompletedMatchResult["whatIfStamps"];
}) {
  const t = useTranslations("Depth");
  const arena = useTranslations("Arena");
  const format = useFormatter();
  const [choice, setChoice] = useState<string>();

  return <details className="brutal-panel p-3">
    <summary className="min-h-11 cursor-pointer content-center font-black">{t("whatIfTitle")}</summary>
    <p className="mb-3 text-xs">{t("whatIfHint")}</p>
    <ol className="grid gap-3">
      {rounds.map(({ played, alternatives }, index) => {
        const selected = alternatives.find(({ id }) => id === choice);
        return <li key={played.id} className="grid gap-2 border-t-2 border-brutal pt-2">
          <p className="text-xs font-bold">{t("played", { round: index + 1, card: played.shortTitle })}</p>
          <div className="grid grid-cols-2 gap-2">
            {alternatives.map(({ id, title }) => <Button key={id} type="button" variant={choice === id ? "default" : "outline"}
              className="h-auto min-h-11 min-w-0 whitespace-normal px-2 py-1.5 text-xs" aria-pressed={choice === id}
              onClick={() => setChoice(id)}>{title}</Button>)}
          </div>
          <div role="status" className={selected ? "grid gap-1 rounded-lg border-2 border-brutal bg-background p-2 text-xs" : "sr-only"}>
            {selected && <>
            <p className="font-bold">{selected.ending
              ? t("whatIfEnding", { rounds: selected.roundsPlayed, stamp: stamps?.[selected.ending] ?? arena(selected.ending) })
              : t("whatIfContinues", { round: selected.roundsPlayed + 1 })}</p>
            <dl className="grid grid-cols-3 gap-1">
              {statKeys.map((key) => <div key={key}>
                <dt>{arena(key)}</dt>
                <dd className="font-mono font-extrabold">{format.number(selected.change[key], { signDisplay: "exceptZero" })}</dd>
              </div>)}
            </dl>
            </>}
          </div>
        </li>;
      })}
    </ol>
  </details>;
}
