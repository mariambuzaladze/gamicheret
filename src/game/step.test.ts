import { describe, expect, test } from 'vitest';
import { config } from './config';
import { startRide, step } from './step';
import type { GameEvent, RideState } from './types';

const LOUD = config.hearingThreshold;
const QUIET = config.hearingThreshold - 0.01;

/** How far the marshrutka travels between hearing a shout and standing still. */
const BRAKING_DISTANCE = config.cruiseSpeed ** 2 / (2 * config.braking);

/** The spot where a loud shout stops the marshrutka exactly at the stop. */
const PERFECT_SPOT = config.stopPosition - BRAKING_DISTANCE;

type Shout = { at: number; loudness: number };

/** Plays a whole ride, shouting on reaching each position. */
function playRide(shouts: Shout[], stepsPerSecond = 60) {
  const waiting = [...shouts];
  const events: GameEvent[] = [];
  let state: RideState = startRide();

  // The limit stops a broken rule from making the test run forever.
  for (let i = 0; i < 60 * stepsPerSecond && state.phase !== 'finished'; i++) {
    const position = state.position;
    const due = waiting.filter((shout) => position >= shout.at);
    waiting.splice(0, due.length);

    const next = step(
      state,
      due.map(({ loudness }) => ({ type: 'shout', loudness })),
      1 / stepsPerSecond,
    );
    state = next.state;
    events.push(...next.events);
  }

  if (state.phase !== 'finished') throw new Error('The ride never finished');
  return { state, events };
}

describe('driving', () => {
  test('moves at cruising speed', () => {
    const { state, events } = step(startRide(), [], 0.5);

    expect(state.position).toBeCloseTo(config.cruiseSpeed * 0.5);
    expect(state.phase).toBe('driving');
    expect(events).toEqual([]);
  });

  test('does not change the state it was given', () => {
    const before = startRide();
    step(before, [{ type: 'shout', loudness: LOUD }], 0.5);

    expect(before).toEqual(startRide());
  });
});

describe('hearing', () => {
  test('a shout at the threshold makes the driver brake', () => {
    const { state, events } = step(startRide(), [{ type: 'shout', loudness: LOUD }], 0.1);

    expect(state.phase).toBe('braking');
    expect(state.speed).toBeLessThan(config.cruiseSpeed);
    expect(events).toEqual([{ type: 'driverHeard' }]);
  });

  test('a quieter shout is not heard, and the ride continues', () => {
    const { state, events } = step(startRide(), [{ type: 'shout', loudness: QUIET }], 0.1);

    expect(state.phase).toBe('driving');
    expect(state.speed).toBe(config.cruiseSpeed);
    expect(events).toEqual([{ type: 'driverDidNotHear' }]);
  });
});

describe('a complete ride', () => {
  test('shouting at the perfect spot stops at the stop', () => {
    const { state } = playRide([{ at: PERFECT_SPOT, loudness: LOUD }]);

    expect(state.result).toBe('atStop');
    expect(state.speed).toBe(0);
  });

  test('shouting far too soon stops too early', () => {
    const { state } = playRide([{ at: 0, loudness: LOUD }]);

    expect(state.result).toBe('tooEarly');
    expect(state.position).toBeCloseTo(BRAKING_DISTANCE);
  });

  test('shouting only on reaching the stop is too late, because of braking', () => {
    const { state } = playRide([{ at: config.stopPosition, loudness: LOUD }]);

    expect(state.result).toBe('tooFar');
  });

  test('never shouting misses the stop', () => {
    const { state, events } = playRide([]);

    expect(state.result).toBe('tooFar');
    expect(events).toEqual([{ type: 'rideFinished', result: 'tooFar' }]);
  });

  test('a quiet shout can be followed by a successful loud one', () => {
    const { events } = playRide([
      { at: PERFECT_SPOT - 20, loudness: QUIET },
      { at: PERFECT_SPOT, loudness: LOUD },
    ]);

    expect(events).toEqual([
      { type: 'driverDidNotHear' },
      { type: 'driverHeard' },
      { type: 'rideFinished', result: 'atStop' },
    ]);
  });

  test('shouting again while braking changes nothing', () => {
    const once = playRide([{ at: PERFECT_SPOT, loudness: LOUD }]);
    const twice = playRide([
      { at: PERFECT_SPOT, loudness: LOUD },
      { at: PERFECT_SPOT + 5, loudness: LOUD },
    ]);

    expect(twice).toEqual(once);
  });

  test('nothing happens after the ride has finished', () => {
    const { state } = playRide([]);

    expect(step(state, [{ type: 'shout', loudness: LOUD }], 1)).toEqual({ state, events: [] });
  });

  test('braking covers the same distance at any step rate', () => {
    const slow = playRide([{ at: 0, loudness: LOUD }], 20);
    const fast = playRide([{ at: 0, loudness: LOUD }], 120);

    expect(slow.state.position).toBeCloseTo(fast.state.position);
  });
});
