import { startJourney, stepJourney } from './journey';
import type { Command, GameEvent, JourneyPlan, JourneyState } from './types';

/** The game always advances in steps of this many seconds. */
const STEP = 1 / 120;

/** After a long pause, such as a hidden tab, skip the lost time instead of replaying it. */
const LONGEST_FRAME = 0.1;

export type JourneyRunner = {
  readonly state: JourneyState;
  /** Queues something the player did. It takes effect on the next step. */
  send(command: Command): void;
  /** Moves the journey forward by real time and returns everything that happened. */
  advance(seconds: number): GameEvent[];
};

/**
 * Plays one journey in real time.
 *
 * Screens draw at different and uneven rates, but the rules should always be given the
 * same amount of time. The runner saves up real time and spends it one step at a time.
 */
export function createJourneyRunner(plan: JourneyPlan): JourneyRunner {
  let state = startJourney(plan);
  let unspentTime = 0;
  let waiting: Command[] = [];

  return {
    get state() {
      return state;
    },

    send(command) {
      waiting.push(command);
    },

    advance(seconds) {
      const events: GameEvent[] = [];
      unspentTime += Math.min(seconds, LONGEST_FRAME);

      while (unspentTime >= STEP) {
        const next = stepJourney(state, waiting, STEP);
        state = next.state;
        events.push(...next.events);
        waiting = [];
        unspentTime -= STEP;
      }
      return events;
    },
  };
}
