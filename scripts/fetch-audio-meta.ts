/** Provenance of the human Tamil recitation (shown in the UI with every clip). */
export const LIBRIVOX = {
  id: "librivox-tiruvalluva_1807",
  item: "tiruvalluva_1807_librivox",
  reader: "Jothi Tharavant",
  license: "Public Domain Mark 1.0 (LibriVox)",
  url: "https://archive.org/details/tiruvalluva_1807_librivox",
};

export const librivoxFile = (ch: number) =>
  `tiruvalluva_${String(ch).padStart(3, "0")}_thiruvalluvar_64kb.mp3`;
