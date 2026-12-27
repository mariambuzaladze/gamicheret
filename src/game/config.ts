/** The numbers that decide how the game feels. Change these to tune difficulty. */
export const config = {
  /** Normal driving speed in m/s. 12 m/s is about 43 km/h. */
  cruiseSpeed: 12,

  /** How quickly the marshrutka slows down, in m/s². Lower means a longer stop. */
  braking: 4,

  /** Distance from the start of the ride to the player's stop, in metres. */
  stopPosition: 200,

  /** How far from the stop, before or after, still counts as "at the stop". */
  stopTolerance: 6,

  /** The quietest shout the driver can hear, from 0 to 1. */
  hearingThreshold: 0.5,
} as const;
