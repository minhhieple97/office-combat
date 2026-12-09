"use client";

import { useEffect } from "react";
import { readAudioMode, subscribeAudioMode } from "@/modules/shared/audio-settings";
import { bindSoundUnlock, soundManager } from "./sound-manager";

export function AudioBridge() {
  useEffect(() => {
    const sync = () => soundManager.setMode(readAudioMode());
    sync();
    const unsubscribe = subscribeAudioMode(sync);
    const unbind = bindSoundUnlock();
    return () => { unsubscribe(); unbind(); soundManager.stopVoice(); };
  }, []);
  return null;
}
