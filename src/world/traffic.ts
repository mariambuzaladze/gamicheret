/** Cars, taxis and other marshrutkas on the road. They are scenery and never affect the rules. */

export type VehicleKind = 'car' | 'taxi' | 'marshrutka';
export type Vehicle = {
  readonly kind: VehicleKind;
  readonly colour: string;
  /** Sideways place on the road, in metres. We are at 0. */
  readonly x: number;
  readonly oncoming: boolean;
  /** Its rear end, on the same scale as the ride's position. */
  at: number;
  speed: number;
  /** The speed it would like to go. */
  readonly wish: number;
};

export type Traffic = {
  readonly vehicles: readonly Vehicle[];
  /** Moves everyone. `position` and `speed` are those of our marshrutka. */
  advance(seconds: number, position: number, speed: number): void;
};

/** The lanes, from ours to the far side. None is on the side of the bus stop. */
export const LANES = { ours: 0, beside: -2.7, oncoming: -5.3 };

/** The front bumper is this far ahead of the door, plus a little room. */
const KEEP_AHEAD = 9;
const LENGTH = 5.5;
const BEHIND = 25;
const AHEAD = 150;

const COLOURS = ['#e9e4da', '#4f8fa3', '#c8453d', '#6d7480', '#2f6b58', '#2d2730', '#b9a27a'];

export function createTraffic(random: () => number): Traffic {
  const between = (low: number, high: number) => low + random() * (high - low);

  function vehicle(x: number, at: number, wish: number): Vehicle {
    const dice = random();
    const kind: VehicleKind = dice < 0.5 ? 'car' : dice < 0.78 ? 'taxi' : 'marshrutka';
    const colour = COLOURS[Math.floor(random() * COLOURS.length)] ?? '#e9e4da';
    return { kind, colour, x, oncoming: x === LANES.oncoming, at, speed: wish, wish };
  }

  const vehicles: Vehicle[] = [vehicle(LANES.ours, between(20, 32), 13)];
  for (let i = 0; i < 6; i++) vehicles.push(vehicle(LANES.beside, -12 + i * between(17, 24), between(8, 17)));
  for (let i = 0; i < 8; i++) vehicles.push(vehicle(LANES.oncoming, 10 + i * between(14, 20), -9));

  /** The next vehicle ahead in the same lane, if it is close. */
  const blockedBy = (one: Vehicle) =>
    vehicles.find(
      (other) => other !== one && other.x === one.x && other.at >= one.at && other.at - one.at < LENGTH + 3,
    );

  return {
    vehicles,

    advance(seconds, position, speed) {
      for (const one of vehicles) {
        if (one.x === LANES.ours) {
          // The car in front keeps its distance from us, and drives away when we stop.
          const gap = one.at - position;
          one.speed = Math.max(9, speed + (24 - gap) * 0.4);
          one.at = Math.max(one.at + one.speed * seconds, position + KEEP_AHEAD);
        } else {
          const front = one.oncoming ? undefined : blockedBy(one);
          one.speed = front ? Math.min(one.wish, front.speed) : one.wish;
          one.at += one.speed * seconds;
        }
        recycle(one, position);
      }
    },
  };

  /** Anyone who leaves the picture comes back at the other end, behind the last one there. */
  function recycle(one: Vehicle, position: number) {
    const lane = vehicles.filter((other) => other !== one && other.x === one.x).map(({ at }) => at);
    if (one.at < position - BEHIND) one.at = Math.max(position + AHEAD - 20, ...lane) + between(12, 24);
    else if (one.at > position + AHEAD + 60 && !one.oncoming) {
      one.at = Math.min(position - BEHIND + 12, ...lane) - LENGTH - 4;
      if (one.at < position - BEHIND) one.at = Math.max(position + AHEAD, ...lane) + 12;
    }
  }
}
