import { config } from './config';
import type {
  Action,
  Beat,
  Character,
  ExitEvent,
  ExitState,
  Passenger,
  Press,
  Release,
  StepResult,
} from './types';

const { exit: rules } = config;

/**
 * What it takes to get past each person, in order. To change the scene, change these
 * lists. Every beat can always be finished, so the player can never get stuck.
 */
const scenes: Record<Character, readonly [Action, reaction: number][]> = {
  grandma: [
    ['excuse', 2.4],
    ['nod', 2.6],
    ['squeeze', 0.9],
    ['tug', 1.6],
  ],
  backpackMan: [
    ['excuse', 1.5],
    ['excuseLouder', 2.2],
    ['squeeze', 0.8],
  ],
  phoneLady: [
    ['letMePass', 2.2],
    ['squeeze', 0.8],
  ],
  potatoMan: [
    ['excuse', 2.2],
    ['squeeze', 1.2],
  ],
  sleeper: [
    ['excuse', 1.6],
    ['nudge', 2.2],
    ['squeeze', 0.8],
  ],
  lateMan: [
    ['letMePass', 2.4],
    ['squeeze', 0.8],
  ],
  driver: [
    ['pay', 2.4],
    ['thanks', 1.9],
    ['door', 0.9],
  ],
};

/** The whole scene: grandma, then the crowd, then the driver by the door. */
export function writeScene(crowd: readonly Passenger[]): Beat[] {
  return (['grandma', ...crowd, 'driver'] as const).flatMap((who) =>
    scenes[who].map(([action, reaction]) => ({ who, action, reaction })),
  );
}

export function startExit(crowd: readonly Passenger[]): ExitState {
  return {
    beats: writeScene(crowd),
    index: 0,
    progress: 0,
    pressed: false,
    busy: 1.2,
    idle: 0,
    result: null,
    slammed: false,
  };
}

export function stepExit(
  before: ExitState,
  commands: readonly (Press | Release)[],
  dt: number,
): StepResult<ExitState, ExitEvent> {
  if (before.result) return { state: before, events: [] };

  const events: ExitEvent[] = [];
  let state = before;
  for (const command of commands) {
    const next = command.type === 'press' ? press(state) : release(state);
    state = next.state;
    events.push(...next.events);
  }
  const next = wait(state, dt);
  return { state: next.state, events: [...events, ...next.events] };
}

type ExitStep = StepResult<ExitState, ExitEvent>;

function press(state: ExitState): ExitStep {
  const beat = state.beats[state.index];
  // Remember the finger even while someone is reacting, so holding on early works.
  if (!beat || state.busy > 0) return { state: { ...state, pressed: true, idle: 0 }, events: [] };

  switch (beat.action) {
    case 'squeeze':
    case 'door':
      return { state: { ...state, pressed: true, idle: 0 }, events: [] };
    case 'tug': {
      const progress = state.progress + 1 / rules.tugs;
      if (progress > 0.99) return finishBeat(state, beat);
      return { state: { ...state, progress, idle: 0 }, events: [{ type: 'tugged', beat }] };
    }
    default:
      return finishBeat(state, beat);
  }
}

function release(state: ExitState): ExitStep {
  const beat = state.beats[state.index];
  const released = { ...state, pressed: false, idle: 0 };
  if (!state.pressed || !beat || state.busy > 0) return { state: released, events: [] };

  if (beat.action === 'door') return finishBeat({ ...released, slammed: true }, beat);
  if (beat.action === 'squeeze' && state.progress > 0) {
    return { state: released, events: [{ type: 'slipped', beat }] };
  }
  return { state: released, events: [] };
}

/** Lets time pass: reactions play out, squeezing continues, the driver loses patience. */
function wait(state: ExitState, dt: number): ExitStep {
  if (state.busy > 0) {
    const busy = Math.max(0, state.busy - dt);
    const isOver = busy === 0 && state.index >= state.beats.length;
    return { state: { ...state, busy, result: isOver ? 'out' : null }, events: [] };
  }

  const beat = state.beats[state.index];
  if (!beat) return { state: { ...state, result: 'out' }, events: [] };

  if (beat.action === 'squeeze' || beat.action === 'door') {
    const needed = beat.action === 'door' ? rules.gentleDoor : rules.squeeze;
    if (state.pressed) {
      const progress = state.progress + dt / needed;
      if (progress >= 1) return finishBeat(state, beat);
      return { state: { ...state, progress, idle: 0 }, events: [] };
    }
    const progress = Math.max(0, state.progress - dt * rules.slipBack);
    return idle({ ...state, progress }, dt);
  }
  return idle(state, dt);
}

function idle(state: ExitState, dt: number): ExitStep {
  const next = { ...state, idle: state.idle + dt };
  if (next.idle >= rules.leavesAfter) return { state: { ...next, result: 'carriedOff' }, events: [] };
  const isAnnoyed = state.idle < rules.annoyedAfter && next.idle >= rules.annoyedAfter;
  return { state: next, events: isAnnoyed ? [{ type: 'driverAnnoyed' }] : [] };
}

function finishBeat(state: ExitState, beat: Beat): ExitStep {
  return {
    // The press is used up: the next beat needs a new one.
    state: {
      ...state,
      index: state.index + 1,
      progress: 0,
      busy: beat.reaction,
      idle: 0,
      pressed: false,
    },
    events: [{ type: 'beatDone', beat, index: state.index }],
  };
}
