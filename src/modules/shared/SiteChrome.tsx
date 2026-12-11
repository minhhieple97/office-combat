import { BriefcaseBusiness, FolderOpen, Layers } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { AudioStealthToggle } from "./AudioStealthToggle";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader({ title, actions, arenaNav, localeBusy }: {
  title?: string; actions?: ReactNode; arenaNav?: boolean; localeBusy?: boolean;
}) {
  const t = useTranslations("Site");
  const l = useTranslations("Lobby");
  return (
    <header className="border-b-[2.5px] border-brutal bg-card">
      <div className="app-frame flex min-w-0 items-center justify-between gap-2 px-4 py-2 sm:gap-4 sm:py-3">
        <Link href="/" prefetch={false} className="flex min-w-0 items-center gap-2">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border-2 border-brutal bg-primary text-primary-foreground shadow-brutal"><BriefcaseBusiness size={21} /></span>
          <span className="min-w-0">
            <span className="block text-xs leading-tight font-black uppercase sm:text-base">{title ?? t("brandShort")}</span>
            <span className="dossier-label hidden sm:block">{t("season")}</span>
          </span>
        </Link>
        {arenaNav && <nav aria-label={l("profile")} className="flex gap-6">
          <Link href="/" prefetch={false} className="dossier-label flex items-center gap-2"><FolderOpen size={20} />{l("dossiers")}</Link>
          <Link href="/collection" className="dossier-label flex items-center gap-2"><Layers size={20} />{l("collection")}</Link>
        </nav>}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {actions}
          <AudioStealthToggle localeBusy={localeBusy} />
          <Suspense><LocaleSwitcher busy={localeBusy} /></Suspense>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function BottomNav({ current }: { current: "dossiers" | "collection" }) {
  const t = useTranslations("Lobby");
  return (
    <nav aria-label={t("profile")} className="bottom-nav fixed inset-x-0 bottom-0 z-20 border-t-[2.5px] border-brutal bg-card">
      <div className="mx-auto grid max-w-xl grid-cols-2 gap-3 px-4 py-2">
        {([
          { id: "dossiers", href: "/", Icon: FolderOpen },
          { id: "collection", href: "/collection", Icon: Layers },
        ] as const).map(({ id, href, Icon }) => (
          <Link key={id} href={href} prefetch={href === "/" ? false : undefined} aria-current={current === id ? "page" : undefined}
            className="dossier-label flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-transparent aria-[current=page]:border-brutal aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground">
            <Icon size={20} aria-hidden /> {t(id)}
          </Link>
        ))}
      </div>
    </nav>
  );
}
