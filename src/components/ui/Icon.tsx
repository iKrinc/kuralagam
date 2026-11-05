import type { IconName } from "./nav-items";

type AllIcons =
  | IconName
  | "chevron-left"
  | "chevron-right"
  | "copy"
  | "share"
  | "heart-filled"
  | "globe"
  | "play"
  | "pause"
  | "stop"
  | "check"
  | "close"
  | "shuffle"
  | "image"
  | "print"
  | "flag"
  | "download";

const PATHS: Record<AllIcons, string> = {
  home: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z",
  browse: "M4 5h7v14H4zM13 5h7v14h-7z",
  search: "M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm5.5 12.5L20 20",
  study: "M3 7l9-4 9 4-9 4zm3 2.5V15c0 1.5 3 3 6 3s6-1.5 6-3V9.5",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  "heart-filled": "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  info: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zm0-11v6m0-9h.01",
  "chevron-left": "M15 5l-7 7 7 7",
  "chevron-right": "M9 5l7 7-7 7",
  copy: "M9 9h10v11H9zM5 15V4h10",
  share: "M12 3v12M7 8l5-5 5 5M5 14v6h14v-6",
  globe:
    "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18",
  play: "M8 5v14l11-7z",
  pause: "M8 5v14M16 5v14",
  stop: "M7 7h10v10H7z",
  check: "M5 12l5 5 9-10",
  close: "M6 6l12 12M18 6 6 18",
  shuffle: "M4 7h3l10 10h3M4 17h3l3-3m4-4 3-3h3m-3-3 3 3-3 3m0 4 3 3-3 3",
  image: "M4 5h16v14H4zm0 10 4-4 4 4 3-3 5 5M15 9h.01",
  print: "M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z",
  flag: "M5 21V4h11l-2 4 2 4H5",
  download: "M12 4v11m-5-5 5 5 5-5M5 20h14",
};

/** Decorative icon; the control that contains it always carries its own accessible name. */
export function Icon({ name, className = "size-5" }: { name: AllIcons; className?: string }) {
  const filled = name === "heart-filled" || name === "play";
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={name === "more" ? 3 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
