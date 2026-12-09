import { getLocale, getTranslations } from "next-intl/server";
import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [locale, t, { listScenarios }] = await Promise.all([getLocale(), getTranslations("Site"), getContainer()]);
  const scenarios = await listScenarios.execute(listScenariosSchema.parse({ locale }));

  return (
    <main className="mx-auto max-w-3xl px-5 pb-12">
      <section className="rounded-md border-2 border-brutal bg-card p-6 text-card-foreground shadow-brutal sm:p-10">
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="mt-4 max-w-lg">{t("description")}</p>
        <ul className="mt-6 flex flex-wrap gap-3">
          {scenarios.map(({ slug, title }) => (
            <li key={slug}><Button asChild><Link href={`/arena/${slug}`}>{title}</Link></Button></li>
          ))}
        </ul>
      </section>
    </main>
  );
}
