import { config } from './config';
import type { JourneyPlan, Passenger } from './types';

/** Everyone who may stand in the aisle. */
export const everyone: readonly Passenger[] = [
  'backpackMan',
  'phoneLady',
  'potatoMan',
  'sleeper',
  'lateMan',
];

/**
 * Makes up a new journey. `random` returns numbers from 0 to 1, like `Math.random`.
 * It is passed in so that tests can choose the numbers themselves.
 */
export function planJourney(random: () => number): JourneyPlan {
  const { min, max } = config.stopDistance;
  const speeds = Object.values(config.speeds);
  const left = [...everyone];
  const crowd: Passenger[] = [];
  while (crowd.length < config.exit.crowd) {
    crowd.push(...left.splice(Math.floor(random() * left.length), 1));
  }
  return {
    stopPosition: min + random() * (max - min),
    speed: speeds[Math.floor(random() * speeds.length)] ?? config.speeds.normal,
    crowd,
  };
}
