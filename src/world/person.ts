import * as THREE from 'three';
import { ball, box, clamp, ease, lerp, loft, mix, Model, sculpt, smoothstep, stick, tube, type Tint, type Vec } from './kit';
import type { Materials } from './materials';

/** How a person looks. Everyone is built from the same recipe with different amounts. */
export type Looks = {
  height: number;
  /** Shoulder and belly width, where 1 is average. */
  shoulders: number;
  belly: number;
  skin: Tint;
  head: { wide: number; tall: number; jaw: number; cheeks: number };
  nose: { long: number; wide: number };
  brows: { colour: Tint; thick: number };
  hair: { style: 'short' | 'long' | 'balding' | 'bun' | 'none'; colour: Tint };
  hat?: { style: 'flat' | 'beanie' | 'scarf'; colour: Tint };
  moustache?: Tint;
  stubble?: boolean;
  wrinkles?: boolean;
  lipstick?: Tint;
  top: { colour: Tint; wool?: boolean; collar?: Tint; open?: Tint };
  trousers: Tint;
  /** The corners of the mouth: down is negative. */
  mouth: number;
  /** Heavy eyelids, from 0 (wide awake) to 1. */
  sleepy: number;
};

/** What a person is doing right now. The body moves towards this smoothly. */
export type Pose = {
  /** Where they stand and which way they face. 0 is towards the back of the van. */
  x: number;
  z: number;
  turn: number;
  lean: number;
  bow: number;
  headTurn: number;
  headNod: number;
  headTilt: number;
  /** -1 is raised in surprise, 1 is furious. */
  anger: number;
  /** 0 is closed and 1 is wide open. */
  eyes: number;
  mouth: number;
  lookX: number;
  lookY: number;
};

export type Hold = { readonly space: 'body' | 'van' | 'head'; readonly at: Vec };
const DOWN = { left: { space: 'body', at: [0.27, 0.72, 0.06] }, right: { space: 'body', at: [-0.27, 0.72, 0.06] } } as const;

const HEAD = 0.155;

function makeHead(looks: Looks, m: Materials) {
  const { head, nose, hair, hat, skin } = looks;
  const model = new Model();
  const blush = mix(skin, '#c4503c', 0.42);
  const dark = mix(skin, '#6b3324', 0.38);
  const wide = HEAD * head.wide;
  const tall = HEAD * 1.2 * head.tall;

  /** Turns a point on a ball into a point on this person's head. */
  const shape = (p: THREE.Vector3) => {
    const down = clamp(-p.y, 0, 1);
    const front = clamp(p.z, 0, 1);
    const cheek = Math.exp(-(((p.y + 0.28) / 0.3) ** 2)) * head.cheeks * 0.13;
    const width = 1 - down * down * (1 - head.jaw) * 0.62 + cheek * (0.4 + front);
    // Eye sockets, then a chin.
    const socket = Math.exp(-(((Math.abs(p.x) - 0.38) / 0.24) ** 2) - ((p.y - 0.1) / 0.2) ** 2) * front * 0.09;
    const chin = Math.exp(-((p.x / 0.4) ** 2) - ((p.y + 0.86) / 0.26) ** 2) * 0.16;
    p.set(p.x * wide * width, p.y * tall, p.z * HEAD * (1.04 - socket + chin * front + cheek * 0.5));
  };

  const skull = sculpt(new THREE.SphereGeometry(1, 40, 30), shape);
  model.add(m.skin, skull, (x, y, z) => {
    const cheeks = Math.exp(-(((Math.abs(x) - wide * 0.62) / 0.045) ** 2) - ((y + 0.035) / 0.04) ** 2) * (z > 0 ? 1 : 0);
    const beard = looks.stubble ? smoothstep(-y, 0.03, 0.09) * smoothstep(z, -0.02, 0.06) : 0;
    return mix(skin, blush, cheeks * 0.8).lerp(new THREE.Color('#5b4a48'), beard * 0.42);
  });

  // The nose does most of the acting in Georgia.
  const front = HEAD * 1.0;
  const tip = front + 0.02 + nose.long * 0.026;
  model.add(m.skin, ball([0.034 * nose.wide, 0.1, 0.06]), skin, { at: [0, 0.012, front - 0.004], turn: [-0.28, 0, 0] });
  model.add(m.skin, ball([0.058 * nose.wide, 0.05, 0.056]), mix(skin, blush, 0.55), { at: [0, -0.034, tip - 0.018] });
  for (const s of [-1, 1]) {
    model.add(m.skin, ball([0.032, 0.03, 0.036]), mix(skin, blush, 0.4), { at: [s * 0.022 * nose.wide, -0.04, tip - 0.03] });
    model.add(m.skin, ball([0.034, 0.075, 0.05]), mix(skin, blush, 0.3), { at: [s * (wide + 0.004), 0, -0.01], turn: [0, s * 0.35, 0] });
    if (looks.wrinkles) {
      const line = (points: Vec[], r = 0.0022) => model.add(m.skin, tube(points.map(([x, y, z]) => [x * s, y, z]), r, 5), dark);
      line([[0.035, -0.045, front + 0.006], [0.058, -0.075, front - 0.018], [0.06, -0.1, front - 0.034]]);
      line([[0.03, -0.004, front - 0.004], [0.055, -0.016, front - 0.012], [0.08, -0.006, front - 0.034]]);
      line([[0.1, 0.03, front - 0.07], [0.115, 0.04, front - 0.09]], 0.002);
      line([[0.1, 0.018, front - 0.07], [0.117, 0.014, front - 0.09]], 0.002);
    }
  }
  if (looks.wrinkles) {
    for (const y of [0.092, 0.108]) {
      model.add(m.skin, tube([[-0.06, y, front - 0.022], [0, y + 0.006, front - 0.008], [0.06, y, front - 0.022]], 0.002, 5), dark);
    }
  }

  // Hair and hats are shells around the same head, hidden inside it where there is none.
  const shell = (covers: (p: THREE.Vector3) => number, thick: number, extra?: (p: THREE.Vector3) => void) =>
    sculpt(new THREE.SphereGeometry(1, 44, 32), (p) => {
      const cover = covers(p);
      const from = p.clone();
      shape(p);
      p.multiplyScalar(lerp(0.9, thick, cover));
      if (cover > 0.5) extra?.(p);
      if (cover <= 0.5 && from.z > 0) p.z -= 0.012;
    });
  const hairline = (p: THREE.Vector3) => smoothstep(p.y * 1.25 - p.z * 0.76 + 0.08, -0.06, 0.1) * smoothstep(p.y, -0.78, -0.58);

  if (hair.style !== 'none' && hat?.style !== 'scarf') {
    const covers = hair.style === 'balding'
      ? (p: THREE.Vector3) => hairline(p) * smoothstep(-p.y, -0.32, -0.12)
      : hairline;
    model.add(m.hair, shell(covers, 1.1, (p) => {
      p.x += Math.sin(p.y * 90 + p.z * 40) * 0.0022;
      p.y += Math.sin(p.x * 80) * 0.0022;
    }), hair.colour);
  }
  if (hair.style === 'long') {
    model.add(m.hair, loft([
      { y: -0.32, w: 0.02, d: 0.02, z: -0.09 }, { y: -0.27, w: 0.15, d: 0.05, z: -0.085 },
      { y: -0.1, w: 0.172, d: 0.085, z: -0.06 }, { y: 0.06, w: 0.162, d: 0.1, z: -0.04 }, { y: 0.14, w: 0.1, d: 0.06, z: -0.03 },
    ]), hair.colour);
    for (const s of [-1, 1]) {
      model.add(m.hair, tube([[s * 0.09, 0.15, 0.07], [s * 0.155, 0.07, 0.075], [s * 0.165, -0.08, 0.04], [s * 0.15, -0.23, 0.03]], 0.03), hair.colour);
      model.add(m.hair, ball([0.062, 0.062, 0.062]), hair.colour, { at: [s * 0.09, 0.15, 0.07] });
      model.add(m.hair, ball([0.06, 0.08, 0.06]), hair.colour, { at: [s * 0.15, -0.23, 0.03] });
    }
  }
  if (hair.style === 'bun') model.add(m.hair, ball([0.12, 0.11, 0.1]), hair.colour, { at: [0, 0.13, -0.13] });

  if (hat?.style === 'flat') {
    model.add(m.wool, shell((p) => smoothstep(p.y - p.z * 0.18, 0.24, 0.34), 1.16, (p) => { p.y *= 0.96; p.z *= 1.06; }), hat.colour);
    model.add(m.wool, ball([0.25 * head.wide, 0.022, 0.15]), mix(hat.colour, '#000', 0.2), { at: [0, 0.088, 0.135], turn: [0.22, 0, 0] });
  }
  if (hat?.style === 'beanie') {
    model.add(m.wool, shell((p) => smoothstep(p.y - p.z * 0.1, 0.18, 0.26), 1.14, (p) => { if (p.y > 0.1) p.y *= 1.12; }), hat.colour);
    model.add(m.wool, new THREE.TorusGeometry(HEAD * 1.04, 0.022, 10, 36), mix(hat.colour, '#000', 0.15), { turn: [Math.PI / 2 - 0.1, 0, 0], scale: [head.wide, 1, 1], at: [0, 0.055, 0] });
  }
  if (hat?.style === 'scarf') {
    const face = (p: THREE.Vector3) => (p.z > 0 ? (p.x / 0.8) ** 2 + ((p.y + 0.16) / 0.92) ** 2 : 9);
    model.add(m.scarf, shell((p) => smoothstep(face(p), 0.86, 1), 1.15, (p) => { p.y += Math.sin(p.x * 60 + p.z * 30) * 0.0025; }));
    model.add(m.scarf, loft([
      { y: -0.24, w: 0.13, d: 0.1, z: -0.03 }, { y: -0.16, w: 0.125, d: 0.12, z: -0.01 }, { y: -0.08, w: 0.15, d: 0.13, z: -0.02 }, { y: 0, w: 0.16, d: 0.13, z: -0.03 },
    ]));
    model.add(m.scarf, ball([0.07, 0.055, 0.05]), '#fff', { at: [0, -0.2, 0.115] });
    for (const s of [-1, 1]) {
      model.add(m.scarf, loft([{ y: -0.12, w: 0.035, d: 0.01 }, { y: -0.05, w: 0.026, d: 0.014 }, { y: 0, w: 0.012, d: 0.014 }], 12), '#fff', { at: [s * 0.03, -0.21, 0.125], turn: [-0.25, 0, s * 0.5] });
    }
  }
  if (looks.moustache) {
    for (const s of [-1, 1]) {
      model.add(m.hair, tube([[0, -0.062, front + 0.018], [s * 0.028, -0.066, front + 0.016], [s * 0.058, -0.084, front - 0.008]], 0.013), looks.moustache);
      model.add(m.hair, ball([0.026, 0.02, 0.02]), looks.moustache, { at: [s * 0.058, -0.086, front - 0.008] });
    }
  }
  return model.build({ casts: true, receives: true });
}

function makeFace(looks: Looks, m: Materials) {
  const face = new THREE.Group();
  const spread = 0.05 * Math.sqrt(looks.head.wide);
  const depth = HEAD * 0.86;

  const eyes = [-1, 1].map((side) => {
    const socket = new THREE.Group();
    socket.position.set(side * spread, 0.018, depth);
    const eye = new Model()
      .add(m.eyes, ball([0.062, 0.062, 0.062], 24), '#f6f0e6')
      .add(m.eyes, ball([0.034, 0.034, 0.014]), '#4a2c1c', { at: [0, 0, 0.0265] })
      .add(m.eyes, ball([0.017, 0.017, 0.01]), '#0d0808', { at: [0, 0, 0.0305] })
      .add(m.eyes, ball([0.007, 0.007, 0.005], 8), '#ffffff', { at: [0.007, 0.008, 0.0345] })
      .build();
    const half = new THREE.SphereGeometry(0.0368, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const lidColour = mix(looks.skin, '#8a4a38', 0.24);
    const upper = new Model().add(m.skin, half.clone(), lidColour)
      .add(m.hair, new THREE.TorusGeometry(0.0368, looks.lipstick ? 0.0034 : 0.0018, 6, 24, Math.PI), '#2a1a18', { turn: [Math.PI / 2, 0, 0] }).build();
    const lower = new Model().add(m.skin, half, lidColour, { turn: [Math.PI, 0, 0] }).build();
    socket.add(eye, upper, lower);
    face.add(socket);
    return { eye, upper, lower };
  });

  const brows = [-1, 1].map((side) => {
    const t = 0.008 * looks.brows.thick;
    const brow = new Model().add(m.hair, tube([[-0.034 * side, -0.003, 0.004], [0, 0.005, 0.006], [0.036 * side, -0.004, -0.012]], t, 7), looks.brows.colour, { scale: [1, 1, 0.7] }).build();
    brow.position.set(side * (spread + 0.003), 0.066, HEAD * 0.99);
    face.add(brow);
    return brow;
  });

  const mouth = new THREE.Group();
  const lip = looks.lipstick ?? mix(looks.skin, '#9c3f38', 0.6);
  const corner = looks.mouth * 0.016;
  const rim: Vec[] = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const x = Math.cos(a);
    return [x * 0.036, Math.sin(a) * 0.024 + corner * x * x, -0.012 * x * x];
  });
  const lips = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true), 40, looks.lipstick ? 0.0075 : 0.0052, 7);
  mouth.add(new Model()
    .add(m.skin, lips, lip)
    .add(m.eyes, ball([0.066, 0.042, 0.012]), '#3a0f12', { at: [0, corner * 0.3, -0.007] })
    .add(m.eyes, ball([0.05, 0.012, 0.012]), '#efe6d6', { at: [0, 0.013, -0.002] })
    .build());
  mouth.position.set(0, -0.092 * looks.head.tall, HEAD * 0.985);
  face.add(mouth);
  return { face, eyes, brows, mouth };
}

function makeBody(looks: Looks, m: Materials, isSeated: boolean) {
  const { shoulders, belly, top } = looks;
  const model = new Model();
  const cloth = top.wool ? m.wool : m.cloth;
  const hem = Math.max(belly, 1.1);
  const rings = [
    { y: -0.04, w: 0.165 * hem, d: 0.125 * hem },
    { y: 0.02, w: 0.185 * hem, d: 0.14 * hem },
    { y: 0.16, w: 0.18 * belly, d: 0.148 * belly, z: 0.012 * belly },
    { y: 0.36, w: 0.19 * shoulders, d: 0.132 * (0.5 + belly / 2) },
    { y: 0.48, w: 0.2 * shoulders, d: 0.115 },
    { y: 0.545, w: 0.14 * shoulders, d: 0.09, z: -0.008 },
    { y: 0.59, w: 0.068, d: 0.066 },
  ];
  const opening = (y: number) => 0.012 + 0.072 * smoothstep(y, 0.12, 0.54);
  model.add(cloth, loft(rings, top.open ? 96 : 24, top.open ? 14 : 5), (x, y, z) => {
    // An open jacket shows a V of the shirt underneath.
    const gap = opening(y);
    if (top.open && z > 0 && y > 0.1 && Math.abs(x) < gap) return mix(top.open, '#000', 0.25 * smoothstep(Math.abs(x), gap - 0.014, gap));
    return mix(top.colour, '#000', 0.24 * smoothstep(-y, -0.1, 0.04));
  });
  model.add(m.skin, loft([{ y: 0.52, w: 0.065, d: 0.065 }, { y: 0.68, w: 0.056, d: 0.06, z: 0.008 }], 16), mix(looks.skin, '#7a3b2a', 0.16));
  if (top.collar) model.add(cloth, new THREE.TorusGeometry(0.078, 0.024, 10, 28), top.collar, { at: [0, 0.578, 0], turn: [Math.PI / 2 + 0.16, 0, 0] });
  if (top.open) {
    // Lapels follow the opening over the chest and hide its edge.
    const surface = (x: number, y: number) => {
      const above = Math.max(1, rings.findIndex((ring) => ring.y >= y));
      const [a, b] = [rings[above - 1], rings[above]];
      if (!a || !b) return 0;
      const t = (y - a.y) / (b.y - a.y);
      return lerp(a.d, b.d, t) * Math.sqrt(Math.max(0, 1 - (x / lerp(a.w, b.w, t)) ** 2)) + lerp(a.z ?? 0, b.z ?? 0, t);
    };
    for (const s of [-1, 1]) {
      const edge = [0.09, 0.16, 0.24, 0.32, 0.4, 0.47, 0.53].map((y): Vec => [s * opening(y), y, surface(opening(y), y) + 0.004]);
      model.add(cloth, tube(edge, 0.0125), mix(top.colour, '#000', 0.16));
    }
  }
  const buttons = top.open || top.wool ? 4 : 0;
  for (let i = 0; i < buttons; i++) model.add(m.plastic, ball([0.018, 0.018, 0.01], 10), '#2d2226', { at: [0.066, 0.1 + i * 0.1, 0.152 * belly] });

  const legs = new Model();
  if (isSeated) {
    for (const s of [-1, 1]) {
      legs.add(m.cloth, stick([s * 0.09, 0.02, 0.02], [s * 0.1, 0.02, 0.4], 0.075), looks.trousers);
      legs.add(m.cloth, stick([s * 0.1, 0, 0.42], [s * 0.1, -0.4, 0.42], 0.055), looks.trousers);
    }
  } else {
    for (const s of [-1, 1]) {
      legs.add(m.cloth, loft([{ y: 0.05, w: 0.06, d: 0.065 }, { y: 0.45, w: 0.066, d: 0.07 }, { y: 0.8, w: 0.092, d: 0.1 }, { y: 0.92, w: 0.1, d: 0.11 }], 16), looks.trousers, { at: [s * 0.088, 0, 0] });
      legs.add(m.plastic, ball([0.11, 0.09, 0.27]), '#2b2422', { at: [s * 0.09, 0.04, 0.05] });
    }
  }
  return { torso: model.build({ casts: true, receives: true }), legs: legs.build({ casts: true, receives: true }) };
}

function makeArm(looks: Looks, m: Materials, side: number) {
  const cloth = looks.top.wool ? m.wool : m.cloth;
  const part = (r1: number, r2: number, length: number) =>
    loft([{ y: -0.03, w: 0.01, d: 0.01 }, { y: -0.018, w: r1 * 0.85, d: r1 * 0.85 }, { y: 0.02, w: r1, d: r1 }, { y: length * 0.6, w: (r1 + r2) / 2, d: (r1 + r2) / 2 }, { y: length, w: r2, d: r2 }, { y: length + 0.02, w: r2 * 0.5, d: r2 * 0.5 }], 16);
  const upper = new Model().add(cloth, part(0.07, 0.056, 0.28), looks.top.colour)
    .add(cloth, ball([0.158, 0.15, 0.158]), looks.top.colour, { at: [0, 0.012, 0] })
    .add(cloth, ball([0.118, 0.118, 0.118]), looks.top.colour, { at: [0, 0.28, 0] }).build({ casts: true, receives: true });
  const lower = new Model().add(cloth, part(0.056, 0.046, 0.24), looks.top.colour)
    .add(cloth, new THREE.TorusGeometry(0.044, 0.01, 8, 20), mix(looks.top.colour, '#000', 0.2), { turn: [Math.PI / 2, 0, 0], at: [0, 0.245, 0] }).build({ casts: true, receives: true });
  const hand = new Model();
  const skin = mix(looks.skin, '#b8583f', 0.12);
  hand.add(m.skin, box([0.082, 0.085, 0.042], 0.018), skin, { at: [0, 0.035, 0] });
  for (let i = 0; i < 4; i++) {
    const x = -0.03 + i * 0.02;
    hand.add(m.skin, tube([[x, 0.07, 0.004], [x, 0.108, 0.012], [x, 0.108, 0.044], [x, 0.078, 0.052]], 0.0115, 8), skin);
  }
  hand.add(m.skin, tube([[side * -0.036, 0.02, 0.01], [side * -0.055, 0.05, 0.03], [side * -0.035, 0.068, 0.05]], 0.0135, 8), skin);
  return { upper, lower, hand: hand.build({ casts: true }) };
}

const UP = new THREE.Vector3(0, 1, 0);
const UPPER = 0.3;
const LOWER = 0.27;

export type Person = ReturnType<typeof createPerson>;

/**
 * A person who can act. Set `pose`, `say` something, or give a hand something to hold,
 * and the body follows by itself. `seatHeight` makes them sit.
 */
export function createPerson(looks: Looks, m: Materials, start: { x: number; z: number; turn?: number; seatHeight?: number }) {
  const root = new THREE.Group();
  const isSeated = start.seatHeight !== undefined;
  const scale = looks.height / 1.72;
  const hips = new THREE.Group();
  hips.position.y = start.seatHeight ?? 0.9;
  const neck = new THREE.Group();
  neck.position.set(0, 0.7, 0.012);
  const head = new THREE.Group();
  // The head is a little too big, as in an animated film.
  head.position.y = 0.125;
  head.scale.setScalar(1.1);

  const { torso, legs } = makeBody(looks, m, isSeated);
  const { face, eyes, brows, mouth } = makeFace(looks, m);
  head.add(makeHead(looks, m), face);
  neck.add(head);
  hips.add(torso, neck);
  if (isSeated) legs.position.y = start.seatHeight ?? 0;
  root.add(legs, hips);
  root.scale.setScalar(scale);
  root.traverse((object) => (object.frustumCulled = false));

  const arms = { left: makeArm(looks, m, 1), right: makeArm(looks, m, -1) };
  const armGroup = new THREE.Group();
  for (const { upper, lower, hand } of Object.values(arms)) armGroup.add(upper, lower, hand);
  armGroup.traverse((object) => (object.frustumCulled = false));

  const pose: Pose = {
    x: start.x, z: start.z, turn: start.turn ?? 0, lean: 0, bow: 0, headTurn: 0, headNod: 0, headTilt: 0,
    anger: 0, eyes: 1 - looks.sleepy * 0.6, mouth: 0, lookX: 0, lookY: 0,
  };
  const now: Pose = { ...pose };
  const pace: Record<keyof Pose, number> = {
    x: 4.5, z: 4.5, turn: 5, lean: 5, bow: 5, headTurn: 8, headNod: 8, headTilt: 7, anger: 11, eyes: 14, mouth: 18, lookX: 16, lookY: 16,
  };
  const holds: Record<'left' | 'right', Hold> = { left: DOWN.left, right: DOWN.right };
  const reach = { left: new THREE.Vector3(), right: new THREE.Vector3() };
  let isPlaced = false;
  let time = start.x * 7 + start.z * 13;
  let blinkIn = 1 + Math.abs(Math.sin(time * 9)) * 3;
  let talking = 0;

  const shoulder = new THREE.Vector3();
  const target = new THREE.Vector3();
  const elbow = new THREE.Vector3();
  const line = new THREE.Vector3();
  const pole = new THREE.Vector3();

  function pointAlong(part: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, length: number) {
    part.position.copy(from);
    line.copy(to).sub(from);
    part.scale.set(scale, line.length() / length, scale);
    part.quaternion.setFromUnitVectors(UP, line.normalize());
  }

  function moveArm(side: 'left' | 'right', seconds: number) {
    const s = side === 'left' ? 1 : -1;
    const hold = holds[side];
    shoulder.set(s * 0.172 * looks.shoulders, 0.465, 0);
    hips.localToWorld(shoulder);
    target.set(...hold.at);
    if (hold.space === 'body') root.localToWorld(target);
    if (hold.space === 'head') head.localToWorld(target);
    if (isPlaced) reach[side].lerp(target, 1 - Math.exp(-9 * seconds));
    else reach[side].copy(target);

    // Two bones and a target: find where the elbow has to be.
    const [a, b] = [UPPER * scale, LOWER * scale];
    line.copy(reach[side]).sub(shoulder);
    const distance = clamp(line.length(), 0.08, a + b - 0.004);
    line.normalize();
    target.copy(shoulder).addScaledVector(line, distance);
    const along = (a * a - b * b + distance * distance) / (2 * distance);
    const out = Math.sqrt(Math.max(0, a * a - along * along));
    pole.set(s * 0.7, -0.6, -0.45).applyQuaternion(root.quaternion);
    pole.addScaledVector(line, -pole.dot(line)).normalize();
    elbow.copy(shoulder).addScaledVector(line, along).addScaledVector(pole, out);

    const { upper, lower, hand } = arms[side];
    pointAlong(upper, shoulder, elbow, 0.28);
    pointAlong(lower, elbow, target, 0.24);
    hand.position.copy(target);
    hand.quaternion.copy(lower.quaternion);
    hand.scale.setScalar(scale * 1.12);
  }

  return {
    root,
    armGroup,
    legs,
    head,
    hips,
    pose,

    hold(side: 'left' | 'right', hold: Hold | null) {
      holds[side] = hold ?? DOWN[side];
    },

    /** Moves the mouth for about as long as the line takes to say. */
    talk(seconds: number) {
      talking = seconds;
    },

    isTalking: () => talking > 0,

    /** Jumps straight to the pose, for the start of a scene. */
    settle() {
      Object.assign(now, pose);
      isPlaced = false;
    },

    /** `sway` is how far the van is leaning, and `jolt` is a bump in the road. */
    update(seconds: number, sway: number, jolt: number) {
      time += seconds;
      talking = Math.max(0, talking - seconds);
      for (const key of Object.keys(now) as (keyof Pose)[]) now[key] = ease(now[key], pose[key], pace[key], seconds);

      blinkIn -= seconds;
      if (blinkIn < -0.13) blinkIn = 1.6 + Math.random() * 3.4;
      const blink = blinkIn < 0 ? 1 : 0;

      const breath = Math.sin(time * 1.7) * 0.006;
      const talk = talking > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(time * 11) * Math.sin(time * 6.3 + 1)) : 0;
      const nodding = talking > 0 ? Math.sin(time * 7) * 0.05 : 0;

      root.position.set(now.x, jolt * 0.35, now.z);
      root.rotation.y = now.turn;
      // A seated person turns round from the hips; the legs stay in the seat.
      if (isSeated) legs.rotation.y = Math.PI - now.turn;
      const swing = isSeated ? 0.35 : 1;
      hips.rotation.set(now.bow + Math.sin(time * 0.8) * 0.008, 0, now.lean + sway * swing * Math.cos(now.turn));
      torso.scale.set(1 + breath, 1, 1 + breath * 2);
      neck.rotation.set(now.headNod + nodding - jolt * 1.6, now.headTurn, now.headTilt - (now.lean + sway * swing * Math.cos(now.turn)) * 0.6, 'YXZ');

      for (const { eye, upper, lower } of eyes) {
        eye.rotation.set(-now.lookY * 0.45, now.lookX * 0.55, 0);
        const open = blink ? 0 : clamp(now.eyes - now.anger * 0.12, 0, 1.25);
        upper.rotation.x = lerp(1.35, -0.62, open);
        lower.rotation.x = lerp(-0.1, 0.42, open) - Math.max(0, now.anger) * 0.16;
      }
      brows.forEach((brow, i) => {
        const s = i === 0 ? -1 : 1;
        brow.position.y = 0.068 - now.anger * 0.013 + talk * 0.004;
        brow.rotation.z = s * now.anger * 0.42;
      });
      const open = clamp(Math.max(now.mouth, talk * 0.85), 0, 1.4);
      mouth.scale.set(1 - open * 0.12, 0.2 + open, 1);

      root.updateWorldMatrix(true, true);
      moveArm('left', seconds);
      moveArm('right', seconds);
      isPlaced = true;
    },
  };
}

/** Joins everything that shares a material, for people who do not have to act. */
function flatten(group: THREE.Object3D) {
  const model = new Model();
  group.updateWorldMatrix(true, true);
  const back = group.matrixWorld.clone().invert();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const shape = (object.geometry as THREE.BufferGeometry).clone().applyMatrix4(back.clone().multiply(object.matrixWorld));
    model.add(object.material as THREE.Material, shape);
  });
  return model;
}

/** A seated passenger who only sways and stares. */
export function createExtra(looks: Looks, m: Materials, x: number, z: number, seatHeight: number) {
  const root = new THREE.Group();
  root.position.set(x, seatHeight, z);
  root.rotation.y = Math.PI;
  root.scale.setScalar(looks.height / 1.72);
  root.add(makeBody(looks, m, true).torso);
  const { face, eyes, brows, mouth } = makeFace(looks, m);
  const mood = Math.sin(x * 50 + z * 31);
  for (const { upper, lower } of eyes) {
    upper.rotation.x = lerp(0.3, -0.5, 0.5 + mood / 2);
    lower.rotation.x = 0.3;
  }
  brows.forEach((brow, i) => (brow.rotation.z = (i ? 1 : -1) * mood * 0.25));
  mouth.scale.y = 0.2;
  const whole = new THREE.Group();
  whole.add(makeHead(looks, m), face);
  const head = flatten(whole).build({ casts: true, receives: true });
  head.position.set(0, 0.825, 0.012);
  head.scale.setScalar(1.1);
  root.add(head);
  let time = x * 9 + z * 5;
  return {
    root,
    update(seconds: number, sway: number, jolt: number, turn: number) {
      time += seconds;
      root.rotation.z = -sway * 0.4;
      root.position.y = seatHeight + jolt * 0.3;
      head.rotation.y = ease(head.rotation.y, turn + Math.sin(time * 0.31) * 0.25, 4, seconds);
      head.rotation.x = Math.sin(time * 0.6) * 0.03 - jolt * 1.5;
    },
  };
}
