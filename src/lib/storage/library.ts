"use client";

import { z } from "@/lib/zod-mini";
import { KURAL_COUNT } from "@/lib/data/constants";
import { createPersistentStore, useStore } from "./persistent";

const KuralNumber = z.number().check(z.int(), z.minimum(1), z.maximum(KURAL_COUNT));

/** Favourites: kural numbers, newest first. Local only; export/import as JSON. */
const FavouritesSchema = z.pipe(
  z.array(KuralNumber).check(z.maxLength(KURAL_COUNT)),
  z.transform((a: number[]) => [...new Set(a)]),
);
export const favouritesStore = createPersistentStore<number[]>("favourites", FavouritesSchema, []);
const EMPTY: number[] = [];

export function useFavourites(): number[] {
  return useStore(favouritesStore, EMPTY);
}

export function toggleFavourite(n: number): boolean {
  return favouritesStore.set((prev) =>
    prev.includes(n) ? prev.filter((x) => x !== n) : [n, ...prev],
  );
}

/** Export format, versioned so future imports can migrate. */
export const FavouritesFileSchema = z.object({
  app: z.literal("kuralagam"),
  version: z.literal(1),
  favourites: FavouritesSchema,
});

export function exportFavourites(list: number[]): string {
  return JSON.stringify({ app: "kuralagam", version: 1, favourites: list }, null, 2);
}

/** Returns the merged list, or null when the file is not a valid Kuralagam export. */
export function parseFavouritesFile(text: string, current: number[]): number[] | null {
  if (text.length > 64 * 1024) return null;
  try {
    const parsed = FavouritesFileSchema.safeParse(JSON.parse(text));
    return parsed.success ? [...new Set([...current, ...parsed.data.favourites])] : null;
  } catch {
    return null;
  }
}

/** Last kural read, for "Continue where you left off". */
const LastReadSchema = z.nullable(z.object({ n: KuralNumber, at: z.number() }));
export const lastReadStore = createPersistentStore("last-read", LastReadSchema, null);

export function useLastRead() {
  return useStore(lastReadStore, null);
}
