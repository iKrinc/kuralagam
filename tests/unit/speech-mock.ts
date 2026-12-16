// A scriptable speechSynthesis mock shared by unit tests (jsdom has no speech engine).
export type MockVoice = {
  lang: string;
  name: string;
  localService: boolean;
  default: boolean;
  voiceURI: string;
};
type Behaviour = "speak" | { error: string } | "silent" | "end-only";

export class MockUtterance {
  lang = "";
  voice: MockVoice | null = null;
  rate = 1;
  pitch = 1;
  onstart: ((e: unknown) => void) | null = null;
  onend: ((e: unknown) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onboundary: ((e: unknown) => void) | null = null;
  constructor(public text: string) {}
}

export function installSpeechMock(
  voices: MockVoice[],
  behaviour: (u: MockUtterance) => Behaviour = () => "speak",
) {
  const spoken: MockUtterance[] = [];
  const calls: string[] = [];
  const target = new EventTarget();
  let list = voices;
  const synth = {
    getVoices: () => list,
    speak: (u: MockUtterance) => {
      calls.push("speak");
      spoken.push(u);
      const b = behaviour(u);
      queueMicrotask(() => {
        if (b === "silent") return;
        if (typeof b === "object") return u.onerror?.({ error: b.error });
        if (b === "end-only") return u.onend?.({});
        u.onstart?.({});
        u.onend?.({});
      });
    },
    cancel: () => calls.push("cancel"),
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    value: MockUtterance,
    configurable: true,
  });
  return {
    spoken,
    calls,
    setVoices(next: MockVoice[]) {
      list = next;
      target.dispatchEvent(new Event("voiceschanged"));
    },
  };
}

export function removeSpeech() {
  // @ts-expect-error -- deleting test-installed globals
  delete window.speechSynthesis;
  // @ts-expect-error -- deleting test-installed globals
  delete window.SpeechSynthesisUtterance;
}

export const voice = (lang: string, name = `${lang} voice`, localService = true): MockVoice => ({
  lang,
  name,
  localService,
  default: false,
  voiceURI: name,
});
