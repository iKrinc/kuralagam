"use client";

import { useSyncExternalStore } from "react";
import { getLanguage } from "@/lib/languages";
import { usePrefs } from "@/lib/storage/prefs";
import { audio, type AudioState } from "./controller";
import { isMarkedUnavailable, unavailableStore } from "./unavailable";
import { getVoiceFor, isSpeechSupported, usableVoices, voiceStore } from "./voices";

export type AudioSupport = "unknown" | "available" | "unavailable";

/** Pure decision, exported for tests. */
export function decideSupport(
  supported: boolean,
  ready: boolean,
  hasVoice: boolean,
  markedUnavailable: boolean,
): AudioSupport {
  if (!supported || markedUnavailable) return "unavailable";
  if (hasVoice) return "available";
  return ready ? "unavailable" : "unknown";
}

const noop = () => () => undefined;

/**
 * Whether audio controls for a language should exist (CLAUDE.md §8.2). "unavailable" and "unknown"
 * both mean: render nothing. Re-evaluates when voices arrive or a voice fails on first use.
 */
export function useAudioSupport(lang: string): AudioSupport {
  const voices = useSyncExternalStore(voiceStore.subscribe, voiceStore.get, voiceStore.getServer);
  useSyncExternalStore(unavailableStore.subscribe, unavailableStore.get, () => ({}));
  const { onlineVoices } = usePrefs();
  const supported = useSyncExternalStore(noop, isSpeechSupported, () => false);
  if (!supported) return "unavailable";
  const tags = getLanguage(lang)?.ttsTags ?? [lang];
  return decideSupport(
    supported,
    voices.ready,
    getVoiceFor(tags, usableVoices(voices.voices, onlineVoices)) !== null,
    isMarkedUnavailable(lang),
  );
}

export function useAudioState(): AudioState {
  return useSyncExternalStore(audio.subscribe, audio.get, audio.getServer);
}
