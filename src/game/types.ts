/** How a ride ended, judged by where the player got off. */
export type RideResult = 'tooEarly' | 'atStop' | 'tooFar';

/**
 * A complete snapshot of one ride. Distances are in metres from the start of the
 * ride, and speeds are in metres per second.
 *
 * `result` exists only when the phase is 'finished', so TypeScript will not let
 * us read a result from a ride that is still going.
 */
export type RideState = {
  readonly position: number;
  readonly speed: number;
  readonly stopPosition: number;
} & (
  | { readonly phase: 'driving' }
  | { readonly phase: 'braking' }
  | { readonly phase: 'finished'; readonly result: RideResult }
);

/** Something the player did. Loudness goes from 0 (silent) to 1 (loudest). */
export type Command = { readonly type: 'shout'; readonly loudness: number };

/** Something that just happened, for the UI to react to once. */
export type GameEvent =
  | { readonly type: 'driverHeard' }
  | { readonly type: 'driverDidNotHear' }
  | { readonly type: 'rideFinished'; readonly result: RideResult };

export type StepResult = {
  readonly state: RideState;
  readonly events: readonly GameEvent[];
};
