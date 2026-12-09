"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { audioModes, type AudioMode } from "@/types/audio.types";

const storageKey = "arena-audio-mode";
const changeEvent = "arena-audio-mode-change";
const defaultMode = "muted";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

function storedMode(): AudioMode {
  const value = window.localStorage.getItem(storageKey);
  return audioModes.find((mode) => mode === value) ?? defaultMode;
}

export function AudioStealthToggle() {
  const t = useTranslations("Controls");
  const mode = useSyncExternalStore(subscribe, storedMode, (): AudioMode => defaultMode);

  function cycle() {
    const next = audioModes[(audioModes.indexOf(mode) + 1) % audioModes.length] ?? defaultMode;
    window.localStorage.setItem(storageKey, next);
    window.dispatchEvent(new Event(changeEvent));
  }

  return <Button type="button" variant="outline" onClick={cycle}>{t(mode)}</Button>;
}
