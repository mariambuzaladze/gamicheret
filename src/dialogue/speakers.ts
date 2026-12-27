import type { Character } from '../game/types';

/** Who can talk. The neighbour has a seat, and 'crowd' is whoever stands closest to us. */
export type Speaker = Character | 'neighbour' | 'crowd';
export type Line = { readonly who: Speaker; readonly text: string };
