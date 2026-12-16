"use client";

import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { tinaiAt } from "@/lib/game/rules";
import { useT } from "@/lib/i18n/use-t";
import { birdsFor, SCENES, type SceneId } from "./scenes";

const noop = () => () => undefined;

/** The tiṇai of the current hour on the client; Marutham (dawn) in the pre-rendered HTML. */
function useHourScene(): SceneId {
  return useSyncExternalStore(
    noop,
    () => tinaiAt(new Date().getHours()).id as SceneId,
    () => "marutham",
  );
}

/**
 * Parallax: scroll position and (mouse-only) pointer position become CSS variables on the
 * container; each layer moves by its depth in CSS. Nothing runs under prefers-reduced-motion,
 * and the work is batched into one animation frame.
 */
function useParallax(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    const apply = () => {
      raf = 0;
      const top = el.getBoundingClientRect().top;
      const sy = Math.max(-1, Math.min(1, top / window.innerHeight));
      el.style.setProperty("--px", px.toFixed(3));
      el.style.setProperty("--py", py.toFixed(3));
      el.style.setProperty("--sy", sy.toFixed(3));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
      queue();
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    queue();
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}

/** A layered Sangam landscape with content (headings, actions) set in its sky. */
export function Landscape({ scene, children }: { scene?: SceneId; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const hour = useHourScene();
  const id = scene ?? hour;
  const { sky, layers } = SCENES[id];
  const birds = birdsFor(id);
  const all = birds ? [layers[0]!, birds, ...layers.slice(1)] : layers;
  const { t } = useT();
  useParallax(ref);

  return (
    <section
      ref={ref}
      className="scene relative isolate overflow-hidden rounded-[var(--radius-card)] border border-line"
      style={{ background: `linear-gradient(180deg, ${sky[0]}, ${sky[1]})` }}
    >
      <svg
        className="pointer-events-none absolute inset-0 -z-10 size-full"
        viewBox="0 0 1200 400"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        {all.map((l, i) => (
          <g key={i} className="scene-layer" style={{ "--d": l.depth } as CSSProperties}>
            {l.node}
          </g>
        ))}
      </svg>
      <div className="relative px-5 pb-[clamp(9rem,26vw,15rem)] pt-6 sm:px-8 sm:pt-10">
        {children}
      </div>
      <p className="absolute bottom-2 end-3 rounded-full bg-surface/85 px-3 py-0.5 text-sm text-ink">
        <span lang="ta">{t(`tinai.${id}`)}</span>
        <span className="text-ink-muted"> · {t(`scene.${id}`)}</span>
      </p>
    </section>
  );
}
