import { Suspense, type ReactNode } from "react";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ThemeProvider } from "next-themes";
import { routing } from "@/i18n/routing";
import { AudioStealthToggle } from "@/modules/shared/AudioStealthToggle";
import { LocaleSwitcher } from "@/modules/shared/LocaleSwitcher";
import { ThemeToggle } from "@/modules/shared/ThemeToggle";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Site" });
  return { title: t("title"), description: t("description") };
}

type LayoutProps = { children: ReactNode; params: Promise<{ locale: string }> };

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="antialiased">
        <NextIntlClientProvider>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <nav className="mx-auto flex max-w-3xl flex-wrap justify-end gap-2 px-5 py-6">
              <Suspense><LocaleSwitcher /></Suspense>
              <ThemeToggle />
              <AudioStealthToggle />
            </nav>
            {children}
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
