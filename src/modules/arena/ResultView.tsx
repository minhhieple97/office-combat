"use client";

import { ArrowRight, Share2, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, type PointerEvent } from "react";
import type { CompletedMatchResult } from "@/application/dtos/match.dto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import { Link } from "@/i18n/navigation";
import { CopyButton } from "@/modules/shared/CopyButton";
import { soundManager } from "./audio/sound-manager";
import { SurvivalMeters } from "./SurvivalMeters";

export function ResultView({ result, scenario, nextSlug, stampFx, holoFx }: {
  result: CompletedMatchResult; scenario: ScenarioSummary; nextSlug?: string;
  stampFx: (node: Element) => void; holoFx: (node: Element) => void;
}) {
  const t = useTranslations("Arena");
  const locale = useLocale();
  const { notify, toast } = useToast();
  const stamp = useRef<HTMLDivElement>(null);
  const status = t(result.endingStampCode);
  const { loot } = result;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (stamp.current) stampFx(stamp.current);
      soundManager.playSfx("stamp");
    });
    return () => cancelAnimationFrame(frame);
  }, [stampFx]);

  async function share() {
    const url = new URL(`/${locale}/arena/${scenario.slug}`, window.location.origin);
    url.searchParams.set("stamp", result.endingStampCode);
    const details = { title: t("shareTitle", { stamp: status, scenario: scenario.title }), url: url.href };
    try {
      if (navigator.share) await navigator.share(details);
      else {
        await navigator.clipboard.writeText(details.url);
        notify(t("shared"));
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) notify(t("copyFailed"));
    }
  }

  return (
    <div className="relative grid gap-4">
      <section ref={stamp} className="brutal-panel arena-shake grid justify-items-center gap-3 p-4 text-center">
        <Badge className="bg-primary text-primary-foreground">{t("outcome")}</Badge>
        <h1 className="text-xl font-black">{scenario.title}</h1>
        <div className="result-stamp max-w-full">
          <p className="font-black uppercase">{status} <span className="whitespace-nowrap">· {t("impact")}</span></p>
        </div>
      </section>
      <SurvivalMeters stats={result.stats} round={3} />
      <LootPanel loot={loot} holoFx={holoFx} />
      <TemplatePanel loot={loot} />
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" onClick={share}><Share2 size={18} />{t("share")}</Button>
        <Button asChild><Link href={nextSlug ? `/play/${nextSlug}` : "/"}>{t("next")}<ArrowRight size={18} /></Link></Button>
      </div>
      {toast}
    </div>
  );
}

function LootPanel({ loot, holoFx }: { loot: CompletedMatchResult["loot"]; holoFx: (node: Element) => void }) {
  const t = useTranslations("Arena");
  function tilt(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const node = event.currentTarget;
    const box = node.getBoundingClientRect();
    node.style.setProperty("--holo-x", `${((event.clientX - box.left) / box.width - .5) * 15}deg`);
    node.style.setProperty("--holo-y", `${((event.clientY - box.top) / box.height - .5) * -12}deg`);
  }
  return (
    <section className="brutal-panel holo-loot p-4" onPointerEnter={(event) => holoFx(event.currentTarget)} onPointerMove={tilt}
      onPointerLeave={({ currentTarget }) => { currentTarget.style.removeProperty("--holo-x"); currentTarget.style.removeProperty("--holo-y"); }}>
      <div className="flex items-center justify-between gap-2"><p className="dossier-label">{t("reward")}</p><Sparkles size={22} aria-hidden /></div>
      <p className="mt-2 text-xs">{loot.bookRef}</p><h2 className="mt-1 text-lg font-black tracking-tight">{loot.title}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{loot.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
    </section>
  );
}

function TemplatePanel({ loot }: { loot: CompletedMatchResult["loot"] }) {
  const t = useTranslations("Arena");
  return (
    <section className="brutal-panel p-3">
      <h2 className="dossier-label mb-3">{t("templates")}</h2>
      <Tabs defaultValue="chat">
        <TabsList aria-label={t("templates")}><TabsTrigger value="chat">{t("chat")}</TabsTrigger><TabsTrigger value="email">{t("email")}</TabsTrigger></TabsList>
        {([{ id: "chat", text: loot.copyTemplate }, { id: "email", text: loot.copyEmailTemplate }] as const).map(({ id, text }) => (
          <TabsContent key={id} value={id} className="mt-4 grid gap-3">
            <blockquote className="rounded-xl border-2 border-brutal bg-background p-3 text-sm leading-relaxed whitespace-pre-line">{text}</blockquote>
            <CopyButton text={text} />
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
