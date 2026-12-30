"use client";

import { getLanguage } from "@/lib/languages";
import { prefsStore } from "@/lib/storage/prefs";
import { playableClips } from "./recitation";
import { isMarkedUnavailable } from "./unavailable";
import { getVoiceFor, isSpeechSupported, usableVoices, whenVoicesReady } from "./voices";

export type EchoSources = { tts: boolean; clips: Set<number> };

/** What Echo can sound with on this device: a Tamil speech voice, and which kurals have a clip. */
export async function echoSources(): Promise<EchoSources> {
  const [voices, clips] = await Promise.all([
    isSpeechSupported() ? whenVoicesReady() : Promise.resolve([]),
    playableClips(),
  ]);
  const tags = getLanguage("ta")?.ttsTags ?? ["ta"];
  const usable = usableVoices(voices, prefsStore.get().onlineVoices);
  const tts = !isMarkedUnavailable("ta") && getVoiceFor(tags, usable) !== null;
  return { tts, clips };
}

/** A human clip is preferred; otherwise the device voice; otherwise Echo is not offered. */
export function echoVoiceFor(n: number, s: EchoSources): "clip" | "tts" | null {
  if (s.clips.has(n)) return "clip";
  return s.tts ? "tts" : null;
}
