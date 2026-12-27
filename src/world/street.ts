import { config } from '../game/config';
import { ka } from '../i18n/ka';

/**
 * What stands along the street, in metres: `x` to the right of us and `at` along the road.
 * This is scenery only and has no rules in it.
 */
export type Building = {
  side: -1 | 1;
  start: number;
  length: number;
  floors: number;
  wall: string;
  roof: string;
  /** Soviet blocks have balconies that their owners closed in, each in their own way. */
  soviet: boolean;
  balcony: string | null;
  awning: string | null;
  /** A shop sign that sticks out over the pavement. */
  sign: { text: string; colour: string } | null;
};
export type ThingKind = 'tree' | 'pole' | 'parked' | 'truck' | 'person' | 'church' | 'light';
export type Thing = { kind: ThingKind; at: number; x: number; colour: string; speed: number };

export type Street = {
  stopPosition: number;
  buildings: Building[];
  things: Thing[];
  /** Pedestrian crossings, by where they start. */
  crossings: number[];
  /** Poles that carry the overhead wires, by where they stand. */
  poles: number[];
};

/** The street is narrow: kerbs, building fronts and rows of parked cars are all close. */
export const KERB = { left: -6.7, right: 3.6 };
export const FRONT = { left: -8.4, right: 6.6 };
export const POLE_X = { left: -7.2, right: 4.1 };
export const STOP_SIGN_X = KERB.right + 0.6;

const pick = <T>(options: readonly [T, ...T[]], random: () => number): T =>
  options[Math.floor(random() * options.length)] ?? options[0];

export function planStreet(stopPosition: number, random: () => number): Street {
  const end = stopPosition + 230;
  const nearStop = (at: number, room: number) => Math.abs(at - stopPosition) < room;
  const things: Thing[] = [];
  const add = (kind: ThingKind, at: number, x: number, colour: string, speed = 0) =>
    things.push({ kind, at, x, colour, speed });

  const buildings: Building[] = [];
  for (const side of [-1, 1] as const) {
    let start = -30;
    let untilChurch = 2 + Math.floor(random() * 3);
    while (start < end + 30) {
      // Now and then a church stands back from the street, in its own small garden.
      if (untilChurch-- === 0) {
        add('church', start + 9, side < 0 ? -14.5 : 12.5, '#efd3a4');
        start += 14;
        untilChurch = 5 + Math.floor(random() * 4);
        continue;
      }
      const soviet = random() < 0.35;
      const length = soviet ? 15 + random() * 6 : 8 + random() * 6;
      const text = pick(ka.shops as [string, ...string[]], random);
      buildings.push({
        side,
        start,
        length,
        soviet,
        floors: soviet ? 5 : 2 + Math.floor(random() * 2),
        wall: soviet
          ? pick(['#b9bdb2', '#c4b8a4', '#adb3b8'], random)
          : pick(['#ecc9a0', '#d99a86', '#a9c0a2', '#e6d3ae', '#c9a7a0'], random),
        roof: soviet ? '#8f958e' : pick(['#b5654a', '#8d4d43', '#a4593f'], random),
        balcony: soviet ? null : pick(['#a8663f', '#7a4f3e', '#e9dcc0', null], random),
        awning: pick(['#3d8b72', '#c8453d', '#b5762e', null], random),
        // No signs near the stop, so that the blue one is easy to pick out.
        sign:
          random() < 0.7 && !(side > 0 && nearStop(start + 2, 30))
            ? { text, colour: pick(['#c8322b', '#2f8f5b', '#7a3b66', '#b5762e'], random) }
            : null,
      });
      start += length + 0.4;
    }
  }

  const crossings: number[] = [];
  for (let at = 28 + random() * 20; at < end; at += 60 + random() * 25) {
    if (nearStop(at, 32)) continue;
    crossings.push(at);
    add('light', at - 1, POLE_X.right, '#3b343d');
    add('light', at + 5, POLE_X.left, '#3b343d');
    add('person', at + 2, KERB.right + 0.7, '#8a4f5e');
    add('person', at + 3, KERB.left - 0.6, '#4f6b8a');
  }

  const poles: number[] = [];
  for (let at = -20; at < end; at += 24) {
    // A pole right in front of the stop sign would hide it.
    const place = at < stopPosition && nearStop(at, 14) ? stopPosition - 18 : at;
    poles.push(place);
    add('pole', place, POLE_X.right, '#6b6660');
    add('pole', place + 6, POLE_X.left, '#6b6660');
  }

  const paint = ['#d9584a', '#e9e4da', '#4f8fa3', '#6d7480', '#2f6b58', '#2d2730', '#c9b08a'] as const;
  // Parked cars line both sides. Buses need the stop itself to be clear.
  for (let at = 4; at < end; at += 5.4 + random() * 5) {
    if (!nearStop(at + 2, config.stopTolerance + 5)) add('parked', at, 2.75, pick(paint, random));
  }
  for (let at = -8; at < end; at += 5.2 + random() * 3) add('parked', at, -7.1, pick(paint, random));

  for (let at = 0; at < end; at += 24 + random() * 14) {
    if (!nearStop(at, 50)) add('tree', at, 5.9, pick(['#7c9d4e', '#5f8a46', '#93a852'], random));
    add('tree', at + 9, -8, pick(['#7c9d4e', '#5f8a46'], random));
  }
  for (let at = 6; at < end; at += 9 + random() * 12) {
    if (!nearStop(at, 12)) add('person', at, 4.7 + random(), pick(paint, random), random() - 0.5);
    add('person', at + 4, -7.8, pick(paint, random), random() - 0.5);
  }

  // Sometimes a delivery van stands before the stop. It hides the shelter for a while, but
  // the sign is tall enough to look over it.
  if (random() < 0.4) add('truck', stopPosition - config.stopTolerance - 34, 2.75, '#e6dfd0');

  // People waiting at the stop
  add('person', stopPosition - 2.5, 4.3, '#5a4a74');
  add('person', stopPosition + 1.5, 4.6, '#d08a3a');
  add('person', stopPosition + 3.2, 4.2, '#3f8f86');

  return { stopPosition, buildings, things, crossings, poles };
}
