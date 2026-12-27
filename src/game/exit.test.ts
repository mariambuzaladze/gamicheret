import { describe, expect, test } from 'vitest';
import { config } from './config';
import { startExit, stepExit, writeScene } from './exit';
import { everyone } from './plan';
import type { ExitEvent, ExitState, Passenger, Press, Release } from './types';

const DT = 1 / 60;
type Player = (state: ExitState, frame: number) => readonly (Press | Release)[];

function play(crowd: readonly Passenger[], player: Player, seconds = 300) {
  let state = startExit(crowd);
  const events: ExitEvent[] = [];
  let frame = 0;
  for (; frame < seconds * 60 && !state.result; frame++) {
    const next = stepExit(state, player(state, frame), DT);
    state = next.state;
    events.push(...next.events);
  }
  return { state, events, seconds: frame / 60 };
}

/** Presses whenever the button is there, and holds on where that is needed. */
const sensible: Player = ({ busy, pressed }) => (busy > 0 || pressed ? [] : [{ type: 'press' }]);

/** Taps quickly and never holds anything. */
const impatient: Player = (_state, frame) =>
  frame % 12 === 0 ? [{ type: 'press' }] : frame % 12 === 6 ? [{ type: 'release' }] : [];

/** Every possible crowd, in every order. */
const crowds = everyone.flatMap((a) =>
  everyone.flatMap((b) => everyone.map((c) => [a, b, c] as const)),
).filter((crowd) => new Set(crowd).size === config.exit.crowd);

test('all 60 crowds are covered', () => expect(crowds).toHaveLength(60));

test('the player gets out through every possible crowd', () => {
  for (const crowd of crowds) {
    const { state, seconds } = play(crowd, sensible);
    expect(state.result, crowd.join()).toBe('out');
    expect(state.slammed).toBe(false);
    expect(seconds, crowd.join()).toBeLessThan(50);
  }
});

test('holding is needed to squeeze, but tapping eventually works too', () => {
  for (const crowd of crowds) {
    // Tapping gains a little more than it loses, so even this player gets through.
    const { state } = play(crowd, impatient);
    expect(state.result, crowd.join()).toBe('out');
    expect(state.slammed).toBe(true);
  }
});

test('pressing at random always gets the player out', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const crowd of crowds) {
    const { state } = play(crowd, () => {
      const dice = random();
      return dice < 0.03 ? [{ type: 'press' }] : dice < 0.05 ? [{ type: 'release' }] : [];
    });
    expect(state.result, crowd.join()).toBe('out');
  }
});

describe('one beat at a time', () => {
  const crowd = ['phoneLady', 'sleeper', 'lateMan'] as const;

  test('starts with grandma and ends with the door', () => {
    const beats = writeScene(crowd);
    expect(beats[0]).toMatchObject({ who: 'grandma', action: 'excuse' });
    expect(beats.at(-1)).toMatchObject({ who: 'driver', action: 'door' });
  });

  test('letting go of a squeeze slips back', () => {
    const at = writeScene(crowd).findIndex(({ action }) => action === 'squeeze');
    const start: ExitState = { ...startExit(crowd), index: at, busy: 0 };
    let state = stepExit(start, [{ type: 'press' }], 0.5).state;
    const reached = state.progress;
    const slip = stepExit(state, [{ type: 'release' }], 0.2);
    state = slip.state;
    expect(slip.events).toMatchObject([{ type: 'slipped' }]);
    expect(state.progress).toBeLessThan(reached);
    expect(state.progress).toBeGreaterThan(0);
  });

  test('a tapped door slams and a held door closes gently', () => {
    const start: ExitState = { ...startExit(crowd), index: writeScene(crowd).length - 1, busy: 0 };
    const pressed = stepExit(start, [{ type: 'press' }], 0.1).state;
    expect(stepExit(pressed, [{ type: 'release' }], DT).state.slammed).toBe(true);
    expect(stepExit(pressed, [], 1).state.slammed).toBe(false);
  });
});

test('a player who does nothing annoys the driver and is driven away', () => {
  const { state, events, seconds } = play(['sleeper', 'lateMan', 'phoneLady'], () => []);
  expect(events).toEqual([{ type: 'driverAnnoyed' }]);
  expect(state.result).toBe('carriedOff');
  expect(seconds).toBeGreaterThan(config.exit.leavesAfter);
});
