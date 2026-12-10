import { FileText, Paperclip, Stamp } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { TurnView } from "@/application/dtos/match.dto";
import { Button } from "@/components/ui/button";
import { repeatPenalty } from "@/domain/engine/pressure-rules";
import type { EvidenceId } from "@/domain/entities/evidence.entity";
import type { SurvivalStats } from "@/domain/value-objects/survival-stats.vo";
import { cn } from "@/lib/utils";

export function EvidenceBrief() {
  const t = useTranslations("Evidence");
  return (
    <section className="evidence-brief brutal-panel flex items-start gap-3 p-3">
      <div className="evidence-icon shrink-0" aria-hidden><FileText size={26} /><Paperclip size={20} /></div>
      <div>
        <h2 className="font-black leading-tight">{t("title")}</h2>
        <p className="mt-1 text-sm leading-snug">{t("brief")}</p>
      </div>
    </section>
  );
}

export function EvidencePanel({ hearing, readStyle, armed, busy, toggle }: {
  hearing: NonNullable<TurnView["hearing"]>;
  readStyle: NonNullable<TurnView["readStyle"]>;
  armed?: EvidenceId;
  busy: boolean;
  toggle: (id: EvidenceId, target: DOMRectReadOnly) => void;
}) {
  const t = useTranslations("Evidence");
  const a = useTranslations("Arena");
  const p = useTranslations("Pressure");
  return (
    <section aria-label={t("title")} className="evidence-panel brutal-panel overflow-clip">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b-2 border-brutal bg-hard px-2.5 py-1.5 text-(--ink)">
        <h2 className="dossier-label flex items-center gap-1.5"><Stamp size={16} aria-hidden />{t("title")}</h2>
        <strong className="font-mono text-xs">{a(hearing.focus)} −{hearing.penalty}</strong>
      </header>
      <div className="grid gap-2 p-2.5">
        <p className="text-xs leading-snug">{t("pressure", { style: p(readStyle), penalty: repeatPenalty })}</p>
        {hearing.filed ? <p className="flex items-center gap-2 text-xs font-black" role="status">
          <Paperclip size={16} aria-hidden />{t("receipt", { name: t(hearing.filed.id), round: hearing.filed.turnIndex + 1 })}
        </p> : <>
          <p className="dossier-label tracking-normal">{t("pick")}</p>
          <div className={cn("grid gap-2", hearing.options.length > 1 && "grid-cols-2")}>
            {hearing.options.map(({ id, delta }) => (
              <Button key={id} type="button" variant="outline" disabled={busy} aria-pressed={armed === id}
                onClick={({ currentTarget }) => toggle(id, currentTarget.getBoundingClientRect())} className={cn("evidence-option h-auto min-h-11 flex-col items-start justify-center gap-0.5 px-2 py-1.5 text-left",
                  armed === id && "bg-primary text-primary-foreground")}>
                <span className="flex items-center gap-1.5 text-xs leading-snug"><Paperclip size={14} aria-hidden className="shrink-0" />{t(id)}</span>
                <EvidenceTrade delta={delta} />
              </Button>
            ))}
          </div>
        </>}
      </div>
    </section>
  );
}

function EvidenceTrade({ delta }: { delta: SurvivalStats }) {
  const a = useTranslations("Arena");
  const format = useFormatter();
  return <span className="flex flex-wrap gap-x-2 text-[.625rem] leading-snug font-mono">
    {(["goal", "rapport", "boundary"] as const).filter((stat) => delta[stat] !== 0).map((stat) =>
      <span key={stat}>{a(stat)} {format.number(delta[stat], { signDisplay: "always" })}</span>)}
  </span>;
}
