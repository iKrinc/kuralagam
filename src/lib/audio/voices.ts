"use client";

/**
 * Speech capability and voice discovery (CLAUDE.md §8.2). Voices arrive asynchronously and can keep
 * arriving, so this is an external store that re-evaluates on every `voiceschanged`.
 */

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

const LEGACY: Record<string, string> = { iw: "he", in: "id", ji: "yi", jw: "jv", tl: "fil" };

/** Lower-case, `_` → `-`, legacy primary subtags mapped to current ones. */
export function normaliseTag(tag: string): string {
  const parts = tag.trim().replace(/_/gu, "-").toLowerCase().split("-");
  parts[0] = LEGACY[parts[0]!] ?? parts[0]!;
  return parts.join("-");
}

const primary = (tag: string) => normaliseTag(tag).split("-")[0]!;

type VoiceLike = Pick<
  SpeechSynthesisVoice,
  "lang" | "name" | "localService" | "default" | "voiceURI"
>;

function rank(v: VoiceLike): number {
  let score = 0;
  if (v.localService) score += 4;
  if (/natural|neural|premium|enhanced/iu.test(v.name)) score += 2;
  if (v.default) score += 1;
  return score;
}

/**
 * Strict match only (no cross-language approximations). On-device voices always win over online
 * ones; within each, exact tag first, then same primary subtag, preferring neural/"Natural" voices,
 * then the default flag; ties keep a stable order.
 */
export function getVoiceFor<T extends VoiceLike>(
  tags: readonly string[],
  voices: readonly T[],
): T | null {
  const sorted = [...voices].sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name));
  const primaries = new Set(tags.map(primary));
  for (const local of [true, false]) {
    const pool = sorted.filter((v) => v.localService === local);
    for (const tag of tags) {
      const want = normaliseTag(tag);
      const exact = pool.find((v) => normaliseTag(v.lang) === want);
      if (exact) return exact;
    }
    const related = pool.find((v) => primaries.has(primary(v.lang)));
    if (related) return related;
  }
  return null;
}

/**
 * Online voices send the text to the browser maker's servers, so they count only after the reader
 * has allowed them in the menu (PRIVACY.md); by default only on-device voices are used.
 */
export function usableVoices<T extends VoiceLike>(voices: readonly T[], allowOnline: boolean): T[] {
  return voices.filter((v) => allowOnline || v.localService);
}

type Snapshot = { ready: boolean; voices: SpeechSynthesisVoice[] };
const EMPTY: Snapshot = { ready: false, voices: [] };
let snapshot: Snapshot = EMPTY;
let started = false;
const listeners = new Set<() => void>();

function refresh(markReady: boolean) {
  const voices = window.speechSynthesis.getVoices();
  snapshot = { ready: snapshot.ready || markReady || voices.length > 0, voices };
  listeners.forEach((l) => l());
}

function start(timeoutMs: number) {
  if (started || !isSpeechSupported()) return;
  started = true;
  refresh(false);
  window.speechSynthesis.addEventListener("voiceschanged", () => refresh(true));
  // Some browsers never fire voiceschanged (or return an empty list): stop waiting after the timeout.
  window.setTimeout(() => refresh(true), timeoutMs);
}

export const voiceStore = {
  subscribe(listener: () => void) {
    start(2500);
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: (): Snapshot => snapshot,
  getServer: (): Snapshot => EMPTY,
};

/** Resolves when voices are known (non-empty list, `voiceschanged`, or timeout). Keeps listening afterwards. */
export function whenVoicesReady(timeoutMs = 2500): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSupported()) return Promise.resolve([]);
  start(timeoutMs);
  if (snapshot.ready) return Promise.resolve(snapshot.voices);
  return new Promise((resolve) => {
    const unsubscribe = voiceStore.subscribe(() => {
      if (!snapshot.ready) return;
      unsubscribe();
      resolve(snapshot.voices);
    });
  });
}

/** Test hook: forget discovered state. */
export function resetVoicesForTests(): void {
  snapshot = EMPTY;
  started = false;
  listeners.clear();
}
