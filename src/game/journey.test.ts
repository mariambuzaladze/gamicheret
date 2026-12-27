import { expect, test } from 'vitest';
import { config } from './config';
import { createJourneyRunner } from './journeyRunner';
import { everyone, planJourney } from './plan';
import type { Command, GameEvent, JourneyPlan, JourneyState } from './types';

const plan: JourneyPlan = { stopPosition: 200, speed: 11, crowd: ['sleeper', 'phoneLady', 'potatoMan'] };

function play(player: (state: JourneyState) => Command | null, given = plan) {
  const runner = createJourneyRunner(given);
  const events: GameEvent[] = [];
  let seconds = 0;
  for (; seconds < 200 && runner.state.stage !== 'finished'; seconds += 1 / 60) {
    const command = player(runner.state);
    if (command) runner.send(command);
    events.push(...runner.advance(1 / 60));
  }
  const last = events.at(-1);
  return { outcome: last?.type === 'journeyFinished' ? last.outcome : null, seconds };
}

const press = ({ exit }: JourneyState): Command | null =>
  exit.busy > 0 || exit.pressed ? null : { type: 'press' };
const shoutFrom = (metres: number) => (state: JourneyState): Command | null => {
  if (state.stage === 'leaving') return press(state);
  const { ride } = state;
  const ready = ride.phase === 'driving' && ride.position > ride.stopPosition - metres;
  return ready ? { type: 'shout', loudness: 1 } : null;
};

test('a full journey can be played from beginning to end', () => {
  const { outcome, seconds } = play(shoutFrom(40));
  expect(outcome).toEqual({ stopped: 'atStop', exit: 'out', slammed: false });
  expect(seconds).toBeGreaterThan(25);
  expect(seconds).toBeLessThan(75);
});

test('after a stop in the wrong place, the player still has to get out', () => {
  expect(play(shoutFrom(-20)).outcome).toMatchObject({ stopped: 'late', exit: 'out' });
  expect(play(shoutFrom(500)).outcome).toMatchObject({ stopped: 'early', exit: 'out' });
});

test('a silent player rides on', () => {
  expect(play(() => null).outcome).toEqual({ stopped: 'missed', exit: null, slammed: false });
});

test('random plans are always playable', () => {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) {
    const made = planJourney(random);
    expect(new Set(made.crowd).size).toBe(config.exit.crowd);
    expect(made.crowd.every((who) => everyone.includes(who))).toBe(true);
    expect(play(shoutFrom(45), made).outcome).toMatchObject({ stopped: 'atStop', exit: 'out' });
  }
});

test('a long pause skips time instead of replaying it', () => {
  const runner = createJourneyRunner(plan);
  runner.advance(60);
  expect(runner.state.ride.position).toBeLessThan(2);
});
