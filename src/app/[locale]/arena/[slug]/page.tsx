import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, locale, t, { listScenarios }] = await Promise.all([
    params, getLocale(), getTranslations("Site"), getContainer(),
  ]);
  const scenarios = await listScenarios.execute(listScenariosSchema.parse({ locale }));
  const scenario = scenarios.find((entry) => entry.slug === slug);
  if (!scenario) notFound();

  return (
    <main className="mx-auto max-w-3xl px-5 pb-12">
      <section className="rounded-md border-2 border-brutal bg-card p-6 text-card-foreground shadow-brutal sm:p-10">
        <h1 className="text-4xl font-black tracking-tight">{scenario.title}</h1>
        <p className="mt-4">{scenario.subtitle}</p>
        <Button asChild className="mt-6"><Link href="/">{t("back")}</Link></Button>
      </section>
    </main>
  );
}
