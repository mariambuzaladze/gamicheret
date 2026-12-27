import { describe, expect, test } from 'vitest';
import { config } from './config';
import { brakingDistance, startRide, stepRide } from './ride';
import type { RideEvent, RideState } from './types';

const DT = 1 / 60;
const STOP = 200;

/** Rides along and shouts at these positions, until the ride is over. */
function ride(speed: number, shoutsAt: readonly number[], loudness = 1) {
  let state: RideState = startRide({ speed, stopPosition: STOP });
  const events: RideEvent[] = [];
  const left = [...shoutsAt];
  for (let i = 0; i < 60 * 120 && state.phase !== 'finished'; i++) {
    const now = left[0] !== undefined && state.position >= left[0];
    if (now) left.shift();
    const next = stepRide(state, now ? [{ type: 'shout', loudness }] : [], DT);
    state = next.state;
    events.push(...next.events);
  }
  if (state.phase !== 'finished') throw new Error('The ride never ended');
  return { state, events, result: state.result, types: events.map(({ type }) => type) };
}

describe.each(Object.entries(config.speeds))('a %s driver', (_mood, speed) => {
  /** Shouting here would stop the door exactly at the sign. */
  const ideal = STOP - brakingDistance(speed);

  test.each([
    ['at the perfect moment', 0, 'atStop'],
    ['slightly early', -8, 'atStop'],
    ['slightly late', 8, 'atStop'],
    ['well before the stop', -40, 'atStop'],
    ['a little too late', 22, 'late'],
    ['almost at the end of his patience', 50, 'late'],
  ])('shouting %s', (_when, offset, expected) => {
    expect(ride(speed, [ideal + offset]).result).toBe(expected);
  });

  test('gives the player several seconds in which a shout works', () => {
    const window = config.remembersFrom + config.stopTolerance;
    expect(window / speed).toBeGreaterThan(5);
  });

  test('stops close to the sign after agreeing early', () => {
    const { state } = ride(speed, [ideal - 40]);
    expect(Math.abs(state.position - STOP)).toBeLessThan(1);
  });
});

test('the driver argues about shouts that are far too early, and drives on', () => {
  const { types, result } = ride(11, [20]);
  expect(types).toEqual(['argued', 'rideFinished']);
  expect(result).toBe('missed');
});

test('an early shout does not spoil the ride', () => {
  expect(ride(11, [20, STOP - 40]).result).toBe('atStop');
});

test('too many early shouts make him stop on the spot', () => {
  const { events, result } = ride(11, [10, 20, 30]);
  expect(events).toContainEqual({ type: 'braked', why: 'annoyed' });
  expect(result).toBe('early');
});

test('a quiet shout is not heard', () => {
  const { types, result } = ride(11, [STOP - 30], config.hearingThreshold - 0.01);
  expect(types).toContain('notHeard');
  expect(result).toBe('missed');
});

test('stepping never changes the state it was given', () => {
  const state = Object.freeze(startRide({ speed: 11, stopPosition: STOP }));
  stepRide(state, [{ type: 'shout', loudness: 1 }], DT);
  expect(state.position).toBe(0);
});
