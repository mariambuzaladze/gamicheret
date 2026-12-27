import { config } from './config';
import type { Command, GameEvent, RideResult, RideState, StepResult } from './types';

export function startRide(): RideState {
  return {
    phase: 'driving',
    position: 0,
    speed: config.cruiseSpeed,
    stopPosition: config.stopPosition,
  };
}

/**
 * Moves the ride forward by `dt` seconds and reports what happened.
 *
 * This never changes the state it is given. It returns a new one.
 */
export function step(state: RideState, commands: readonly Command[], dt: number): StepResult {
  switch (state.phase) {
    case 'driving':
      return drive(state, commands, dt);
    case 'braking':
      return brake(state, dt);
    case 'finished':
      return { state, events: [] };
  }
}

function drive(state: RideState, commands: readonly Command[], dt: number): StepResult {
  const events: GameEvent[] = [];

  for (const { loudness } of commands) {
    if (loudness >= config.hearingThreshold) {
      // Braking starts in this same step, so a shout is never delayed.
      const braking = brake({ ...state, phase: 'braking' }, dt);
      return {
        state: braking.state,
        events: [...events, { type: 'driverHeard' }, ...braking.events],
      };
    }
    events.push({ type: 'driverDidNotHear' });
  }

  const position = state.position + state.speed * dt;

  // Once the stop is behind us, no shout can save the ride.
  if (judge(position, state.stopPosition) === 'tooFar') {
    return finish({ ...state, position }, 'tooFar', events);
  }
  return { state: { ...state, position }, events };
}

function brake(state: RideState, dt: number): StepResult {
  // The marshrutka may come to rest partway through this step.
  const timeUntilStopped = state.speed / config.braking;
  const time = Math.min(dt, timeUntilStopped);

  // Distance covered while slowing down steadily: v·t − ½·a·t²
  const position = state.position + state.speed * time - 0.5 * config.braking * time ** 2;

  if (timeUntilStopped <= dt) {
    return finish({ ...state, position, speed: 0 }, judge(position, state.stopPosition), []);
  }
  return {
    state: { ...state, position, speed: state.speed - config.braking * time },
    events: [],
  };
}

function judge(position: number, stopPosition: number): RideResult {
  if (position < stopPosition - config.stopTolerance) return 'tooEarly';
  if (position > stopPosition + config.stopTolerance) return 'tooFar';
  return 'atStop';
}

function finish(state: RideState, result: RideResult, events: readonly GameEvent[]): StepResult {
  return {
    state: { ...state, phase: 'finished', result },
    events: [...events, { type: 'rideFinished', result }],
  };
}
