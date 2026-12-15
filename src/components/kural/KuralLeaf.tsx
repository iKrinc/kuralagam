import type { ReactNode } from "react";

/**
 * The palm-leaf strip (ஓலை) that carries a couplet: fibre texture, the two binding holes of a
 * Tamil manuscript, and a cord through the first hole coloured by book (Aram turmeric, Porul
 * betel, Inbam kumkum). Compound: <KuralLeaf.Root tint> … <KuralLeaf.Footer/> </KuralLeaf.Root>.
 */
const CORDS = { 1: "var(--turmeric)", 2: "var(--betel)", 3: "var(--kumkum)" } as const;
export type Tint = keyof typeof CORDS;

function Root({
  tint,
  size = "lg",
  children,
  label,
}: {
  tint: Tint;
  size?: "lg" | "md";
  children: ReactNode;
  label?: string;
}) {
  return (
    <figure
      aria-label={label}
      className={`leaf olai text-ink ${size === "lg" ? "px-7 py-8 sm:px-14 sm:py-10" : "px-6 py-5 sm:px-10"}`}
    >
      <span
        aria-hidden="true"
        className="olai-hole start-[10%] top-6 sm:start-[14%]"
        style={{ top: "1.4rem" }}
      />
      <span
        aria-hidden="true"
        className="olai-hole end-[10%] sm:end-[14%]"
        style={{ top: "1.4rem" }}
      />
      <span
        aria-hidden="true"
        className="absolute start-[calc(10%+0.3rem)] top-0 h-6 w-[3px] rounded-full sm:start-[calc(14%+0.3rem)]"
        style={{ background: CORDS[tint] }}
      />
      {children}
    </figure>
  );
}

function Footer({ children }: { children: ReactNode }) {
  return (
    <figcaption className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-ink-muted">
      {children}
    </figcaption>
  );
}

export const KuralLeaf = { Root, Footer };
