import * as THREE from 'three';
import type { Beat, Character, Passenger } from '../game/types';
import type { Speaker } from '../dialogue/speakers';
import { cast, extras } from './cast';
import { ball, clamp, Model } from './kit';
import type { Materials } from './materials';
import { createExtra, createPerson } from './person';
import { createBackpack, createBag, createHeadphones, createPhone, createPotatoes, VAN } from './van';

type Person = ReturnType<typeof createPerson>;

/** Where the standing passengers are, as distances to the front. */
export const SLOTS = [1.95, 2.62, 3.2] as const;
const AISLE = 0.2;
const SEAT = 0.5;
/** Grandma sits on her coat, so that nothing escapes her. */
const HIGH_SEAT = 0.6;
const GRANDMA = { x: -0.24, z: -1.16, turn: 0.38 };
const DRIVER = { x: VAN.driver.x, z: -VAN.driver.d };

/** Seats taken by people who only sway and stare. */
const taken: readonly (readonly [x: number, d: number])[] = [
  [0.65, 1.14], [-0.65, 0.42], [-0.65, 1.14], [0.65, 1.86], [-0.65, 1.86], [0.65, 2.58], [-0.65, 2.58],
];

export function createPeople(m: Materials) {
  const root = new THREE.Group();
  const people = Object.fromEntries(
    (Object.keys(cast) as Character[]).map((name) => {
      const start =
        name === 'grandma' ? { ...GRANDMA, seatHeight: HIGH_SEAT }
        : name === 'driver' ? { ...DRIVER, turn: Math.PI, seatHeight: SEAT + 0.04 }
        : { x: AISLE, z: -SLOTS[0] };
      return [name, createPerson(cast[name], m, start)];
    }),
  ) as Record<Character, Person>;
  for (const { root: body, armGroup } of Object.values(people)) root.add(body, armGroup);

  const seated = taken.map(([x, d], i) => {
    const looks = extras[i % extras.length] ?? cast.sleeper;
    // Short people sit on the right, so that the stop can be seen above their heads.
    return createExtra(x > 0 ? { ...looks, height: 1.38 } : looks, m, x, -d, SEAT - (x > 0 ? 0.06 : 0));
  });
  for (const { root: body } of seated) root.add(body);

  people.backpackMan.hips.add(createBackpack(m));
  people.backpackMan.head.add(createHeadphones(m));
  const phone = createPhone(m);
  phone.position.set(-0.155, -0.02, 0.04);
  people.phoneLady.head.add(phone);
  const potatoes = createPotatoes(m);
  const bags = { red: createBag(m, 'red'), blue: createBag(m, 'blue') };
  const apple = new Model()
    .add(m.eyes, ball([0.078, 0.072, 0.078]), '#c22a22')
    .add(m.hair, ball([0.008, 0.03, 0.008]), '#4b3020', { at: [0, 0.042, 0] })
    .build({ casts: true });
  root.add(potatoes, bags.red, bags.blue, apple);

  let crowd: readonly Passenger[] = [];
  const passed = new Set<Character>();
  const noticed = new Set<Character>();
  let mood = { driver: 0, seconds: 0 };

  const slotOf = (who: Character) => SLOTS[crowd.indexOf(who as Passenger)] ?? SLOTS[0];

  /** How each passenger stands before anyone speaks to them. */
  function takePlace(who: Passenger) {
    const { pose } = people[who];
    const d = slotOf(who);
    Object.assign(pose, { x: AISLE, z: -d, turn: 0, lean: 0, bow: 0, headTurn: 0, headNod: 0, headTilt: 0, anger: 0, mouth: 0, lookX: 0, lookY: 0, eyes: 1 });
    people[who].hold('left', { space: 'van', at: [VAN.rack.inner, 1.74, -d + 0.1] });
    people[who].hold('right', null);
    if (who === 'backpackMan') {
      pose.turn = Math.PI + 0.25;
      pose.eyes = 0.55;
      people[who].hold('left', { space: 'van', at: [-VAN.rack.inner, 1.74, -d - 0.05] });
    } else if (who === 'phoneLady') {
      pose.turn = 0.55;
      people[who].hold('right', { space: 'head', at: [-0.17, -0.05, 0.05] });
    } else if (who === 'potatoMan') {
      pose.turn = 0.12;
      people[who].hold('right', { space: 'van', at: [-VAN.rack.inner, 1.74, -d + 0.1] });
    } else if (who === 'sleeper') {
      Object.assign(pose, { turn: -0.25, headNod: 0.34, headTilt: 0.36, eyes: 0, lean: 0.06, mouth: 0.25 });
    } else {
      Object.assign(pose, { turn: 1.0, anger: -0.7, eyes: 1.15 });
    }
  }

  function lookAt(who: Character, x: number, z: number, most = 1.15) {
    const { pose } = people[who];
    const wanted = Math.atan2(x - pose.x, z - pose.z) - pose.turn;
    pose.headTurn = clamp(Math.atan2(Math.sin(wanted), Math.cos(wanted)), -most, most);
  }

  return {
    root,
    people,

    start(next: readonly Passenger[]) {
      crowd = next;
      passed.clear();
      noticed.clear();
      mood = { driver: 0, seconds: 0 };
      root.visible = true;
      for (const one of seated) one.root.visible = true;
      for (const [name, one] of Object.entries(people) as [Character, Person][]) {
        const isHere = name === 'grandma' || name === 'driver' || crowd.includes(name);
        one.root.visible = one.armGroup.visible = isHere;
      }
      for (const who of crowd) takePlace(who);

      Object.assign(people.grandma.pose, { ...GRANDMA, lean: 0, bow: 0.05, headNod: 0, headTilt: 0.06, anger: -0.25, mouth: 0, eyes: 1 });
      people.grandma.legs.visible = true;
      people.grandma.hold('left', { space: 'van', at: [0, 1.12, -0.9] });
      people.grandma.hold('right', { space: 'body', at: [-0.22, 0.62, 0.08] });
      Object.assign(people.driver.pose, { ...DRIVER, turn: Math.PI, headTurn: 0, headNod: 0, anger: 0.5, eyes: 0.75, lean: 0 });
      people.driver.hold('left', { space: 'van', at: [-0.6, 1.04, -4.03] });
      people.driver.hold('right', { space: 'van', at: [-0.24, 1.04, -4.03] });

      bags.blue.position.set(AISLE + 0.02, 0, -1.02);
      bags.red.position.set(AISLE - 0.02, 0, -1.47);
      const hasPotatoes = crowd.includes('potatoMan');
      potatoes.visible = hasPotatoes;
      potatoes.position.set(AISLE - 0.12, 0, -slotOf('potatoMan') + 0.34);
      apple.visible = false;
      for (const one of Object.values(people)) one.settle();
    },

    /** Everyone reacts to what the player just did. */
    react({ who, action }: Beat) {
      const { pose } = people[who];
      noticed.add(who);
      const faceUs = { headNod: 0, headTilt: 0, lookX: 0, lookY: 0 };
      if (action === 'squeeze' && who !== 'grandma') {
        passed.add(who);
        // Once we are through, nobody's arm is in our way.
        people[who].hold('left', null);
        if (who !== 'phoneLady') people[who].hold('right', { space: 'van', at: [-VAN.rack.inner, 1.74, -slotOf(who) + 0.1] });
        return;
      }
      if (who === 'grandma') {
        if (action === 'excuse') Object.assign(pose, faceUs, { anger: -1, eyes: 1.2, bow: 0.12 });
        if (action === 'nod') {
          Object.assign(pose, { anger: 0.35, headTilt: 0.14, bow: 0.05 });
          people.grandma.hold('right', { space: 'body', at: [-0.2, 1.24, 0.27] });
        }
        if (action === 'squeeze') Object.assign(pose, { anger: 0.9, headNod: 0.2, bow: 0.18 });
        if (action === 'tug') {
          passed.add(who);
          Object.assign(pose, { anger: 0.2, headNod: 0.05, headTilt: -0.12 });
          people.grandma.hold('right', { space: 'body', at: [-0.22, 0.62, 0.08] });
        }
      } else if (who === 'driver') {
        Object.assign(pose, faceUs, { turn: 2.1, anger: action === 'pay' ? 0.7 : 0.25, eyes: 0.9 });
        people.driver.hold('right', action === 'pay' ? { space: 'van', at: [-0.02, 1.2, -3.5] } : { space: 'van', at: [-0.12, 1.28, -3.3] });
      } else if (action === 'excuse' && who === 'backpackMan') {
        // He only moves to the music.
        pose.headTilt = 0.2;
      } else if (action === 'excuse' && who === 'sleeper') {
        pose.headTilt = -0.3;
      } else {
        Object.assign(pose, faceUs, { turn: 0.15, eyes: 1.15, anger: -0.9, lean: 0 });
        if (who === 'potatoMan') Object.assign(pose, { anger: -0.2, eyes: 0.9 });
        if (who === 'phoneLady') {
          pose.anger = 0.3;
          people[who].hold('left', { space: 'body', at: [0.14, 1.34, 0.3] });
        }
        if (who === 'backpackMan') people[who].hold('left', { space: 'head', at: [0.17, 0, 0] });
      }
    },

    /** The driver shows what he thinks of us, in the mirror and over his shoulder. */
    driverMood(anger: number, seconds: number) {
      mood = { driver: anger, seconds };
    },

    /** Grandma has adopted us. */
    offerApple() {
      Object.assign(people.grandma.pose, { ...GRANDMA, anger: -0.55, headTilt: 0.16, headNod: 0, bow: 0.06, eyes: 1.05, mouth: 0.1 });
      people.grandma.hold('right', { space: 'van', at: [0.02, 1.17, -0.8] });
      apple.position.set(0.025, 1.25, -0.76);
      apple.visible = true;
    },

    /** Only grandma is seen from outside: she leans out of the window and waves. */
    leanOut() {
      for (const one of seated) one.root.visible = false;
      for (const [name, one] of Object.entries(people)) one.root.visible = one.armGroup.visible = name === 'grandma';
      potatoes.visible = bags.red.visible = bags.blue.visible = apple.visible = false;
      people.grandma.legs.visible = false;
      Object.assign(people.grandma.pose, { x: 0.6, z: -1.3, turn: 1.0, bow: 0.62, headTurn: 0, headNod: -0.4, headTilt: 0.1, anger: -0.6, eyes: 1.1, mouth: 0.7 });
      people.grandma.hold('right', { space: 'van', at: [1.05, 0.84, -1.05] });
      people.grandma.settle();
    },
    insideAgain() {
      bags.red.visible = bags.blue.visible = true;
    },

    /** Shows a line being spoken. */
    talk(who: Speaker, seconds: number) {
      const speaker = who === 'crowd' ? crowd[0] : who === 'neighbour' ? undefined : who;
      if (speaker) people[speaker].talk(seconds);
    },

    /** Where the head of a speaker is, for the speech bubble. */
    headOf(who: Speaker, point: THREE.Vector3) {
      const speaker = who === 'crowd' ? crowd[0] : who;
      const head = speaker === 'neighbour' || !speaker ? seated[0]?.root : people[speaker].head;
      head?.getWorldPosition(point);
      if (speaker === 'neighbour') point.y += 0.82;
      return point;
    },

    update(seconds: number, time: number, van: { sway: number; jolt: number }, us: THREE.Vector3, facing: Beat | undefined, squeeze: number, tugged: number, outside: boolean) {
      for (const who of crowd) {
        const { pose } = people[who];
        const d = slotOf(who);
        // People flatten themselves against the seats for as long as we push.
        const isPassing = facing?.who === who && facing.action === 'squeeze';
        const room = passed.has(who) ? 0.27 : isPassing ? 0.06 + squeeze * 0.14 : 0;
        pose.x = AISLE - room;
        pose.z = -d;
        if (noticed.has(who) && !(who === 'sleeper' && passed.has(who))) lookAt(who, us.x, us.z, 1.3);
        if (isPassing) {
          pose.turn = 0.15 + squeeze * 1.1;
          if (squeeze > 0 && who !== 'backpackMan') people[who].hold('left', null);
        }
        if (who === 'sleeper' && passed.has(who)) Object.assign(pose, { eyes: 0, headNod: 0.34, headTilt: 0.3, mouth: 0.25 });
        if (who === 'phoneLady' && !noticed.has(who)) {
          pose.headTurn = Math.sin(time * 0.9) * 0.4;
          pose.anger = Math.sin(time * 1.7) * 0.7;
          if (!people[who].isTalking() && Math.sin(time * 0.8) > 0) people[who].talk(0.5);
        }
        if (who === 'backpackMan' && !passed.has(who) && pose.turn > 2) pose.headNod = 0.12 + Math.sin(time * 9) * 0.09;
        if (who === 'lateMan' && !noticed.has(who)) pose.headTurn = Math.sin(time * 1.3) * 0.7;
      }

      const { grandma, driver } = people;
      if (outside) {
        lookAt('grandma', us.x, us.z, 0.9);
        grandma.hold('left', { space: 'van', at: [1.2, 1.5 + Math.sin(time * 9) * 0.03, -1.72 + Math.sin(time * 9) * 0.1] });
      } else {
        lookAt('grandma', us.x, us.z);
        grandma.pose.turn = GRANDMA.turn + (passed.has('grandma') ? 0.5 : 0);
        mood.seconds -= seconds;
        if (!noticed.has('driver')) {
          const isCross = mood.seconds > 0;
          driver.pose.anger = isCross ? mood.driver : 0.35;
          driver.pose.headTurn = isCross ? -0.5 : Math.sin(time * 0.5) * 0.15;
          driver.pose.eyes = isCross ? 1.05 : 0.75;
        } else lookAt('driver', us.x, us.z);
      }
      bags.blue.rotation.z = tugged * Math.sin(time * 40) * 0.25;
      bags.blue.position.y = tugged * 0.12;

      for (const one of Object.values(people)) if (one.root.visible) one.update(seconds, van.sway, van.jolt);
      seated.forEach((one, i) => one.root.visible && one.update(seconds, van.sway, van.jolt, noticed.size > 0 && i % 2 ? 0.9 : 0));
    },
  };
}
