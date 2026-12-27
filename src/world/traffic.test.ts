import { expect, test } from 'vitest';
import { createTraffic, LANES } from './traffic';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Drives for a while and calls `check` on every frame. */
function drive(seed: number, speed: number, check: (position: number, traffic: ReturnType<typeof createTraffic>) => void) {
  const traffic = createTraffic(luck(seed));
  let position = 0;
  for (let i = 0; i < 20 * 60; i++) {
    // Stops after 14 seconds, as at a bus stop.
    const now = i < 14 * 60 ? speed : 0;
    position += now / 60;
    traffic.advance(1 / 60, position, now);
    check(position, traffic);
  }
}

test('we never drive into the car in front', () => {
  for (const speed of [10, 12, 16]) {
    drive(speed, speed, (position, { vehicles }) => {
      for (const one of vehicles.filter(({ x }) => x === LANES.ours)) {
        expect(one.at - position).toBeGreaterThan(8);
      }
    });
  }
});

test('the road is always busy', () => {
  for (let seed = 1; seed < 20; seed++) {
    drive(seed, 12, (position, { vehicles }) => {
      const visible = vehicles.filter(({ at }) => at > position - 10 && at < position + 110);
      expect(visible.length).toBeGreaterThanOrEqual(4);
    });
  }
});

test('traffic keeps to its lanes, away from the side of the bus stop', () => {
  const { vehicles } = createTraffic(luck(7));
  expect(Math.max(...vehicles.map(({ x }) => x))).toBe(LANES.ours);
});
