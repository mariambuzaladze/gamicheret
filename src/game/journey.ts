import { startExit, stepExit } from './exit';
import { startRide, stepRide } from './ride';
import type {
  Command,
  GameEvent,
  JourneyPlan,
  JourneyState,
  Outcome,
  Press,
  Release,
  Shout,
  StepResult,
} from './types';

export function startJourney(plan: JourneyPlan): JourneyState {
  return { stage: 'riding', ride: startRide(plan), exit: startExit(plan.crowd) };
}

/**
 * Moves the whole journey forward by `dt` seconds: first the ride, then the exit.
 * Wherever the driver stops, the player still has to get out.
 */
export function stepJourney(
  state: JourneyState,
  commands: readonly Command[],
  dt: number,
): StepResult<JourneyState, GameEvent> {
  if (state.stage === 'riding') {
    const shouts = commands.filter((command): command is Shout => command.type === 'shout');
    const { state: ride, events } = stepRide(state.ride, shouts, dt);
    if (ride.phase !== 'finished') return { state: { ...state, ride }, events };
    if (ride.result !== 'missed') return { state: { ...state, stage: 'leaving', ride }, events };
    return finish({ ...state, ride }, events);
  }

  if (state.stage === 'leaving') {
    const presses = commands.filter((c): c is Press | Release => c.type !== 'shout');
    const { state: exit, events } = stepExit(state.exit, presses, dt);
    return exit.result ? finish({ ...state, exit }, events) : { state: { ...state, exit }, events };
  }

  return { state, events: [] };
}

function finish(state: JourneyState, events: readonly GameEvent[]) {
  const outcome: Outcome = {
    stopped: state.ride.phase === 'finished' ? state.ride.result : 'missed',
    exit: state.exit.result,
    slammed: state.exit.slammed,
  };
  return {
    state: { ...state, stage: 'finished' as const },
    events: [...events, { type: 'journeyFinished' as const, outcome }],
  };
}
