import { getTranslations } from "next-intl/server";
import { getContainer } from "@/application/container";
import { listScenariosSchema } from "@/application/dtos/scenario.dto";
import { endingStamps } from "@/domain/entities/match.entity";
import { ogCard } from "@/modules/shared/server/og-card";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const url = new URL(request.url);
  const stamp = endingStamps.find((code) => code === url.searchParams.get("stamp"));
  const input = listScenariosSchema.safeParse({ locale });
  if (!stamp || !input.success) return new Response(null, { status: 404 });

  const [{ listScenarios }, site, arena, lobby] = await Promise.all([
    getContainer(), getTranslations({ locale, namespace: "Site" }), getTranslations({ locale, namespace: "Arena" }),
    getTranslations({ locale, namespace: "Lobby" }),
  ]);
  const scenario = (await listScenarios.execute(input.data)).find((item) => item.slug === slug);
  if (!scenario) return new Response(null, { status: 404 });
  return ogCard({
    title: scenario.title, description: scenario.subtitle,
    label: `${site("title")} · ${lobby("label", { code: scenario.code })}`,
    footer: lobby("play"),
    challenge: {
      stamp: arena(stamp).toLocaleUpperCase(locale),
      url: new URL(`/${locale}/play/${scenario.slug}`, url.origin).href,
    },
  });
}
