// Minimal Ogg Opus muxer (RFC 7845) for packets produced by WebCodecs' AudioEncoder.
// Mono, 48 kHz; packets are packed into pages of up to 255 lacing segments.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let r = i << 24;
    for (let j = 0; j < 8; j++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
    t[i] = r >>> 0;
  }
  return t;
})();

/** Ogg's CRC-32 (polynomial 0x04C11DB7, no reflection, initial 0). */
export function oggCrc(bytes: Uint8Array): number {
  let crc = 0;
  for (const b of bytes) crc = ((crc << 8) ^ CRC_TABLE[((crc >>> 24) ^ b) & 0xff]!) >>> 0;
  return crc >>> 0;
}

function page(
  packets: Uint8Array[],
  granule: bigint,
  serial: number,
  sequence: number,
  flags: number,
): Uint8Array {
  const lacing: number[] = [];
  for (const p of packets) {
    let n = p.length;
    while (n >= 255) {
      lacing.push(255);
      n -= 255;
    }
    lacing.push(n);
  }
  const body = packets.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(27 + lacing.length + body);
  const v = new DataView(out.buffer);
  out.set([0x4f, 0x67, 0x67, 0x53]); // "OggS"
  out[4] = 0;
  out[5] = flags;
  v.setBigUint64(6, granule, true);
  v.setUint32(14, serial, true);
  v.setUint32(18, sequence, true);
  v.setUint32(22, 0, true);
  out[26] = lacing.length;
  out.set(lacing, 27);
  let o = 27 + lacing.length;
  for (const p of packets) {
    out.set(p, o);
    o += p.length;
  }
  v.setUint32(22, oggCrc(out), true);
  return out;
}

function opusHead(preSkip: number, inputRate: number): Uint8Array {
  const h = new Uint8Array(19);
  const v = new DataView(h.buffer);
  h.set(new TextEncoder().encode("OpusHead"));
  h[8] = 1; // version
  h[9] = 1; // channels
  v.setUint16(10, preSkip, true);
  v.setUint32(12, inputRate, true);
  v.setInt16(16, 0, true); // output gain
  h[18] = 0; // channel mapping family
  return h;
}

function opusTags(vendor: string, comments: string[]): Uint8Array {
  const enc = new TextEncoder();
  const parts = [
    enc.encode("OpusTags"),
    u32(enc.encode(vendor).length),
    enc.encode(vendor),
    u32(comments.length),
  ];
  for (const c of comments) parts.push(u32(enc.encode(c).length), enc.encode(c));
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

function u32(n: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n, true);
  return b;
}

export type OpusPacket = { data: Uint8Array; samples: number };

/** Mux Opus packets (48 kHz sample counts) into an Ogg Opus file. */
export function muxOggOpus(
  packets: OpusPacket[],
  opts: { preSkip?: number; serial?: number; comments?: string[] } = {},
): Uint8Array {
  const preSkip = opts.preSkip ?? 312;
  const serial = opts.serial ?? 0x4b555241; // "KURA"
  const pages: Uint8Array[] = [
    page([opusHead(preSkip, 48000)], 0n, serial, 0, 0x02),
    page([opusTags("Kuralagam", opts.comments ?? [])], 0n, serial, 1, 0),
  ];
  let granule = BigInt(preSkip);
  let seq = 2;
  let batch: OpusPacket[] = [];
  let lacingCount = 0;
  const flush = (last: boolean) => {
    if (!batch.length) return;
    for (const p of batch) granule += BigInt(p.samples);
    pages.push(
      page(
        batch.map((p) => p.data),
        granule,
        serial,
        seq++,
        last ? 0x04 : 0,
      ),
    );
    batch = [];
    lacingCount = 0;
  };
  packets.forEach((p, i) => {
    const laces = Math.floor(p.data.length / 255) + 1;
    if (lacingCount + laces > 255 || batch.length >= 50) flush(false);
    batch.push(p);
    lacingCount += laces;
    if (i === packets.length - 1) flush(true);
  });
  const total = pages.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of pages) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
