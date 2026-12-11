"use client";

import { ArrowLeft, BookOpen, Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useCallback, useEffect, useRef } from "react";
import type { ChallengeView } from "@/application/dtos/challenge.dto";
import type { MatchJournalEntry, ResumedMatch } from "@/application/dtos/match.dto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ArenaRuleset } from "@/domain/entities/match.entity";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import type { Locale } from "@/domain/value-objects/locale.vo";
import { Link } from "@/i18n/navigation";
import { AudioStealthToggle } from "@/modules/shared/AudioStealthToggle";
import { CheckoutDialog } from "@/modules/shared/CheckoutDialog";
import { LocaleSwitcher } from "@/modules/shared/LocaleSwitcher";
import { ThemeToggle } from "@/modules/shared/ThemeToggle";
import { SiteHeader } from "@/modules/shared/SiteChrome";
import { useArenaMotion } from "./arena-motion";
import { ArenaOpening } from "./ArenaOpening";
import { BossStage } from "./BossStage";
import { EvidencePanel } from "./EvidencePanel";
import { GhostReceipt } from "./GhostReceipt";
import { FxCanvasEngine } from "./canvas/fx-canvas-engine";
import type { LoadoutOption } from "./LoadoutPicker";
import { PressureNotice } from "./PressureNotice";
import { ResultView } from "./ResultView";
import { meters, SurvivalMeters } from "./SurvivalMeters";
import { TacticalHand } from "./TacticalHand";
import { useArenaController } from "./useArenaController";

export function ArenaClientView({ scenario, locale, siteKey, nextSlug, resumed, unavailable, ruleset, challenge, loadoutOptions }: {
  scenario: ScenarioSummary; locale: Locale; siteKey?: string; nextSlug?: string; resumed: ResumedMatch | null; unavailable: boolean;
  ruleset: ArenaRuleset; challenge?: ChallengeView; loadoutOptions: readonly LoadoutOption[];
}) {
  const t = useTranslations("Arena");
  const comic = useTranslations("Comic");
  const l = useTranslations("Lobby");
  const expansion = useTranslations("Expansion");
  const site = useTranslations("Site");
  const canvas = useRef<HTMLCanvasElement>(null);
  const speech = useRef<HTMLDivElement>(null);
  const fx = useRef<FxCanvasEngine | null>(null);
  const motion = useArenaMotion();
  const stampFx = useCallback((node: Element, won: boolean, label: string) => fx.current?.stamp(node.getBoundingClientRect(), won, label), []);
  const holoFx = useCallback((node: Element) => fx.current?.holo(node.getBoundingClientRect()), []);
  const game = useArenaController(scenario, locale, {
    cast: (target, style) => fx.current?.cast(target, `--accent-${style}`, comic(style)),
    xray: () => fx.current?.xray(speech.current?.getBoundingClientRect(), comic("xray")),
    clip: (target) => fx.current?.clip(target, comic("clip")),
    file: (target) => fx.current?.file(target ?? speech.current?.getBoundingClientRect(), comic(target ? "file" : "hearing")),
    swing: (positive) => fx.current?.swing(speech.current?.getBoundingClientRect(), positive, comic(positive ? "win" : "loss")),
    twist: () => fx.current?.twist(speech.current?.getBoundingClientRect(), expansion("twistSticker")),
    loadout: (target) => fx.current?.loadout(target, expansion("loadoutSticker")),
  }, resumed, ruleset);
  const active = game.state.status === "active" ? game.state : null;
  const readStyle = active?.match.turn.readStyle;
  const hearing = active?.match.turn.hearing;
  const stats = active?.match.stats ?? (game.state.status === "completed" ? game.state.result.stats : undefined);
  const round = active ? active.match.turn.turnIndex + 1 : game.journal.length;
  const shake = active?.match.turn.npc.shouldShake;
  const handLocked = !game.interactive || game.busy || game.error === "INVALID_TURN";
  const lastActivation = game.journal.at(-1)?.loadoutActivation;

  useEffect(() => {
    if (!canvas.current) return;
    const engine = new FxCanvasEngine(canvas.current);
    fx.current = engine;
    return () => { fx.current = null; engine.dispose(); };
  }, []);

  useEffect(() => {
    fx.current?.setMotion(motion);
  }, [motion]);

  useEffect(() => {
    if (shake && motion === "full") navigator.vibrate?.(35);
  }, [shake, round, motion]);

  return (
    <>
      <div className="hidden min-[1000px]:block"><SiteHeader arenaNav localeBusy={game.busy} /></div>
      <main className="arena-layout relative" data-arena-motion={motion}>
        <aside className="hidden min-w-0 space-y-4 min-[1000px]:block">
          <div className="brutal-panel space-y-3 p-4">
            <Badge className="bg-primary text-primary-foreground">{l("label", { code: scenario.code })}</Badge>
            <h2 className="text-xl font-black">{scenario.title}</h2>
            <p className="text-sm leading-relaxed">{scenario.subtitle}</p>
            <Button asChild variant="outline"><Link href="/" prefetch={false}>{site("back")}</Link></Button>
          </div>
          {active && stats && <SurvivalMeters stats={stats} risk={game.risk} delta={game.delta} round={round} vertical />}
        </aside>
        <div className="grid min-w-0 content-start gap-3">
          <ArenaChrome round={round} active={!!active} thought={active?.thought ?? null} busy={game.busy} toggleXray={game.toggleXray} />
          {game.error && <section role="alert" className="brutal-panel border-hard p-3 text-sm">
            {game.error === "INVALID_TURN" ? <>{t("stale")} <Button variant="outline" onClick={() => window.location.reload()}>{t("reloadMatch")}</Button></>
              : game.error === "PREMIUM_REQUIRED" ? <CheckoutDialog />
              : game.error === "TURNSTILE_FAILED" ? t("verificationFailed") : site("error")}
          </section>}
          {unavailable && game.state.status === "ready" && <p role="status" className="brutal-panel p-3 text-sm">{t("unavailable")}</p>}
          {game.state.status === "ready" && <ArenaOpening scenario={scenario} ruleset={ruleset} challenge={challenge} siteKey={siteKey}
            loadoutOptions={loadoutOptions} interactive={game.interactive} busy={game.busy} start={game.start} />}
          {active && <>
            <div className="min-[1000px]:hidden"><SurvivalMeters stats={active.match.stats} risk={game.risk} delta={game.delta} round={round} /></div>
            <BossStage turn={active.match.turn} scenario={scenario} thought={active.thought} speechRef={speech} motion={motion} />
            {round === 1 && !active.match.ruleset.startsWith("evidence-") && <p className="px-1 text-xs leading-relaxed">{active.match.introNarration}</p>}
            {lastActivation ? <p role="status" className="flex items-center gap-1.5 rounded-lg border-2 border-brutal border-s-[5px] border-s-tactical bg-card px-2 py-1.5 text-xs font-extrabold">
              <BookOpen size={15} aria-hidden />{expansion(`activation.${lastActivation}`)}
            </p> : active.match.loadoutPerk && round === 1 && <p className="flex items-center gap-1.5 px-1 text-xs">
              <BookOpen size={15} aria-hidden className="shrink-0" />{expansion(`perks.${active.match.loadoutPerk}`)}
            </p>}
            {readStyle && (hearing
              ? <EvidencePanel hearing={hearing} readStyle={readStyle} armed={game.armed} busy={handLocked} toggle={game.toggleEvidence} />
              : <PressureNotice readStyle={readStyle} category={scenario.rulesetVersion === "evidence-v2" ? undefined : scenario.category}
                turnIndex={active.match.turn.turnIndex} />)}
            {challenge?.ghost && <GhostReceipt ghost={challenge.ghost} last={game.journal.at(-1)} />}
            <TacticalHand readStyle={readStyle} cards={active.match.turn.cards} selected={game.selected} armed={game.armed}
              motion={motion} pressured={!!(readStyle || shake)}
              forecast={game.forecast} busy={handLocked} preview={game.preview} cast={game.cast} />
          </>}
          {game.state.status === "completed" && <ResultView result={game.state.result} challenge={challenge} journal={game.journal}
            scenario={scenario} nextSlug={nextSlug}
            motion={motion} activation={game.journal.findLast((entry) => entry.loadoutActivation)?.loadoutActivation} stampFx={stampFx} holoFx={holoFx} />}
        </div>
        <ArenaJournal journal={game.journal} />
      </main>
      <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-30 h-full w-full" />
    </>
  );
}

function ArenaJournal({ journal }: { journal: MatchJournalEntry[] }) {
  const t = useTranslations("Arena");
  const e = useTranslations("Evidence");
  const expansion = useTranslations("Expansion");
  return <aside className="hidden min-w-0 space-y-4 min-[1000px]:block">
    <section className="brutal-panel grid gap-3 p-4">
      <h2 className="dossier-label">{t("journal")}</h2>
      {journal.length === 0 && <p className="text-sm">{t("journalEmpty")}</p>}
      <ol className="grid gap-3">
        {journal.map((entry) => <li key={entry.index} className="rounded-xl border-2 border-brutal bg-background p-2">
          <span className="dossier-label">{t("turn", { number: entry.index + 1 })}</span>
          <p className="my-1 text-sm font-extrabold">{entry.title}</p>
          {entry.evidenceId && <p className="my-1 text-xs font-bold">{e("journal", { name: e(entry.evidenceId) })}</p>}
          {entry.loadoutActivation && <p className="my-1 text-xs font-bold">{expansion(`activation.${entry.loadoutActivation}`)}</p>}
          {meters.map(({ key }) => <p key={key} className="flex justify-between gap-1 text-xs"><span>{t(key)}</span>
            <span className="font-mono">{entry.stats[key] > 0 ? "+" : ""}{entry.stats[key]}</span></p>)}
        </li>)}
      </ol>
    </section>
  </aside>;
}

function ArenaChrome({ round, active, thought, busy, toggleXray }: {
  round: number; active: boolean; thought: string | null; busy: boolean; toggleXray: () => void;
}) {
  const t = useTranslations("Arena");
  const site = useTranslations("Site");
  return <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-brutal pb-3">
    <div className="flex items-center gap-2">
      <Button asChild size="icon" variant="outline"><Link href="/" prefetch={false} aria-label={site("back")}><ArrowLeft size={20} /></Link></Button>
      {round > 0 && <Badge className="bg-card">{t("turn", { number: round })}</Badge>}
    </div>
    <div className="flex items-center gap-1.5">
      <div className="min-[1000px]:hidden"><AudioStealthToggle localeBusy={busy} /></div>
      <div className="flex items-center gap-1.5 min-[1000px]:hidden"><Suspense><LocaleSwitcher busy={busy} /></Suspense>{!active && <ThemeToggle />}</div>
      {active && <Button className="rounded-full bg-xray px-2 text-(--ink) sm:px-3" type="button"
        disabled={busy} aria-pressed={thought !== null} onClick={toggleXray}><Eye size={18} />{thought !== null ? t("xrayActive") : t("xray")}</Button>}
    </div>
  </header>;
}
