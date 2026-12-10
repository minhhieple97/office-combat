import { FileWarning } from "lucide-react";
import { useTranslations } from "next-intl";
import { repeatPenalty } from "@/domain/engine/pressure-rules";
import type { CardStyle, ScenarioCategory } from "@/domain/entities/scenario.entity";

export function PressureNotice({ readStyle, category, turnIndex }: {
  readStyle: CardStyle; category?: ScenarioCategory; turnIndex: number;
}) {
  const t = useTranslations("Pressure");
  return (
    <section aria-label={t("detected")} className="pressure-note flex items-start gap-2.5 rounded-xl border-[2.5px] border-brutal bg-background px-3 py-2">
      <FileWarning aria-hidden size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        <h2 className="dossier-label">{turnIndex === 1 && category ? t(category) : t("detected")}</h2>
        <p className="text-xs leading-normal">{t("fallout", { style: t(readStyle), penalty: repeatPenalty })}</p>
      </div>
    </section>
  );
}
