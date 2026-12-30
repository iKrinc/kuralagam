import { decideSupport } from "@/lib/audio/hooks";
import { chunkText, prepareForSpeech } from "@/lib/audio/text";
import { getVoiceFor, normaliseTag, usableVoices } from "@/lib/audio/voices";
import { installSpeechMock, removeSpeech, voice } from "./speech-mock";

describe("voice matching (strict, CLAUDE.md §8.2)", () => {
  it("normalises tags and legacy codes", () => {
    expect(normaliseTag("TA_in")).toBe("ta-in");
    expect(normaliseTag("iw-IL")).toBe("he-il");
    expect(normaliseTag("in")).toBe("id");
    expect(normaliseTag("tl")).toBe("fil");
  });

  it("matches exact tag, then primary subtag, never another language", () => {
    const voices = [voice("hi-IN"), voice("ta-LK", "Tamil LK"), voice("en-US")];
    expect(getVoiceFor(["ta-IN", "ta"], voices)?.name).toBe("Tamil LK");
    expect(getVoiceFor(["mr-IN", "mr"], voices)).toBeNull();
  });

  it("prefers local, then neural, voices with a stable order", () => {
    const voices = [
      voice("ta-IN", "B remote", false),
      voice("ta-IN", "A local"),
      voice("ta-IN", "Natural Tamil", true),
    ];
    expect(getVoiceFor(["ta-IN"], voices)?.name).toBe("Natural Tamil");
  });
});

describe("online voices send the text away, so they need consent", () => {
  const online = voice("ta-IN", "Online Tamil", false);

  it("ignores them until the reader allows them", () => {
    expect(usableVoices([online], false)).toEqual([]);
    expect(usableVoices([online], true)).toEqual([online]);
  });

  it("prefers an on-device voice of another region over an exact online match", () => {
    expect(getVoiceFor(["ta-IN", "ta"], [online, voice("ta-LK", "Local LK")])?.name).toBe(
      "Local LK",
    );
  });
});

describe("support decision", () => {
  it("renders nothing until known, and nothing when unavailable", () => {
    expect(decideSupport(false, true, true, false)).toBe("unavailable");
    expect(decideSupport(true, false, false, false)).toBe("unknown");
    expect(decideSupport(true, true, false, false)).toBe("unavailable");
    expect(decideSupport(true, true, true, true)).toBe("unavailable");
    expect(decideSupport(true, false, true, false)).toBe("available");
  });
});

describe("chunking", () => {
  it("keeps chunks under 160 characters at sentence boundaries", () => {
    const text = Array.from(
      { length: 8 },
      (_, i) => `Sentence number ${i} is moderately long and ends here.`,
    ).join(" ");
    const chunks = chunkText(text, "en");
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(160);
    expect(chunks.join(" ")).toBe(prepareForSpeech(text));
  });

  it("splits languages without spaces (Japanese)", () => {
    const chunks = chunkText("学問を修めた者は知恵を得る。".repeat(20), "ja");
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(160);
  });

  it("strips markup and decorative symbols", () => {
    expect(prepareForSpeech("<b>அகர</b> ★ முதல  ")).toBe("அகர முதல");
  });
});

describe("playback controller with mocked speechSynthesis", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });
  afterEach(() => removeSpeech());

  async function load() {
    const voices = await import("@/lib/audio/voices");
    voices.resetVoicesForTests();
    const { audio } = await import("@/lib/audio/controller");
    const { jobs } = await import("@/lib/audio/jobs");
    const unavailable = await import("@/lib/audio/unavailable");
    await voices.whenVoicesReady(10);
    return { audio, jobs, unavailable };
  }
  const kural = {
    n: 1,
    ch: 1,
    l1: "அகர முதல எழுத்தெல்லாம் ஆதி",
    l2: "பகவன் முதற்றே உலகு.",
    tr1: "a",
    tr2: "b",
  };
  const flush = () => new Promise((r) => setTimeout(r, 900));

  it("(a) speaks both lines with the Tamil voice and lang, cancelling before each speak", async () => {
    const mock = installSpeechMock([voice("ta-IN", "Tamil")]);
    const { audio, jobs } = await load();
    audio.play(jobs.kural(kural));
    await flush();
    expect(mock.spoken.map((u) => u.text)).toEqual([
      "அகர முதல எழுத்தெல்லாம் ஆதி",
      "பகவன் முதற்றே உலகு.",
    ]);
    expect(mock.spoken.every((u) => u.lang === "ta-IN" && u.voice?.name === "Tamil")).toBe(true);
    expect(mock.calls.slice(0, 2)).toEqual(["cancel", "speak"]);
    expect(audio.get().status).toBe("idle");
  });

  it("(a) chains long meanings in chunks", async () => {
    const mock = installSpeechMock([voice("en-US")]);
    const { audio, jobs } = await load();
    const text = "This is a fairly long sentence about virtue and its fruit. ".repeat(6).trim();
    audio.play(jobs.meaning(1, text, "en"));
    await flush();
    expect(mock.spoken.length).toBeGreaterThan(1);
    expect(mock.spoken.every((u) => u.text.length <= 160 && u.lang.startsWith("en"))).toBe(true);
  });

  it("(c) language-unavailable error marks the language and notifies once", async () => {
    installSpeechMock([voice("ta-IN")], () => ({ error: "language-unavailable" }));
    const { audio, jobs, unavailable } = await load();
    const notices: string[] = [];
    audio.onNotice((n) => notices.push(`${n.kind}:${n.lang}`));
    audio.play(jobs.kural(kural));
    await flush();
    expect(unavailable.isMarkedUnavailable("ta")).toBe(true);
    expect(notices).toEqual(["unavailable:ta"]);
  });

  it("(c) a voice that ends without ever starting is marked unavailable", async () => {
    installSpeechMock([voice("en-US")], () => "end-only");
    const { audio, jobs, unavailable } = await load();
    const notices: string[] = [];
    audio.onNotice((n) => notices.push(`${n.kind}:${n.lang}`));
    audio.play(jobs.meaning(1, "Virtue first.", "en"));
    await flush();
    expect(unavailable.isMarkedUnavailable("en")).toBe(true);
    expect(notices).toEqual(["unavailable:en"]);
  });

  it("gives up when a later voice never starts (Read all: couplet, then meaning)", async () => {
    installSpeechMock([voice("ta-IN"), voice("en-US")], (u) =>
      u.lang === "en-US" ? "silent" : "speak",
    );
    const { audio, jobs, unavailable } = await load();
    vi.useFakeTimers();
    audio.play(jobs.all(kural, { text: "Virtue first.", lang: "en" }));
    await vi.advanceTimersByTimeAsync(6000);
    vi.useRealTimers();
    expect(audio.get().status).toBe("error");
    expect(unavailable.isMarkedUnavailable("en")).toBe(true);
    expect(unavailable.isMarkedUnavailable("ta")).toBe(false);
  });

  it("(c) not-allowed asks to tap again without hiding controls", async () => {
    installSpeechMock([voice("ta-IN")], () => ({ error: "not-allowed" }));
    const { audio, jobs, unavailable } = await load();
    const notices: string[] = [];
    audio.onNotice((n) => notices.push(n.kind));
    audio.play(jobs.kural(kural));
    await flush();
    expect(notices).toEqual(["not-allowed"]);
    expect(unavailable.isMarkedUnavailable("ta")).toBe(false);
  });

  it("pause is cancel + remember; resume restarts the same item", async () => {
    const mock = installSpeechMock([voice("ta-IN")], () => "silent");
    const { audio, jobs } = await load();
    audio.play(jobs.words(kural));
    audio.pause();
    expect(audio.get().status).toBe("paused");
    const before = mock.spoken.length;
    audio.resume();
    expect(mock.spoken.at(-1)?.text).toBe(mock.spoken[before - 1]?.text);
    audio.stop();
  });

  it("(e) without speechSynthesis, play is a no-op and nothing throws", async () => {
    removeSpeech();
    const { audio } = await import("@/lib/audio/controller");
    expect(() =>
      audio.play({ id: "x", label: "x", items: [{ text: "a", lang: "ta" }] }),
    ).not.toThrow();
    expect(audio.get().status).toBe("idle");
  });
});
