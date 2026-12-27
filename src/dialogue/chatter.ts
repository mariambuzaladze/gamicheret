import type { Line } from './speakers';

/** A short exchange between people on board. */
export type Chat = { readonly lines: readonly Line[] };

/** Seconds of quiet before someone speaks. */
const QUIET = { shortest: 0.8, longest: 2.2 };

/** Closer to the stop than this, in metres, people let the player concentrate. */
const HUSH = 70;

export type Chatter = {
  /** Call every frame when nobody is talking. Returns a chat when someone starts one. */
  listen(seconds: number, metresToStop: number): Chat | null;
};

/** Decides when passengers talk and what about. Nothing is repeated until all was said. */
export function createChatter(chats: readonly Chat[], random: () => number): Chatter {
  const pause = () => QUIET.shortest + random() * (QUIET.longest - QUIET.shortest);
  let unheard = [...chats];
  let wait = pause();

  return {
    listen(seconds, metresToStop) {
      wait -= seconds;
      if (wait > 0 || metresToStop < HUSH) return null;
      wait = pause();
      if (unheard.length === 0) unheard = [...chats];
      return unheard.splice(Math.floor(random() * unheard.length), 1)[0] ?? null;
    },
  };
}
