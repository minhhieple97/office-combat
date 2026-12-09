"use client";

import { Music2, Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogTitle, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { defaultMode, readAudioMode, saveAudioMode, subscribeAudioMode } from "./audio-settings";
import { audioModes } from "@/types/audio.types";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";

const icons = { full: Volume2, sfx_only: Music2, muted: VolumeX };

export function AudioStealthToggle({ localeBusy }: { localeBusy?: boolean }) {
  const t = useTranslations("Controls");
  const mode = useSyncExternalStore(subscribeAudioMode, readAudioMode, () => defaultMode);
  const CurrentIcon = icons[mode];
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" size="icon" variant="outline" aria-label={t("audio")} title={t(mode)}>
          <CurrentIcon size={20} aria-hidden />
        </Button>
      </DialogTrigger>
      <SheetContent>
        <DialogTitle className="dossier-label min-h-9 pr-12">{t("settings")}</DialogTitle>
        <DialogDescription className="sr-only">{t("settingsHint")}</DialogDescription>
        <div className="grid gap-2" role="group" aria-label={t("audio")}>
          {audioModes.map((choice) => {
            const Icon = icons[choice];
            return <Button key={choice} type="button" variant={choice === mode ? "default" : "outline"}
              className="justify-start text-left" aria-pressed={choice === mode} onClick={() => saveAudioMode(choice)}>
              <Icon size={19} aria-hidden /> {t(choice)}
            </Button>;
          })}
        </div>
        <div className="mt-2 flex gap-3"><LocaleSwitcher busy={localeBusy} /><ThemeToggle /></div>
      </SheetContent>
    </Dialog>
  );
}
