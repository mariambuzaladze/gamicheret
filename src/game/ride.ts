import { config } from './config';
import type { JourneyPlan, RideEvent, RideResult, RideState, Shout, StepResult } from './types';

type RideStep = StepResult<RideState, RideEvent>;

export function startRide({ speed, stopPosition }: Omit<JourneyPlan, 'crowd'>): RideState {
  return { phase: 'driving', position: 0, speed, stopPosition, earlyShouts: 0 };
}

/** How far the marshrutka still rolls once the driver brakes. */
export const brakingDistance = (speed: number) => speed ** 2 / (2 * config.braking);

/** Moves the ride forward by `dt` seconds. Returns a new state and never changes the old one. */
export function stepRide(state: RideState, shouts: readonly Shout[], dt: number): RideStep {
  switch (state.phase) {
    case 'driving':
      return drive(state, shouts, dt);
    case 'agreed':
      return approach(state, dt);
    case 'braking':
      return brake(state, dt);
    case 'finished':
      return { state, events: [] };
  }
}

function drive(state: RideState, shouts: readonly Shout[], dt: number): RideStep {
  const shout = shouts.at(-1);
  if (shout) {
    const answer = hear(state, shout);
    if (answer.state.phase !== 'driving') return answer;
    const next = drive(answer.state, [], dt);
    return { state: next.state, events: [...answer.events, ...next.events] };
  }

  const position = state.position + state.speed * dt;
  if (position > state.stopPosition + config.listensAfter) {
    return {
      state: { ...state, position, phase: 'finished', result: 'missed' },
      events: [{ type: 'rideFinished', result: 'missed' }],
    };
  }
  return { state: { ...state, position }, events: [] };
}

/** The driver's answer depends on where he would come to rest if he braked right now. */
function hear(state: RideState, { loudness }: Shout): RideStep {
  if (loudness < config.hearingThreshold) return { state, events: [{ type: 'notHeard' }] };

  const offset = state.position + brakingDistance(state.speed) - state.stopPosition;
  if (offset > config.stopTolerance) {
    return { state: { ...state, phase: 'braking' }, events: [{ type: 'braked', why: 'tooLate' }] };
  }
  if (offset >= -config.stopTolerance) {
    return { state: { ...state, phase: 'braking' }, events: [{ type: 'braked', why: 'inTime' }] };
  }
  if (offset >= -config.remembersFrom) {
    return { state: { ...state, phase: 'agreed' }, events: [{ type: 'agreed' }] };
  }

  const earlyShouts = state.earlyShouts + 1;
  if (earlyShouts >= config.patienceForEarlyShouts) {
    return {
      state: { ...state, earlyShouts, phase: 'braking' },
      events: [{ type: 'braked', why: 'annoyed' }],
    };
  }
  return { state: { ...state, earlyShouts }, events: [{ type: 'argued' }] };
}

/** Keeps driving until braking now would stop right at the stop. */
function approach(state: RideState, dt: number): RideStep {
  const position = state.position + state.speed * dt;
  if (position + brakingDistance(state.speed) < state.stopPosition) {
    return { state: { ...state, position }, events: [] };
  }
  return {
    state: { ...state, position, phase: 'braking' },
    events: [{ type: 'braked', why: 'inTime' }],
  };
}

function brake(state: RideState, dt: number): RideStep {
  // The marshrutka may come to rest partway through this step.
  const untilStopped = state.speed / config.braking;
  const time = Math.min(dt, untilStopped);
  const position = state.position + state.speed * time - 0.5 * config.braking * time ** 2;

  if (untilStopped > dt) {
    return { state: { ...state, position, speed: state.speed - config.braking * time }, events: [] };
  }
  const result = judge(position - state.stopPosition);
  return {
    state: { ...state, position, speed: 0, phase: 'finished', result },
    events: [{ type: 'rideFinished', result }],
  };
}

function judge(offset: number): RideResult {
  // A hair's breadth of slack, so rounding cannot turn a fair stop into a miss.
  if (offset < -config.stopTolerance - 0.01) return 'early';
  if (offset > config.stopTolerance + 0.5) return 'late';
  return 'atStop';
}
