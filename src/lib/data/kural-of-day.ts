import { KURAL_COUNT } from "./constants";

/**
 * Deterministic "Kural of the day": the same for everyone on a calendar day (UTC). Steps through
 * all 1,330 kurals before repeating, using a stride coprime with 1330 so consecutive days feel varied.
 */
const STRIDE = 997;
const EPOCH = Date.UTC(2026, 0, 1);

export function kuralOfTheDay(date: Date): number {
  const day = Math.floor(
    (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - EPOCH) / 86_400_000,
  );
  const index = (((day * STRIDE) % KURAL_COUNT) + KURAL_COUNT) % KURAL_COUNT;
  return index + 1;
}
