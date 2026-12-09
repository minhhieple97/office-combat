"use client";

import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { soundManager } from "@/modules/arena/audio/sound-manager";

export function CopyButton({ text, compact = false }: { text: string; compact?: boolean }) {
  const t = useTranslations("Arena");
  const { notify, toast } = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      soundManager.playSfx("copy");
      notify(t("copied"));
    } catch {
      notify(t("copyFailed"));
    }
  }

  return <><Button type="button" variant="outline" size={compact ? "icon" : "default"} aria-label={t("copy")} onClick={copy}>
    <Copy size={18} aria-hidden />{!compact && t("copy")}
  </Button>{toast}</>;
}
