"use client";

import { getLanguage } from "@/lib/languages";
import { prefsStore } from "@/lib/storage/prefs";
import { clearUnavailable, markUnavailable } from "./unavailable";
import { getVoiceFor, isSpeechSupported, usableVoices, voiceStore } from "./voices";

/**
 * The single global playback controller (CLAUDE.md §8.3). One job speaks at a time; every play
 * cancels first; pause = cancel + remember the item (resume restarts it); start only from user
 * gestures (callers are click/key handlers); events from superseded utterances are ignored.
 */

export type Highlight = { line: number; word: number | null } | null;
export type Item = { text: string; lang: string; gapAfterMs?: number; highlight?: Highlight };
export type Job = { id: string; label: string; items: Item[] };
export type Status = "idle" | "starting" | "speaking" | "paused" | "error";
export type AudioState = {
  status: Status;
  jobId: string | null;
  label: string;
  index: number;
  highlight: Highlight;
  message: string | null;
};

const IDLE: AudioState = {
  status: "idle",
  jobId: null,
  label: "",
  index: 0,
  highlight: null,
  message: null,
};
const FATAL = new Set([
  "language-unavailable",
  "voice-unavailable",
  "synthesis-unavailable",
  "synthesis-failed",
]);
export const START_TIMEOUT_MS = 4000;

let state: AudioState = IDLE;
let job: Job | null = null;
let generation = 0;
let rate = 1;
let gapTimer: number | undefined;
let startTimer: number | undefined;
// Chrome garbage-collects an utterance nothing references, and its events then never fire.
const live: { u: SpeechSynthesisUtterance | null } = { u: null };
const listeners = new Set<() => void>();
type Notice = { kind: "unavailable" | "not-allowed"; lang: string };
const noticeListeners = new Set<(n: Notice) => void>();

function set(patch: Partial<AudioState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function clearTimers() {
  window.clearTimeout(gapTimer);
  window.clearTimeout(startTimer);
}

function fail(lang: string, kind: Notice["kind"]) {
  clearTimers();
  live.u = null;
  generation++;
  window.speechSynthesis.cancel();
  if (kind === "unavailable") markUnavailable(lang);
  job = null;
  set({ ...IDLE, status: kind === "unavailable" ? "error" : "idle", message: kind });
  noticeListeners.forEach((l) => l({ kind, lang }));
}

function speakItem(index: number) {
  if (!job) return;
  const item = job.items[index];
  if (!item) {
    job = null;
    set(IDLE);
    return;
  }
  const gen = ++generation;
  const tags = getLanguage(item.lang)?.ttsTags ?? [item.lang];
  const voice = getVoiceFor(
    tags,
    usableVoices(voiceStore.get().voices, prefsStore.get().onlineVoices),
  );
  // Never let the browser choose: its default may be another language or an online voice.
  if (!voice) return audio.stop();
  const u = new SpeechSynthesisUtterance(item.text);
  u.lang = voice.lang;
  u.voice = voice;
  u.rate = rate;
  u.pitch = 1;
  let boundarySeen = false;
  let started = false;
  u.onstart = () => {
    if (gen !== generation) return;
    started = true;
    window.clearTimeout(startTimer);
    clearUnavailable(item.lang);
    set({ status: "speaking", index, highlight: item.highlight ?? null });
  };
  u.onboundary = (e) => {
    if (gen !== generation || e.name !== "word" || item.highlight?.word != null || !item.highlight)
      return;
    boundarySeen = true;
    const word = item.text.slice(0, e.charIndex).split(/\s+/u).filter(Boolean).length;
    set({ highlight: { line: item.highlight.line, word } });
  };
  u.onend = () => {
    if (gen !== generation) return;
    // Some engines list voices but cannot speak: they fire `end` at once, never `start`.
    if (!started) return fail(item.lang, "unavailable");
    if (boundarySeen) set({ highlight: item.highlight ?? null });
    gapTimer = window.setTimeout(
      () => gen === generation && speakItem(index + 1),
      item.gapAfterMs ?? 0,
    );
  };
  u.onerror = (e) => {
    if (gen !== generation || e.error === "interrupted" || e.error === "canceled") return;
    if (e.error === "not-allowed") return fail(item.lang, "not-allowed");
    if (FATAL.has(e.error)) return fail(item.lang, "unavailable");
    job = null;
    set({ ...IDLE, status: "error", message: e.error });
  };
  window.speechSynthesis.cancel();
  set({
    status: state.status === "speaking" ? "speaking" : "starting",
    index,
    highlight: item.highlight ?? null,
  });
  window.clearTimeout(startTimer);
  // No `start` within 4 s means the voice cannot actually speak. Checked for every item, because
  // "Read all" changes voice between the couplet and the meaning.
  startTimer = window.setTimeout(
    () => gen === generation && !started && fail(item.lang, "unavailable"),
    START_TIMEOUT_MS,
  );
  live.u = u;
  window.speechSynthesis.speak(u);
}

export const audio = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  get: () => state,
  getServer: () => IDLE,
  onNotice(listener: (n: Notice) => void) {
    noticeListeners.add(listener);
    return () => void noticeListeners.delete(listener);
  },
  play(next: Job) {
    if (!isSpeechSupported() || next.items.length === 0) return;
    clearTimers();
    job = next;
    set({ ...IDLE, status: "starting", jobId: next.id, label: next.label });
    speakItem(0);
  },
  pause() {
    if (state.status !== "speaking" && state.status !== "starting") return;
    clearTimers();
    generation++;
    window.speechSynthesis.cancel();
    set({ status: "paused" });
  },
  resume() {
    if (state.status !== "paused" || !job) return;
    set({ status: "starting" });
    speakItem(state.index);
  },
  stop() {
    if (!isSpeechSupported()) return;
    clearTimers();
    generation++;
    job = null;
    window.speechSynthesis.cancel();
    set(IDLE);
  },
  setRate(r: number) {
    rate = r;
  },
};

if (typeof window !== "undefined") {
  // Stop on page hide and when the tab goes to the background (CLAUDE.md §8.3).
  window.addEventListener("pagehide", () => audio.stop());
  document.addEventListener(
    "visibilitychange",
    () => document.visibilityState === "hidden" && audio.stop(),
  );
}
