import { ogCard } from "@/modules/shared/server/og-card";
import { getTranslations } from "next-intl/server";
import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const input = listScenariosSchema.safeParse({ locale });
  if (!input.success) return new Response(null, { status: 404 });
  const [{ listScenarios }, site, lobby] = await Promise.all([
    getContainer(), getTranslations({ locale, namespace: "Site" }), getTranslations({ locale, namespace: "Lobby" }),
  ]);
  const scenario = (await listScenarios.execute(input.data)).find((item) => item.slug === slug);
  if (!scenario) return new Response(null, { status: 404 });

  return ogCard({
    title: scenario.title, description: scenario.subtitle,
    label: `${site("title")} · ${lobby("label", { code: scenario.code })}`,
    footer: `${lobby("rounds")} · ${lobby("survival", { rate: scenario.survivalRatePct })}`,
  });
}
