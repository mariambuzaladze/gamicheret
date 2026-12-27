import { expect, test } from 'vitest';
import { config } from '../game/config';
import { FRONT, planStreet, STOP_SIGN_X, type Street } from './street';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The same numbers as in city.ts: where the camera is, and how big the sign is.
const CAMERA_TO_DOOR = 3.85;
const EYE_HEIGHT = 2.12;
type Box = { left: number; right: number; low: number; high: number };
const SIGN: Box = { left: STOP_SIGN_X - 1.06, right: STOP_SIGN_X + 1.06, low: 1.35, high: 2.69 };

/** The parts of the street that could be in front of the sign, and their size. */
function obstructions({ things, buildings }: Street): (Box & { at: number })[] {
  const around = (x: number, half: number, low: number, high: number) => ({ left: x - half, right: x + half, low, high });
  const boxes = things.flatMap(({ kind, x, at }) => {
    if (kind === 'parked') return [{ at, ...around(x, 0.85, 0, 1.5) }];
    if (kind === 'truck') return [{ at, ...around(x, 0.85, 0, 2.6) }];
    if (kind === 'tree') return [{ at, ...around(x, 1.5, 2.3, 4.9) }];
    if (kind === 'light') return [{ at, ...around(x, 0.24, 2.9, 4.2) }];
    if (kind === 'person') return [{ at, ...around(x, 0.3, 0, 1.8) }];
    return [];
  });
  const signs = buildings
    .filter(({ side, sign }) => side > 0 && sign)
    .map(({ start }) => ({ at: start + 1.2, ...around(FRONT.right - 0.75, 0.75, 3.35, 4.1) }));
  return [...boxes, ...signs];
}

/** How much of the sign can be seen, from 0 to 1, when the door is `ahead` metres before it. */
function visiblePart(street: Street, ahead: number): number {
  const position = street.stopPosition - ahead;
  const nearer = obstructions(street).filter(({ at }) => at > position - 12 && at < street.stopPosition - 5);
  const signDepth = ahead + CAMERA_TO_DOOR;
  let seen = 0;

  for (let i = 0; i < 100; i++) {
    const x = (SIGN.left + ((i % 10) + 0.5) * 0.212) / signDepth;
    const y = (SIGN.low + (Math.floor(i / 10) + 0.5) * 0.134 - EYE_HEIGHT) / signDepth;
    const hidden = nearer.some(({ at, left, right, low, high }) => {
      const depth = at - position + CAMERA_TO_DOOR;
      return (
        x > left / depth && x < right / depth && y > (low - EYE_HEIGHT) / depth && y < (high - EYE_HEIGHT) / depth
      );
    });
    if (!hidden) seen++;
  }
  return seen / 100;
}

test('the stop sign can be seen in time on every street, at every speed', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const street = planStreet(110 + (seed % 100), luck(seed));

    for (const speed of Object.values(config.speeds)) {
      // The best moment to shout, and the three seconds before it.
      const shoutAt = speed ** 2 / (2 * config.braking);
      const moments = Array.from({ length: 30 }, (_, i) => shoutAt + (i / 10) * speed);
      const clear = moments.filter((ahead) => visiblePart(street, ahead) > 0.5);

      expect(clear.length / moments.length, `street ${seed} at ${speed} m/s`).toBeGreaterThan(0.75);
    }
  }
});

test('no parked car stands on the stop', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const { things, stopPosition } = planStreet(150, luck(seed));
    const onStop = things.filter(
      ({ kind, x, at }) =>
        kind === 'parked' && x > 0 && at + 4 > stopPosition - config.stopTolerance && at < stopPosition + config.stopTolerance,
    );
    expect(onStop).toEqual([]);
  }
});

test('the street is lined with parked cars, wires and crossings', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const { things, crossings, poles } = planStreet(160, luck(seed));
    expect(things.filter(({ kind }) => kind === 'parked').length).toBeGreaterThan(40);
    expect(crossings.length).toBeGreaterThan(1);
    expect(poles.length).toBeGreaterThan(8);
  }
});
