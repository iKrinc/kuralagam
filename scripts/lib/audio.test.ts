import { muxOggOpus, oggCrc } from "./ogg";
import { approved, DecisionSchema, ReviewSchema } from "./audio-data";
import { alignChapter, pickCouplets, speechSegments, type Segment } from "./segments";

describe("speech segmentation", () => {
  it("splits on silences of at least minSilence", () => {
    const w = 0.05;
    const loud = Array(40).fill(0.2); // 2 s
    const quiet = Array(16).fill(0.001); // 0.8 s
    const segs = speechSegments([...quiet, ...loud, ...quiet, ...loud, ...quiet], w, 0.6);
    expect(segs).toHaveLength(2);
    expect(segs[0]![0]).toBeCloseTo(0.8, 5);
  });
});

describe("couplet picking", () => {
  const kural = (t: number): Segment[] => [
    [t, t + 0.5], // marker
    [t + 1.5, t + 6], // line 1
    [t + 7, t + 12], // line 2
    [t + 13, t + 13.6], // marker
    [t + 14.5, t + 21.5], // after (translation)
  ];
  const intro: Segment[] = [
    [0, 3.5],
    [5, 11],
    [13, 16],
  ];

  it("takes the last 30 long phrases as ten couplets", () => {
    const segs = [
      ...intro,
      ...Array.from({ length: 10 }, (_, i) => kural(20 + i * 26)).flat(),
      [282, 284] as Segment,
    ];
    const r = pickCouplets(segs);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.clips).toHaveLength(10);
      expect(r.clips[0]!.start).toBeCloseTo(21.35, 5);
      expect(r.clips[0]!.end).toBeCloseTo(32.3, 5);
    }
  });

  it("refuses a chapter that does not fit, instead of guessing", () => {
    const r = pickCouplets([...intro, ...kural(20)]);
    expect(r.ok).toBe(false);
  });
});

describe("alignment with the text", () => {
  it("places ten couplets after the intro and up to the outro, with or without a marker", () => {
    const intro: Segment[] = [
      [0, 3],
      [5, 11],
      [13, 19],
      [21, 27],
      [30, 37],
    ];
    const blocks: Segment[] = [];
    let t = 45;
    for (let i = 0; i < 10; i++) {
      blocks.push([t, t + 0.5]); // number
      blocks.push([t + 1.5, t + 6.5], [t + 7.3, t + 12]); // two Tamil lines (~10 s)
      if (i % 3 !== 0) blocks.push([t + 13.5, t + 14]); // marker (sometimes missing)
      blocks.push([t + 15, t + 22]); // after
      t += 26;
    }
    const r = alignChapter([...intro, ...blocks, [t + 1, t + 4]], Array(10).fill(23));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.clips[0]!.start).toBeCloseTo(46.35, 1);
      expect(r.clips[9]!.end).toBeCloseTo(45 + 9 * 26 + 12.3, 1);
    }
  });
});

describe("Ogg Opus muxing", () => {
  it("computes the Ogg CRC of a known vector", () => {
    expect(oggCrc(new TextEncoder().encode("123456789"))).toBe(0x89a1897f);
  });

  it("writes OpusHead, OpusTags and audio pages with granule positions", () => {
    const packets = Array.from({ length: 120 }, () => ({
      data: new Uint8Array(60).fill(7),
      samples: 960,
    }));
    const ogg = muxOggOpus(packets, { comments: ["TITLE=test"] });
    const text = new TextDecoder("latin1").decode(ogg);
    expect(text.startsWith("OggS")).toBe(true);
    expect(text).toContain("OpusHead");
    expect(text).toContain("OpusTags");
    const pages = text.split("OggS").length - 1;
    expect(pages).toBeGreaterThanOrEqual(5); // 2 header pages + ≥ 3 audio pages (≤ 50 packets each)
    // Last page carries the end-of-stream flag and the final granule (preSkip + 120 × 960).
    const idx = text.lastIndexOf("OggS");
    const view = new DataView(ogg.buffer, idx);
    expect(view.getUint8(5) & 0x04).toBe(0x04);
    expect(view.getBigUint64(6, true)).toBe(BigInt(312 + 120 * 960));
  });
});

describe("recitation review data", () => {
  it("ships only kurals marked OK, with the times the listener approved", () => {
    const review = ReviewSchema.parse({
      "12": { status: "ok", start: 40.5, end: 52, at: "2026-12-16T10:00:00Z" },
      "3": { status: "ok", start: 10, end: 21.5, at: "2026-12-16T10:00:00Z" },
      "4": { status: "wrong", start: 30, end: 41, at: "2026-12-16T10:00:00Z" },
    });
    expect(approved(review)).toEqual([
      { n: 3, start: 10, end: 21.5 },
      { n: 12, start: 40.5, end: 52 },
    ]);
  });

  it("rejects decisions that are not a plausible single couplet", () => {
    const at = "2026-12-16T10:00:00Z";
    expect(DecisionSchema.safeParse({ status: "ok", start: 50, end: 40, at }).success).toBe(false);
    expect(DecisionSchema.safeParse({ status: "ok", start: 0, end: 90, at }).success).toBe(false);
    expect(DecisionSchema.safeParse({ status: "maybe", start: 1, end: 9, at }).success).toBe(false);
    expect(DecisionSchema.safeParse({ status: "ok", start: 1, end: 9, at }).success).toBe(true);
  });
});
