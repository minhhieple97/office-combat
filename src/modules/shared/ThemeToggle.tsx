"use client";

import { Contrast } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const t = useTranslations("Controls");
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button type="button" size="icon" variant="outline" aria-label={t("theme")} title={t("theme")}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
      <Contrast size={20} aria-hidden />
    </Button>
  );
}
