"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const t = useTranslations("Controls");
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button type="button" variant="outline"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
      {t("theme")}
    </Button>
  );
}
