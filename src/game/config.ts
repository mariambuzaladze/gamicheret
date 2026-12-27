/** The numbers that decide how the game feels. Distances in metres, times in seconds. */
export const config = {
  /** The driver's moods, in m/s. 11 m/s is about 40 km/h. */
  speeds: { calm: 9.5, normal: 11, hurried: 13 },

  /** How quickly the marshrutka slows down, in m/s². */
  braking: 5,

  /** The stop is somewhere between these distances from the start. */
  stopDistance: { min: 190, max: 250 },

  /** Half the length of the stop: stopping this far before or after still counts. */
  stopTolerance: 14,

  /** A shout this much too early is still fine: the driver remembers and stops at the stop. */
  remembersFrom: 75,

  /** The driver only argues about shouts before that. After this many, he brakes on the spot. */
  patienceForEarlyShouts: 3,

  /** How far past the stop the driver still listens. */
  listensAfter: 50,

  /** The quietest shout the driver can hear, from 0 to 1. */
  hearingThreshold: 0.45,

  exit: {
    /** How many standing passengers are between grandma and the driver. */
    crowd: 3,
    /** How long pushing through a gap takes, and how fast the player is pushed back. */
    squeeze: 1.5,
    slipBack: 0.5,
    /** How many pulls free a caught bag. */
    tugs: 3,
    /** Holding the door this long closes it gently. Less slams it. */
    gentleDoor: 0.7,
    /** Doing nothing for this long annoys the driver, and then makes him leave. */
    annoyedAfter: 8,
    leavesAfter: 18,
  },
} as const;
