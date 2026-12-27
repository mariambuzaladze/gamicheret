/** Seconds of holding needed to reach full loudness. */
const SECONDS_TO_FULL = 1;

/** Turns how long a button has been held into a loudness from 0 to 1. */
export function loudnessAfter(heldSeconds: number): number {
  return Math.min(Math.max(heldSeconds / SECONDS_TO_FULL, 0), 1);
}
