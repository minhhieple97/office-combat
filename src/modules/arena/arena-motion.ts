import { useSyncExternalStore } from "react";
import { readAudioMode, subscribeAudioMode } from "@/modules/shared/audio-settings";

export type ArenaMotion = "full" | "gentle" | "reduced";

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribe(change: () => void) {
  const preference = window.matchMedia(motionQuery);
  const unsubscribe = subscribeAudioMode(change);
  preference.addEventListener("change", change);
  return () => {
    preference.removeEventListener("change", change);
    unsubscribe();
  };
}

function readMotion(): ArenaMotion {
  if (window.matchMedia(motionQuery).matches) return "reduced";
  return readAudioMode() === "muted" ? "gentle" : "full";
}

export function useArenaMotion() {
  return useSyncExternalStore(subscribe, readMotion, () => "gentle" as const);
}
