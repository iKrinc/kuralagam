"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * Accessible modal sheet on the native <dialog> element (no JS library): focus moves in on open,
 * Esc closes, focus returns to the trigger, background is inert. Clicking the backdrop closes it.
 * Usage: <Sheet title="…" trigger={(open) => <button onClick={open}>…</button>}>{(close) => …}</Sheet>
 */
export function Sheet({
  title,
  trigger,
  children,
  open: controlledOpen,
  onOpenChange,
}: {
  title: string;
  trigger?: (open: () => void) => ReactNode;
  children: (close: () => void) => ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [ownOpen, setOwnOpen] = useState(false);
  const isOpen = controlledOpen ?? ownOpen;
  const setOpen = (next: boolean) => {
    setOwnOpen(next);
    onOpenChange?.(next);
  };

  // The dialog element is the source of truth for modality; React state drives it.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <>
      {trigger?.(() => setOpen(true))}
      {/* Backdrop click is a mouse convenience only; the keyboard equivalent is the dialog's native Esc. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClose={() => isOpen && setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="m-auto max-h-[min(85dvh,40rem)] w-[min(94vw,26rem)] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-lg backdrop:bg-ink/30"
      >
        <div className="flex max-h-[min(85dvh,40rem)] flex-col">
          <h2
            id={titleId}
            className="border-b border-line px-4 py-3 font-semibold"
            style={{ fontSize: "var(--step-1)" }}
          >
            {title}
          </h2>
          {isOpen ? children(() => setOpen(false)) : null}
        </div>
      </dialog>
    </>
  );
}
