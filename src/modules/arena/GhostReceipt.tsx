"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { MatchJournalEntry } from "@/application/dtos/match.dto";
import type { GhostTrace } from "@/domain/engine/match-replay";

export function GhostReceipt({ ghost, last }: { ghost: GhostTrace; last?: MatchJournalEntry }) {
  const t = useTranslations("Depth");
  return <div role="status" aria-label={t("ghostTitle")} className={last
    ? "brutal-panel border-s-[5px] border-s-tactical p-2 text-xs" : "sr-only"}>
    {last && <GhostLine ghost={ghost} entry={last} />}
  </div>;
}

export function GhostResult({ ghost, journal }: { ghost: GhostTrace; journal: MatchJournalEntry[] }) {
  const t = useTranslations("Depth");
  return <section aria-label={t("ghostTitle")} className="brutal-panel grid gap-2 border-s-[5px] border-s-tactical p-3">
    <h2 className="dossier-label">{t("ghostTitle")}</h2>
    <ol className="grid gap-2 text-xs">
      {journal.map((entry) => <li key={entry.index}><GhostLine ghost={ghost} entry={entry} /></li>)}
    </ol>
  </section>;
}

function GhostLine({ ghost, entry }: { ghost: GhostTrace; entry: MatchJournalEntry }) {
  const t = useTranslations("Depth");
  const format = useFormatter();
  const move = ghost.turns[entry.index];
  if (!move) return <p>{t("ghostFinished", { round: ghost.turns.length })}</p>;
  return <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
    <p>{t("ghostMove", { round: entry.index + 1, card: move.title })}</p>
    <strong className="font-mono">{t("ghostGap", {
      gap: format.number(entry.score - move.score, { signDisplay: "exceptZero" }),
    })}</strong>
  </div>;
}
