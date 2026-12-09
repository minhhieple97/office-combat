"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";

export function LocaleSwitcher({ busy = false }: { busy?: boolean }) {
  const t = useTranslations("Controls");
  const locale = useLocale() === "vi" ? "en" : "vi";
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const label = t(locale === "vi" ? "shortVi" : "shortEn");

  if (busy) return <Button disabled variant="outline" size="icon" aria-label={t(locale)} className="dossier-label">{label}</Button>;

  return (
    <Button asChild variant="outline" size="icon">
      <Link href={search ? `${pathname}?${search}` : pathname} locale={locale} hrefLang={locale} prefetch={false} aria-label={t(locale)} className="dossier-label">
        {label}
      </Link>
    </Button>
  );
}
