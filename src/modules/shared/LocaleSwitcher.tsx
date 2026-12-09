"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";

export function LocaleSwitcher() {
  const t = useTranslations("Controls");
  const locale = useLocale() === "vi" ? "en" : "vi";
  const pathname = usePathname();
  const search = useSearchParams().toString();

  return (
    <Button asChild variant="outline" size="icon">
      <Link href={search ? `${pathname}?${search}` : pathname} locale={locale} hrefLang={locale} aria-label={t(locale)} className="dossier-label">
        {t(locale === "vi" ? "shortVi" : "shortEn")}
      </Link>
    </Button>
  );
}
