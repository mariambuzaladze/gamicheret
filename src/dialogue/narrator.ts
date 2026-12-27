import { config } from '../game/config';
import type { GameEvent, JourneyState } from '../game/types';
import { answers, doorClosed, driver, grandma } from './lines.ka';
import type { Line, Speaker } from './speakers';

/** Decides who says what about everything that happens. It knows nothing about the screen. */
export function createNarrator(random: () => number) {
  const pick = (options: readonly [string, ...string[]]) =>
    options[Math.floor(random() * options.length)] ?? options[0];
  const line = (who: Speaker, options: readonly [string, ...string[]]): Line => ({ who, text: pick(options) });
  const said = { almostThere: false, passing: false };

  return {
    opening: (): Line[] => [line('grandma', grandma.opening)],

    /** What people say about an event, or nothing. */
    about(event: GameEvent): Line[] {
      switch (event.type) {
        case 'notHeard':
          return random() < 0.5 ? [line('driver', driver.notHeard)] : [line('grandma', grandma.relays), line('driver', driver.notHeard)];
        case 'argued':
          return [line('driver', driver.argued), ...(random() < 0.5 ? [line('grandma', grandma.tooEarly)] : [])];
        case 'agreed':
          return [line('driver', driver.agreed)];
        case 'braked':
          return [line('driver', driver[event.why])];
        case 'tugged':
          return [line('grandma', grandma.tugged)];
        case 'driverAnnoyed':
          return [line('driver', driver.impatient)];
        case 'beatDone': {
          const options = answers[event.beat.who][event.beat.action];
          return options ? [line(event.beat.who, options)] : [];
        }
        case 'journeyFinished': {
          const { exit, slammed } = event.outcome;
          if (exit === 'out') return [line('driver', slammed ? doorClosed.slammed : doorClosed.gently)];
          return [...(exit === 'carriedOff' ? [line('driver', driver.leaves)] : []), line('grandma', grandma.keepsYou)];
        }
        default:
          return [];
      }
    },

    /** Grandma watches the road for us, but only once per ride. */
    onTheWay({ ride }: JourneyState): Line[] {
      if (ride.phase !== 'driving') return [];
      const left = ride.stopPosition - ride.position;
      if (!said.almostThere && left < config.remembersFrom) {
        said.almostThere = true;
        return [line('grandma', grandma.almostThere)];
      }
      if (!said.passing && left < -config.stopTolerance) {
        said.passing = true;
        return [line('grandma', grandma.passing)];
      }
      return [];
    },
  };
}
export type Narrator = ReturnType<typeof createNarrator>;
