"use client";

import type { AudioMode } from "@/types/audio.types";

type Note = {
  from: number; to: number; seconds: number; type: OscillatorType | "noise"; gain: number; delay?: number;
};

const stamp = [
  { from: 162, to: 39, seconds: 0.13, type: "triangle", gain: 0.25 },
  { from: 80, to: 31, seconds: 0.14, type: "sine", gain: 0.17, delay: 0.016 },
] as const satisfies readonly Note[];

const sounds = {
  zalo_ping: [
    { from: 840, to: 840, seconds: 0.08, type: "sine", gain: 0.12 },
    { from: 1190, to: 1190, seconds: 0.09, type: "sine", gain: 0.10, delay: 0.055 },
    { from: 840, to: 840, seconds: 0.08, type: "sine", gain: 0.10, delay: 0.16 },
    { from: 1190, to: 1190, seconds: 0.12, type: "sine", gain: 0.085, delay: 0.215 },
  ],
  traxanh_chime: [
    { from: 610, to: 605, seconds: 0.18, type: "sine", gain: 0.14 },
    { from: 915, to: 912, seconds: 0.19, type: "sine", gain: 0.10, delay: 0.06 },
  ],
  boss_slam: [
    { from: 125, to: 37, seconds: 0.16, type: "triangle", gain: 0.28 },
    { from: 3850, to: 770, seconds: 0.36, type: "noise", gain: 0.20, delay: 0.045 },
    { from: 820, to: 1320, seconds: 0.24, type: "sine", gain: 0.028, delay: 0.085 },
  ],
  pressure: [
    { from: 311, to: 290, seconds: 0.13, type: "sawtooth", gain: 0.065 },
    { from: 235, to: 148, seconds: 0.25, type: "sawtooth", gain: 0.055, delay: 0.12 },
  ],
  card: [{ from: 410, to: 180, seconds: 0.085, type: "triangle", gain: 0.065 }],
  clip: [
    { from: 4400, to: 1700, seconds: 0.045, type: "noise", gain: 0.21 },
    { from: 930, to: 280, seconds: 0.058, type: "triangle", gain: 0.12, delay: 0.027 },
  ],
  hearing: [
    { from: 172, to: 48, seconds: 0.18, type: "triangle", gain: 0.21 },
    { from: 790, to: 310, seconds: 0.10, type: "square", gain: 0.043, delay: 0.06 },
  ],
  twist: [
    { from: 480, to: 220, seconds: 0.12, type: "triangle", gain: 0.12 },
    { from: 170, to: 610, seconds: 0.15, type: "triangle", gain: 0.12, delay: 0.09 },
    { from: 720, to: 690, seconds: 0.15, type: "sine", gain: 0.065, delay: 0.17 },
  ],
  loadout: [
    { from: 640, to: 570, seconds: 0.08, type: "triangle", gain: 0.08 },
    { from: 860, to: 1020, seconds: 0.14, type: "sine", gain: 0.10, delay: 0.05 },
  ],
  file: [
    { from: 210, to: 53, seconds: 0.10, type: "triangle", gain: 0.23 },
    { from: 1420, to: 420, seconds: 0.08, type: "triangle", gain: 0.10, delay: 0.035 },
  ],
  cast: [{ from: 145, to: 580, seconds: 0.14, type: "triangle", gain: 0.10 }],
  success: [
    { from: 523, to: 523, seconds: 0.18, type: "sine", gain: 0.11 },
    { from: 659, to: 659, seconds: 0.18, type: "sine", gain: 0.11, delay: 0.065 },
    { from: 784, to: 784, seconds: 0.20, type: "sine", gain: 0.11, delay: 0.13 },
  ],
  fail: [
    { from: 285, to: 260, seconds: 0.12, type: "sawtooth", gain: 0.065 },
    { from: 220, to: 94, seconds: 0.29, type: "sawtooth", gain: 0.06, delay: 0.11 },
  ],
  xray: [
    { from: 380, to: 1650, seconds: 0.21, type: "triangle", gain: 0.085 },
    { from: 1030, to: 1029, seconds: 0.10, type: "sine", gain: 0.10, delay: 0.20 },
  ],
  stamp,
  stamp_win: [
    ...stamp,
    { from: 5300, to: 1400, seconds: 0.22, type: "noise", gain: 0.21, delay: 0.07 },
    { from: 660, to: 664, seconds: 0.14, type: "triangle", gain: 0.10, delay: 0.16 },
    { from: 1046, to: 1050, seconds: 0.21, type: "sine", gain: 0.11, delay: 0.225 },
  ],
  copy: [{ from: 710, to: 810, seconds: 0.10, type: "sine", gain: 0.09 }],
} as const satisfies Record<string, readonly Note[]>;

export type SoundCue = keyof typeof sounds;
type VoiceUrl = string | null | undefined;

const silentWav = "data:audio/wav;base64,UklGRiUAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQEAAACA";

function canPlayVoice(voice: HTMLAudioElement, url: string) {
  const media = new URL(url, window.location.href);
  const key = media.pathname === "/media/voice" ? media.searchParams.get("key") : media.pathname;
  return !key || !/\.(?:opus|ogg)$/i.test(key) || Boolean(voice.canPlayType('audio/ogg; codecs="opus"'));
}

function waitForVoice(voice: HTMLAudioElement, url: string, signal: AbortSignal) {
  return new Promise<"done" | "blocked">((resolve) => {
    const onEnd = () => { if (voice.ended) finish("done"); };
    const onError = () => { if (voice.error) finish("done"); };
    const onAbort = () => finish("done");
    function finish(result: "done" | "blocked") {
      voice.removeEventListener("ended", onEnd);
      voice.removeEventListener("error", onError);
      signal.removeEventListener("abort", onAbort);
      resolve(result);
    }
    voice.addEventListener("ended", onEnd);
    voice.addEventListener("error", onError);
    signal.addEventListener("abort", onAbort);
    voice.src = url;
    void voice.play().catch((error: unknown) => {
      finish(error instanceof DOMException && error.name === "NotAllowedError" ? "blocked" : "done");
    });
  });
}

class SoundManager {
  private context: AudioContext | undefined;
  private voice: HTMLAudioElement | undefined;
  private sequence: AbortController | undefined;
  private pendingVoice: VoiceUrl[] | undefined;
  private mode: AudioMode = "muted";
  private noise: AudioBuffer | undefined;
  private readonly active = new Set<AudioScheduledSourceNode>();

  setMode(mode: AudioMode) {
    this.mode = mode;
    if (mode !== "full") this.stopVoice();
    if (mode === "muted") {
      for (const source of this.active) source.stop();
      this.active.clear();
    }
  }

  unlock() {
    if (typeof window === "undefined") return;
    const Context = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Context) {
      try {
        if (!this.context || this.context.state === "closed") this.context = new Context();
        if (this.context.state !== "running") void this.context.resume().catch(() => {});
      } catch {
        // Some embedded browsers disable Web Audio even after a gesture.
      }
    }
    if (!this.voice) {
      const voice = new Audio();
      this.voice = voice;
      if (!this.pendingVoice) {
        voice.src = silentWav;
        void voice.play().catch(() => {
          if (this.voice === voice && voice.getAttribute("src") === silentWav) this.voice = undefined;
        });
      }
    }
    if (this.pendingVoice) void this.playVoice(...this.pendingVoice);
  }

  playSfx(cue: string | null) {
    if (this.mode === "muted" || this.context?.state !== "running" || !cue || !Object.hasOwn(sounds, cue)) return;
    for (const note of sounds[cue as SoundCue]) this.playNote(this.context, note);
  }

  private playNote(context: AudioContext, note: Note) {
    const start = context.currentTime + (note.delay ?? 0);
    const end = start + note.seconds;
    const volume = context.createGain();
    const { source, filter, frequency } = this.createSource(context, note.type);
    frequency.setValueAtTime(note.from, start);
    frequency.exponentialRampToValueAtTime(note.to, end);
    volume.gain.setValueAtTime(0.001, start);
    volume.gain.exponentialRampToValueAtTime(note.gain, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.001, end);
    (filter ?? source).connect(volume).connect(context.destination);
    this.active.add(source);
    source.onended = () => {
      source.disconnect();
      filter?.disconnect();
      volume.disconnect();
      this.active.delete(source);
    };
    source.start(start);
    source.stop(end);
  }

  private createSource(context: AudioContext, type: Note["type"]) {
    if (type === "noise") {
      if (!this.noise) {
        this.noise = context.createBuffer(1, Math.ceil(context.sampleRate * .4), context.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      source.buffer = this.noise;
      source.connect(filter);
      return { source, filter, frequency: filter.frequency };
    }

    const source = context.createOscillator();
    source.type = type;
    return { source, frequency: source.frequency };
  }

  async playVoice(...urls: VoiceUrl[]) {
    if (this.mode !== "full") return;
    this.stopVoice();
    const voice = this.voice;
    if (!voice) {
      this.pendingVoice = urls;
      return;
    }
    const sequence = new AbortController();
    this.sequence = sequence;
    for (const [index, url] of urls.entries()) {
      if (sequence.signal.aborted) return;
      if (!url || !canPlayVoice(voice, url)) continue;
      const result = await waitForVoice(voice, url, sequence.signal);
      if (result === "blocked" && !sequence.signal.aborted) {
        this.pendingVoice = urls.slice(index);
        break;
      }
    }
    if (this.sequence === sequence) this.sequence = undefined;
  }

  stopVoice() {
    this.pendingVoice = undefined;
    this.sequence?.abort();
    this.sequence = undefined;
    if (!this.voice) return;
    this.voice.pause();
    // Keep the primed element for Safari. Clearing src releases the old media request.
    if (this.voice.hasAttribute("src") && this.voice.getAttribute("src") !== silentWav) {
      this.voice.removeAttribute("src");
      this.voice.load();
    }
  }
}

export const soundManager = new SoundManager();

export function bindSoundUnlock() {
  const unlock = (event: Event) => {
    if (!event.isTrusted) return;
    if (event instanceof PointerEvent && event.type === "pointerdown" && event.pointerType !== "mouse") return;
    soundManager.unlock();
  };
  const events = ["pointerdown", "pointerup", "click", "keydown"];
  for (const event of events) window.addEventListener(event, unlock, true);
  return () => {
    for (const event of events) window.removeEventListener(event, unlock, true);
  };
}
