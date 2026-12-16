"use client";

import { useId, useRef, useState } from "react";
import {
  gameStore,
  libraryFile,
  parseLibrary,
  replaceLibrary,
  type GameState,
} from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";

const MAX_FILE = 256 * 1024;

/**
 * Save the whole library to a file and load it back (docs/PLAN-v2.md §3.6). Everything happens
 * on the device: the file is built in memory and read with FileReader; nothing is uploaded. An
 * imported file is untrusted: size-capped and Zod-validated, and replacing asks first.
 */
export function LibraryFile() {
  const { t } = useT();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<GameState | null>(null);
  const [message, setMessage] = useState("");

  const save = () => {
    const blob = new Blob([libraryFile(gameStore.get())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kuralagam-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const pick = (file: File | undefined) => {
    setMessage("");
    if (!file) return;
    if (file.size > MAX_FILE) return setMessage(t("library.bad"));
    void file
      .text()
      .then((text) => {
        const g = parseLibrary(text);
        if (g) setPending(g);
        else setMessage(t("library.bad"));
      })
      .catch(() => setMessage(t("library.bad")));
    if (input.current) input.current.value = "";
  };

  return (
    <section aria-labelledby="library-file" className="grid gap-3">
      <h2 id="library-file" className="font-semibold" style={{ fontSize: "var(--step-2)" }}>
        {t("library.title")}
      </h2>
      <p className="text-ink-muted">{t("library.help")}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={save}
          className="tap rounded-full border border-line bg-surface px-5 text-ink"
        >
          {t("library.export")}
        </button>
        <label
          htmlFor={inputId}
          className="tap inline-flex cursor-pointer items-center rounded-full border border-line bg-surface px-5 text-ink focus-within:outline focus-within:outline-2 focus-within:outline-ring"
        >
          {t("library.import")}
          <input
            id={inputId}
            ref={input}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </label>
      </div>
      {pending ? (
        <div role="alertdialog" aria-labelledby={`${inputId}-ask`} className="olai grid gap-3 p-4">
          <p id={`${inputId}-ask`} className="text-ink">
            {t("library.ask", { now: gameStore.get().ink, file: pending.ink })}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                replaceLibrary(pending);
                setPending(null);
                setMessage(t("library.loaded"));
              }}
              className="tap rounded-full bg-kumkum px-5 font-semibold text-surface"
            >
              {t("library.replace")}
            </button>
            <button
              type="button"
              onClick={() => setPending(null)}
              className="tap rounded-full border border-line bg-surface px-5 text-ink"
            >
              {t("library.cancel")}
            </button>
          </div>
        </div>
      ) : null}
      <p role="status" className="min-h-6 text-ink-muted">
        {message}
      </p>
    </section>
  );
}
