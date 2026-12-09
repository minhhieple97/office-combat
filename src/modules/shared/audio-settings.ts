import { audioModes, type AudioMode } from "@/types/audio.types";

const storageKey = "arena-audio-mode";
const changeEvent = "arena-audio-mode-change";
export const defaultMode: AudioMode = "muted";

export function subscribeAudioMode(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

export function readAudioMode(): AudioMode {
  try {
    const value = window.localStorage.getItem(storageKey);
    return audioModes.find((mode) => mode === value) ?? defaultMode;
  } catch {
    return defaultMode;
  }
}

export function saveAudioMode(mode: AudioMode) {
  window.localStorage.setItem(storageKey, mode);
  window.dispatchEvent(new Event(changeEvent));
}
