import type { ReactNode } from "react";

/**
 * The palm-leaf strip that carries a couplet: the one memorable element of the design.
 * Compound component: <KuralLeaf.Root tint> <KuralLeaf.Poem/> <KuralLeaf.Footer/> </KuralLeaf.Root>.
 */
const TINTS = { 1: "var(--sky)", 2: "var(--periwinkle)", 3: "var(--blush)" } as const;
export type Tint = keyof typeof TINTS;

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
      className={`leaf relative overflow-hidden border border-leaf-edge bg-leaf text-ink shadow-[0_1px_0_var(--leaf-edge),0_12px_30px_-18px_rgba(43,48,69,0.35)] ${size === "lg" ? "px-6 py-8 sm:px-12 sm:py-10" : "px-5 py-5 sm:px-8"}`}
      style={{ borderRadius: "var(--radius-leaf)" }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 start-0 w-2"
        style={{ background: TINTS[tint] }}
      />
      <span
        aria-hidden="true"
        className="absolute start-[22%] top-3 size-2.5 rounded-full border border-leaf-edge bg-bg"
      />
      <span
        aria-hidden="true"
        className="absolute end-[22%] top-3 size-2.5 rounded-full border border-leaf-edge bg-bg"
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
