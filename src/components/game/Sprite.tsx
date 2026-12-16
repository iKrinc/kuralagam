export type SpriteName =
  | "leaf"
  | "leaf-torn"
  | "leaf-gold"
  | "stylus"
  | "lamp"
  | "flame"
  | "bundle"
  | "seal"
  | "seal-locked"
  | "flower-kurinji"
  | "flower-mullai"
  | "flower-marutham"
  | "flower-neythal"
  | "flower-paalai"
  | "yazh"
  | "parai"
  | "conch"
  | "kolam-corner"
  | "potsherd"
  | "insect"
  | "kili"
  | "star"
  | "star-empty";

/** One symbol from the palm-leaf sprite sheet (public/sprites/olai.svg). Decorative by default. */
export function Sprite({
  name,
  className = "size-8",
  label,
}: {
  name: SpriteName;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <use href={`/sprites/olai.svg#${name}`} />
    </svg>
  );
}
