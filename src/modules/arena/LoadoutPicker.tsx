"use client";

import { BookOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { LoadoutPerk } from "@/domain/entities/scenario.entity";

export type LoadoutOption = { id: string; title: string; perk: LoadoutPerk };

export function LoadoutPicker({ options, selected, disabled, select }: {
  options: readonly LoadoutOption[]; selected?: string; disabled: boolean; select: (id: string) => void;
}) {
  const t = useTranslations("Expansion");
  if (options.length === 0) return null;

  return (
    <section aria-label={t("loadout")} className="grid gap-2 rounded-xl border-2 border-brutal bg-background p-3">
      <h2 className="flex items-center gap-2 font-black"><BookOpen size={18} aria-hidden />{t("loadout")}</h2>
      <p className="text-xs leading-snug">{t("loadoutHint")}</p>
      <div className="grid max-h-48 gap-2 overflow-y-auto p-1">
        {options.map(({ id, title, perk }) => (
          <Button key={id} type="button" variant="outline" aria-pressed={selected === id} disabled={disabled}
            className="h-auto min-h-11 min-w-0 flex-col items-start gap-1 px-2.5 py-1.5 text-left whitespace-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            onClick={() => select(id)}>
            <span className="text-sm leading-snug">{title}</span>
            <span className="text-xs leading-snug font-semibold">{t(`perks.${perk}`)}</span>
          </Button>
        ))}
      </div>
    </section>
  );
}
