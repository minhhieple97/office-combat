"use client";

import { useEffect, useRef, useState } from "react";
import type { CompletedMatchResult, MatchJournalEntry, PlayCardResult, ResumedMatch, StartMatchResult, TurnView } from "@/application/dtos/match.dto";
import type { ArenaRuleset } from "@/domain/entities/match.entity";
import type { EvidenceId } from "@/domain/entities/evidence.entity";
import type { ScenarioSummary } from "@/domain/entities/scenario.entity";
import type { Locale } from "@/domain/value-objects/locale.vo";
import { impactRisk, statChange, type SurvivalStats } from "@/domain/value-objects/survival-stats.vo";
import { api, ApiError, jsonPost } from "@/modules/shared/api-client";
import { soundManager } from "./audio/sound-manager";

type Card = TurnView["cards"][number];
type Stats = SurvivalStats;
type Match = { status: "active"; match: StartMatchResult; thought: string | null } |
  { status: "completed"; result: CompletedMatchResult } |
  { status: "ready" };

export interface ArenaEffects {
  cast: (target: DOMRectReadOnly, style: Card["style"]) => void;
  xray: () => void;
  file: (target?: DOMRectReadOnly) => void;
}

function errorCode(error: unknown) {
  return error instanceof ApiError ? error.code : "INTERNAL_ERROR";
}

export function useArenaController(scenario: ScenarioSummary, locale: Locale, fx: ArenaEffects, resumed: ResumedMatch | null, ruleset: ArenaRuleset) {
  const [state, setState] = useState<Match>(resumed?.status === "active" ? { ...resumed, thought: null } : resumed ?? { status: "ready" });
  const [selected, setSelected] = useState<Card | null>(null);
  const [armed, setArmed] = useState<EvidenceId>();
  const [journal, setJournal] = useState<MatchJournalEntry[]>(resumed?.journal ?? []);
  const [delta, setDelta] = useState<Stats>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const locked = useRef(false);
  const committed = useRef<string | null>(null);
  const lifetime = useRef<AbortController | null>(null);
  const attachedImpact = armed && selected?.attachedImpacts?.[armed];
  const forecast = attachedImpact || selected?.impact;

  useEffect(() => {
    const scope = new AbortController();
    lifetime.current = scope;
    setInteractive(true);
    return () => { scope.abort(); soundManager.stopVoice(); };
  }, []);

  function doAction(action: (signal: AbortSignal) => Promise<void>) {
    const scope = lifetime.current;
    if (locked.current || !scope || scope.signal.aborted) return false;
    locked.current = true;
    setError(undefined);
    setBusy(true);
    void action(scope.signal).catch((failure: unknown) => {
      if (!scope.signal.aborted) setError(errorCode(failure));
    }).finally(() => {
      locked.current = false;
      if (!scope.signal.aborted) setBusy(false);
    });
    return true;
  }

  function start(token?: string) {
    soundManager.unlock();
    return doAction(async (signal) => {
      const match = await api<StartMatchResult>("matches", {
        ...jsonPost({ scenarioId: scenario.id, locale, ruleset, turnstileToken: token }), signal,
      });
      if (signal.aborted) return;
      const url = new URL(window.location.href);
      url.searchParams.set("match", match.matchId);
      window.history.replaceState(null, "", url);
      committed.current = null;
      setJournal([]);
      setSelected(null);
      setDelta(undefined);
      setState({ status: "active", match, thought: null });
      soundManager.playSfx(match.turn.npc.sfxTrigger ?? "zalo_ping");
      soundManager.playVoice(match.introAudioUrl, match.turn.npc.audioUrl);
    });
  }

  function preview(card: Card) {
    if (locked.current || state.status !== "active") return;
    soundManager.unlock();
    soundManager.stopVoice();
    setSelected(card);
    soundManager.playSfx("card");
    soundManager.playVoice(card.audioUrl);
  }

  function toggleEvidence(id: EvidenceId) {
    if (locked.current || state.status !== "active" || !state.match.turn.hearing?.options.some((item) => item.id === id)) return;
    soundManager.unlock();
    soundManager.playSfx("clip");
    setArmed((prior) => prior === id ? undefined : id);
  }

  function cast(card: Card, target: DOMRectReadOnly) {
    if (state.status !== "active") return false;
    const { matchId, turn, stats } = state.match;
    const key = `${matchId}:${turn.turnIndex}`;
    if (committed.current === key || !turn.cards.some(({ id }) => id === card.id)) return false;
    return doAction(async (signal) => {
      fx.cast(target, card.style);
      soundManager.stopVoice();
      soundManager.playSfx("cast");
      const result = await api<PlayCardResult>(`matches/${matchId}/turn`, {
        ...jsonPost({ cardId: card.id, turnIndex: turn.turnIndex, locale, evidenceId: armed }), signal,
      });
      if (signal.aborted) return;

      committed.current = key;
      const next = result.stats;
      const change = statChange(stats, next);
      setDelta(change);
      setJournal((entries) => [...entries, { index: turn.turnIndex, title: card.shortTitle, stats: change, evidenceId: armed }]);
      setSelected(null);
      setArmed(undefined);
      if (armed) {
        fx.file(target);
        soundManager.playSfx("file");
      }
      if (result.status === "completed") {
        setState({ status: "completed", result });
      } else {
        setState({ status: "active", match: { ...state.match, stats: next, turn: result.turn }, thought: null });
        if (result.turn.hearing && turn.turnIndex === 0) {
          fx.file();
          soundManager.playSfx("hearing");
        } else if (!armed) {
          soundManager.playSfx(result.turn.readStyle && turn.turnIndex === 0
            ? "pressure"
            : result.turn.npc.sfxTrigger ?? (card.style === "tactical" ? "success" : "fail"));
        }
        soundManager.playVoice(result.turn.npc.audioUrl);
      }
    });
  }

  function toggleXray() {
    if (state.status !== "active" || locked.current) return;
    if (state.thought !== null) {
      setState({ ...state, thought: null });
      return;
    }
    soundManager.unlock();
    doAction(async (signal) => {
      const { matchId, turn } = state.match;
      const data = await api<{ xrayThought: string }>(`matches/${matchId}/xray`, {
        ...jsonPost({ turnIndex: turn.turnIndex, locale }), signal,
      });
      if (signal.aborted) return;
      setState({ ...state, thought: data.xrayThought });
      soundManager.playSfx("xray");
      fx.xray();
    });
  }

  return {
    state, selected, journal, delta, busy, interactive, error, start, preview, cast, toggleXray, armed, toggleEvidence,
    forecast, risk: attachedImpact ? impactRisk(attachedImpact) : selected?.risk,
  };
}
