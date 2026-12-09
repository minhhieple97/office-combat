"use client";

import { domAnimation, LazyMotion, m, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import type { SurvivalStats } from "@/domain/value-objects/survival-stats.vo";
import { cn } from "@/lib/utils";

export const meters = [
  { key: "goal", color: "bg-soft" },
  { key: "rapport", color: "bg-rapport" },
  { key: "boundary", color: "bg-tactical" },
] as const;

export function SurvivalMeters({ stats, risk, delta, vertical, round }: {
  stats: SurvivalStats; risk?: SurvivalStats; delta?: SurvivalStats; vertical?: boolean; round: number;
}) {
  const t = useTranslations("Arena");
  const reduced = useReducedMotion();

  return (
    <LazyMotion features={domAnimation}>
      <section aria-label={t("meters")} className={cn("brutal-panel grid min-w-0 gap-2 p-2.5", vertical ? "grid-cols-1 gap-4 p-4" : "grid-cols-3")}>
        {meters.map(({ key, color }) => {
          const change = delta?.[key] ?? 0;
          const warning = risk?.[key] ?? 0;
          return (
            <div className="relative min-w-0" key={key}>
              <div className="dossier-label flex flex-wrap items-center justify-between gap-x-1 gap-y-0 tracking-normal">
                <span>{t(key)}</span><span>{stats[key]}%</span>
              </div>
              <meter className="sr-only" aria-label={t(key)} min={0} max={100} value={stats[key]} />
              <div aria-hidden className="relative mt-1 h-3 overflow-hidden rounded-full border-2 border-brutal bg-background">
                <m.div className={cn("absolute inset-0 origin-left", color)} initial={false} animate={{ scaleX: stats[key] / 100 }}
                  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 180, damping: 21 }} />
              </div>
              {warning > 0 && <span aria-label={t("risk", { stat: t(key) })} role="img" className={cn("absolute -top-2 right-0 rounded-full border border-brutal motion-safe:animate-pulse", warning > 1 ? "size-3" : "size-2", color)} />}
              {change !== 0 && <m.span key={round} aria-hidden className="dossier-label absolute -top-3 right-1 rounded border border-brutal bg-primary px-1 text-primary-foreground"
                initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: reduced ? 0 : -23 }} transition={{ duration: .8 }}>
                {change > 0 ? `+${change}` : change}
              </m.span>}
            </div>
          );
        })}
      </section>
    </LazyMotion>
  );
}
