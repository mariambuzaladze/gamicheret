import { expect, test } from 'vitest';
import { config } from '../game/config';
import { startJourney, stepJourney } from '../game/journey';
import type { GameEvent, JourneyState } from '../game/types';
import { createNarrator } from './narrator';

const plan = { stopPosition: 200, speed: 11, crowd: ['sleeper', 'lateMan', 'potatoMan'] } as const;

test('when grandma announces the stop, shouting at once is never too early', () => {
  for (const speed of Object.values(config.speeds)) {
    const narrator = createNarrator(() => 0);
    let state: JourneyState = startJourney({ ...plan, speed });
    while (narrator.onTheWay(state).length === 0) state = stepJourney(state, [], 1 / 120).state;
    expect(state.ride.position).toBeLessThan(plan.stopPosition);

    const { events } = stepJourney(state, [{ type: 'shout', loudness: 1 }], 1 / 120);
    expect(events.map(({ type }) => type)).not.toContain('argued');
    expect(events.map(({ type }) => type)).toContain(state.ride.phase === 'driving' ? 'agreed' : 'braked');
  }
});

test('she warns once before the stop and once after it', () => {
  const narrator = createNarrator(() => 0);
  let state: JourneyState = startJourney(plan);
  let warnings = 0;
  while (state.stage === 'riding') {
    warnings += narrator.onTheWay(state).length;
    state = stepJourney(state, [], 1 / 120).state;
  }
  expect(warnings).toBe(2);
});

test('the driver comments on how the door was closed', () => {
  const narrator = createNarrator(() => 0);
  const end = (slammed: boolean): GameEvent => ({ type: 'journeyFinished', outcome: { stopped: 'atStop', exit: 'out', slammed } });
  expect(narrator.about(end(true))[0]).toMatchObject({ who: 'driver' });
  expect(narrator.about(end(true))).not.toEqual(narrator.about(end(false)));
});
