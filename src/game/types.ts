/* ---------- The ride: getting the driver to stop ---------- */

/** Where the marshrutka came to rest. 'missed' means it never stopped. */
export type RideResult = 'early' | 'atStop' | 'late' | 'missed';

/**
 * A snapshot of one ride. `position` is where the door is, in metres from the start.
 * `result` exists only when the ride is finished, so it cannot be read too soon.
 */
export type RideState = {
  readonly position: number;
  readonly speed: number;
  readonly stopPosition: number;
  /** Shouts that came far too early. */
  readonly earlyShouts: number;
} & (
  | { readonly phase: 'driving' }
  /** The driver heard, and will brake when the stop is near enough. */
  | { readonly phase: 'agreed' }
  | { readonly phase: 'braking' }
  | { readonly phase: 'finished'; readonly result: RideResult }
);

/** The player shouted. Loudness goes from 0 (silent) to 1 (loudest). */
export type Shout = { readonly type: 'shout'; readonly loudness: number };

export type RideEvent =
  | { readonly type: 'notHeard' }
  /** Far too early: the driver argues and drives on. */
  | { readonly type: 'argued' }
  | { readonly type: 'agreed' }
  | { readonly type: 'braked'; readonly why: 'inTime' | 'annoyed' | 'tooLate' }
  | { readonly type: 'rideFinished'; readonly result: RideResult };

/* ---------- The exit: squeezing through the crowd ---------- */

/** Who can stand between grandma and the driver. */
export type Passenger = 'backpackMan' | 'phoneLady' | 'potatoMan' | 'sleeper' | 'lateMan';
export type Character = Passenger | 'grandma' | 'driver';

/**
 * What the one button does right now.
 * - Words are said with a tap.
 * - 'squeeze' has to be held, and letting go slips back.
 * - 'tug' needs several taps.
 * - 'door' closes gently when held, and slams when tapped.
 */
export type Action =
  | 'excuse'
  | 'excuseLouder'
  | 'letMePass'
  | 'nod'
  | 'nudge'
  | 'pay'
  | 'thanks'
  | 'squeeze'
  | 'tug'
  | 'door';

export type Beat = {
  readonly who: Character;
  readonly action: Action;
  /** How long the reaction plays before the button comes back. */
  readonly reaction: number;
};

export type ExitState = {
  readonly beats: readonly Beat[];
  /** The beat being played. Equal to `beats.length` when it is over. */
  readonly index: number;
  /** How far the current squeeze, tug or door has got, from 0 to 1. */
  readonly progress: number;
  readonly pressed: boolean;
  /** Seconds left of the last reaction. Until then the button waits. */
  readonly busy: number;
  /** Seconds since the player last did something. */
  readonly idle: number;
  readonly result: 'out' | 'carriedOff' | null;
  readonly slammed: boolean;
};

export type Press = { readonly type: 'press' };
export type Release = { readonly type: 'release' };

export type ExitEvent =
  | { readonly type: 'beatDone'; readonly beat: Beat; readonly index: number }
  | { readonly type: 'tugged'; readonly beat: Beat }
  | { readonly type: 'slipped'; readonly beat: Beat }
  | { readonly type: 'driverAnnoyed' };

/* ---------- The journey: the ride, then the exit ---------- */

/** What is different about each journey. */
export type JourneyPlan = {
  readonly stopPosition: number;
  readonly speed: number;
  /** The standing passengers, from the back of the van to the front. */
  readonly crowd: readonly Passenger[];
};

/** How it all went. The UI turns this into a joke. */
export type Outcome = {
  readonly stopped: RideResult;
  readonly exit: 'out' | 'carriedOff' | null;
  readonly slammed: boolean;
};

export type JourneyState = {
  readonly stage: 'riding' | 'leaving' | 'finished';
  readonly ride: RideState;
  readonly exit: ExitState;
};

export type Command = Shout | Press | Release;

/** Something that just happened, for the UI to react to once. */
export type GameEvent =
  | RideEvent
  | ExitEvent
  | { readonly type: 'journeyFinished'; readonly outcome: Outcome };

/** What every rule function returns: the new state, and what happened on the way. */
export type StepResult<State, Event> = {
  readonly state: State;
  readonly events: readonly Event[];
};
