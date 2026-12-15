import type { ReactNode } from "react";

/** The palm-leaf strip used by every craft: fibre texture, two binding holes, Tamil text inside. */
export function OlaiLeaf({
  children,
  label,
  className = "",
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <figure aria-label={label} className={`olai unfurl px-10 py-6 sm:px-16 ${className}`}>
      <span aria-hidden="true" className="olai-hole start-3 sm:start-5" />
      <span aria-hidden="true" className="olai-hole end-3 sm:end-5" />
      <div
        lang="ta"
        className="relative font-poem text-ink"
        style={{ fontSize: "var(--poem)", lineHeight: 1.8 }}
      >
        {children}
      </div>
    </figure>
  );
}

/** Turmeric dust burst, for a moment of success. Pure decoration. */
export function Dust({ seed }: { seed: number }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i / 8) * Math.PI * 2 + seed;
        return (
          <span
            key={`${seed}-${i}`}
            className="dust"
            style={{
              left: "50%",
              top: "50%",
              ["--dx" as string]: `${Math.cos(angle) * 60}px`,
              ["--dy" as string]: `${Math.sin(angle) * 40}px`,
            }}
          />
        );
      })}
    </span>
  );
}
