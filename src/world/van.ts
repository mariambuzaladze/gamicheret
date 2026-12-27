import * as THREE from 'three';
import { ball, box, loft, luck, mix, Model, stick, tube, type Vec } from './kit';
import { bakeSun, painted, type Materials } from './materials';
import { ka } from '../i18n/ka';
import { sign } from './textures';

/**
 * The inside of a yellow Tbilisi Ford Transit, measured from photographs: two seats on
 * the left, one on the right, a very narrow aisle, luggage racks along both sides and
 * the entrance at the front right, beside the driver.
 *
 * The floor is at y = 0. The van drives towards -z, and we start near z = 0.
 */
export const VAN = {
  /** Half the inner width. */
  wall: 0.86,
  ceiling: 1.96,
  window: { low: 0.88, high: 1.54 },
  rack: { low: 1.64, inner: 0.47 },
  /** Distances to the front. */
  rows: [0.42, 1.14, 1.86, 2.58],
  rearRow: -0.52,
  seats: { left: [-0.65, -0.24], right: 0.65 },
  driver: { x: -0.42, d: 3.62 },
  door: { from: 3.4, to: 4.3 },
  /** How high the floor is above the road. */
  aboveRoad: 0.62,
} as const;

const YELLOW = '#f2b90f';
const GREY = '#6f7278';
const { wall: W, ceiling: H, window: glass, rack } = VAN;

export function createVan(m: Materials) {
  const inside = new THREE.Group();
  const shell = new Model();
  const furniture = new Model();

  const wallPiece = (side: number, y1: number, y2: number, d1: number, d2: number, colour = '#d8d2ca') =>
    shell.add(m.carpet, box([0.04, y2 - y1, d2 - d1]), colour, { at: [side * (W + 0.02), (y1 + y2) / 2, -(d1 + d2) / 2] });

  shell.add(m.floor, box([2 * W, 0.04, 6.2]), '#fff', { at: [0, -0.02, -1.9] });
  for (const d of [0.76, 2.2, 3.15]) shell.add(m.metal, box([2 * W, 0.012, 0.035]), '#b9bbbd', { at: [0, 0.004, -d] });
  shell.add(m.plastic, box([2 * W, 0.04, 5.3]), '#c9c1b5', { at: [0, H + 0.02, -1.5] });
  // Seams across the ceiling, the hatch and the lamp
  for (const d of [0.55, 1.6, 2.9]) shell.add(m.plastic, box([2 * W, 0.008, 0.018]), '#8e8984', { at: [0, H, -d] });
  shell.add(m.plastic, box([0.42, 0.04, 0.46], 0.015), '#a9a7a2', { at: [0, H - 0.01, -1.05] });
  shell.add(m.plastic, box([0.32, 0.03, 0.36], 0.01), '#dfe6e2', { at: [0, H - 0.03, -1.05] });
  shell.add(m.plastic, box([0.34, 0.045, 0.16], 0.015), '#f4eedd', { at: [0, H - 0.02, -2.25] });

  for (const side of [-1, 1]) {
    const end = side > 0 ? VAN.door.from : 3.5;
    wallPiece(side, 0, glass.low, -1.1, end);
    wallPiece(side, glass.high, H, -1.1, 4.2);
    // Bare yellow metal around the windows
    const frame = (size: Vec, y: number, d: number) =>
      shell.add(m.metal, box(size, 0.012), YELLOW, { at: [side * (W - 0.004), y, -d] });
    frame([0.055, 0.055, end + 1.1], glass.low + 0.015, (end - 1.1) / 2);
    frame([0.055, 0.05, end + 1.1], glass.high - 0.01, (end - 1.1) / 2);
    for (const d of [-0.45, 0.76, 1.98, end - 0.06]) frame([0.06, glass.high - glass.low, 0.13], (glass.low + glass.high) / 2, d);
    for (const d of [0.18, 1.36, 2.62]) {
      shell.add(m.plastic, box([0.035, glass.high - glass.low, 0.03]), '#22242a', { at: [side * W, (glass.low + glass.high) / 2, -d] });
    }
    for (const d of [0.3, 0.6, 0.95, 1.5, 1.8, 2.15, 2.5, 2.85]) {
      furniture.add(m.plastic, ball([0.04, 0.034, 0.034], 10), '#ece7dd', { at: [side * (W - 0.02), glass.high + 0.055, -d] });
      furniture.add(m.plastic, stick([side * (W - 0.02), glass.high + 0.05, -d], [side * (W - 0.055), glass.high + 0.03, -d], 0.007, 6), '#ece7dd');
    }

    // The luggage rack is a moulded box with a rim, and air vents underneath.
    const middle = (side * (rack.inner + W)) / 2;
    const width = W - rack.inner;
    furniture.add(m.plastic, box([width + 0.04, 0.085, 4.4], 0.035), '#b9b6b1', { at: [middle, rack.low + 0.045, -1.15] });
    furniture.add(m.plastic, stick([side * rack.inner, rack.low + 0.135, 1.05], [side * rack.inner, rack.low + 0.135, -3.33], 0.024), '#7f8a88');
    for (const d of [0.3, 1.1, 1.9, 2.7, 3.3]) furniture.add(m.plastic, box([0.02, 0.09, 0.03]), '#7f8a88', { at: [side * rack.inner, rack.low + 0.1, -d] });
    for (const d of [0.62, 1.2, 1.78, 2.36, 2.94]) {
      furniture.add(m.plastic, ball([0.2, 0.018, 0.27]), '#6d7876', { at: [middle, rack.low + 0.002, -d] });
      for (const n of [-1, 0, 1]) furniture.add(m.plastic, box([0.15, 0.008, 0.012]), '#a7adaa', { at: [middle, rack.low - 0.008, -d + n * 0.055] });
    }
  }
  addLuggage(furniture, m);
  addRearDoors(shell, m);

  // Above the windshield the high roof closes with a solid panel.
  shell.add(m.carpet, box([2 * W + 0.08, H - 1.62, 0.12]), '#c9c3bb', { at: [0, (H + 1.62) / 2, -3.98] });
  addFront(furniture, shell, m);

  for (const d of [...VAN.rows, VAN.rearRow]) {
    addSeat(furniture, m, VAN.seats.left[0], d);
    addSeat(furniture, m, VAN.seats.left[1], d, 1);
    addSeat(furniture, m, VAN.seats.right, d, -1);
  }
  addSeat(furniture, m, 0.205, VAN.rearRow);

  inside.add(shell.build({ receives: true }), furniture.build({ casts: true, receives: true }));

  const windows = new Model();
  for (const side of [-1, 1]) windows.add(m.glass, new THREE.PlaneGeometry(4.6, glass.high - glass.low), '#fff', { at: [side * (W + 0.03), (glass.low + glass.high) / 2, -1.2], turn: [0, Math.PI / 2, 0] });
  inside.add(windows.build());

  addStickers(inside);
  const { door, wheel, charm } = addMovingParts(inside, m);
  return { inside, door, wheel, charm };
}

function addSeat(model: Model, m: Materials, x: number, d: number, lever = 0) {
  const w = 0.4;
  model.add(m.seat, box([w, 0.15, 0.45], 0.05), '#fff', { at: [x, 0.43, -d] });
  // The back is a soft slab that leans away from the driver, and the cover sits on top.
  model.add(m.seat, loft([
    { y: 0.4, w: w * 0.44, d: 0.05, z: 0.2 }, { y: 0.5, w: w * 0.5, d: 0.066, z: 0.215 }, { y: 0.8, w: w * 0.5, d: 0.062, z: 0.25 }, { y: 1.02, w: w * 0.47, d: 0.055, z: 0.28 }, { y: 1.1, w: w * 0.42, d: 0.04, z: 0.29 },
  ], 28), '#fff', { at: [x, 0, -d] });
  const wrinkle = (point: number) => 1 + Math.sin(point * 37 + d * 5) * 0.025;
  model.add(m.cloth, loft([
    { y: 0.86, w: w * 0.5 * wrinkle(1), d: 0.07, z: 0.258 }, { y: 0.95, w: w * 0.51 * wrinkle(2), d: 0.074, z: 0.27 }, { y: 1.08, w: w * 0.48, d: 0.066, z: 0.288 },
    { y: 1.18, w: w * 0.43, d: 0.054, z: 0.302 }, { y: 1.215, w: w * 0.3, d: 0.03, z: 0.306 }, { y: 1.22, w: 0.01, d: 0.004, z: 0.306 },
  ], 28), (_x, y) => mix('#232c5c', '#36447f', (y - 0.86) * 2.4), { at: [x, 0, -d] });
  for (const side of [-1, 1]) {
    model.add(m.metal, stick([x + side * 0.15, 0, -d + 0.14], [x + side * 0.15, 0.4, -d + 0.14], 0.014, 8), '#2a2a30');
    model.add(m.metal, stick([x + side * 0.15, 0.02, -d - 0.16], [x + side * 0.15, 0.4, -d - 0.12], 0.014, 8), '#2a2a30');
  }
  if (!lever) return;
  model.add(m.plastic, box([0.035, 0.1, 0.16], 0.012), '#1d1d22', { at: [x + lever * 0.215, 0.37, -d + 0.14] });
  model.add(m.plastic, stick([x + lever * 0.225, 0.4, -d + 0.16], [x + lever * 0.255, 0.49, -d + 0.26], 0.012, 8), '#1d1d22');
}

function addRearDoors(shell: Model, m: Materials) {
  const z = 1.08;
  for (const side of [-1, 1]) {
    const x = side * 0.43;
    shell.add(m.metal, box([0.86, 0.92, 0.05]), YELLOW, { at: [x, 0.46, z] });
    shell.add(m.metal, box([0.86, 0.1, 0.05]), YELLOW, { at: [x, 1.5, z] });
    shell.add(m.carpet, box([0.7, 0.36, 0.05], 0.02), '#bdb7b0', { at: [x, 1.74, z - 0.012] });
    shell.add(m.metal, box([0.86, 0.46, 0.04]), YELLOW, { at: [x, 1.74, z + 0.01] });
    for (const edge of [-0.39, 0.39]) shell.add(m.metal, box([0.08, 0.6, 0.05]), YELLOW, { at: [x + edge, 1.2, z] });
  }
}

/** The yellow outside around the front door, seen when the player has just stepped out. */
export function createOuterSkin() {
  const skin = new Model();
  const paint = painted();
  const x = W + 0.09;
  const panel = (y1: number, y2: number, d1: number, d2: number, colour = '#f7b500', out = 0) =>
    skin.add(paint, box([0.06, y2 - y1, d2 - d1], 0.012), colour, { at: [x + out, (y1 + y2) / 2, -(d1 + d2) / 2] });
  panel(-0.3, 0.9, -1.1, 3.38);
  panel(1.56, 2.15, -1.1, 4.0);
  panel(0.9, 1.56, -1.1, 3.38, '#1c262d', -0.012);
  panel(0.86, 0.9, -1.1, 3.38, '#d99a00', 0.01);
  panel(-0.3, 0.92, 4.32, 5.4);
  panel(-0.34, -0.22, -1.1, 5.4, '#26292e', 0.02);
  panel(-0.3, -0.04, 3.38, 4.32, '#d99a00');
  skin.add(paint, new THREE.CylinderGeometry(0.37, 0.37, 0.2, 26).rotateZ(Math.PI / 2), '#1e2329', { at: [x + 0.02, -0.25, -4.85] });
  skin.add(paint, new THREE.CylinderGeometry(0.21, 0.21, 0.22, 22).rotateZ(Math.PI / 2), '#b9bcc0', { at: [x + 0.03, -0.25, -4.85] });
  skin.add(paint, box([0.18, 0.3, 0.1], 0.04), '#1c1f24', { at: [x + 0.16, 1.05, -4.5] });
  const group = new THREE.Group();
  for (const [material, shape] of skin.shapes()) group.add(new THREE.Mesh(bakeSun(shape), material));
  return group;
}

function addLuggage(model: Model, m: Materials) {
  const random = luck(77);
  const tones = ['#7a3b3d', '#4e6350', '#b48b52', '#3f4c78', '#8e5a3a', '#5b5a60', '#6d4a70'];
  for (const side of [-1, 1]) {
    for (let d = 0.35; d < 3.2; d += 0.33 + random() * 0.18) {
      const size: Vec = [0.27, 0.15 + random() * 0.1, 0.3 + random() * 0.14];
      const at: Vec = [side * 0.67, rack.low + 0.09 + size[1] / 2, -d];
      const kind = random();
      const colour = tones[Math.floor(random() * tones.length)] ?? '#777';
      if (kind < 0.25) model.add(random() < 0.5 ? m.redPlaid : m.bluePlaid, box(size, 0.03), '#fff', { at });
      else if (kind < 0.65) model.add(m.cloth, ball([size[0], size[1] * 1.25, size[2] * 1.1]), colour, { at });
      else {
        model.add(m.plastic, box(size, 0.05), colour, { at });
        model.add(m.plastic, tube([[at[0] - side * 0.1, at[1] + size[1] / 2, -d - 0.06], [at[0] - side * 0.15, at[1] + 0.02, -d], [at[0] - side * 0.1, at[1] + size[1] / 2, -d + 0.06]], 0.01), '#2a2626');
      }
    }
  }
}

function addFront(model: Model, shell: Model, m: Materials) {
  // The driver's side
  shell.add(m.plastic, box([0.05, glass.low, 1.3], 0.01), GREY, { at: [-W - 0.02, glass.low / 2, -4.15] });
  shell.add(m.plastic, box([0.05, glass.high - glass.low, 0.05]), '#33353b', { at: [-W, 1.16, -3.5] });
  // Dashboard: a soft top, a hump for the instruments, and the gear lever mounted on it
  model.add(m.plastic, loft([{ y: 0.42, w: 0.86, d: 0.16 }, { y: 0.7, w: 0.87, d: 0.24 }, { y: 0.88, w: 0.86, d: 0.27 }, { y: 0.94, w: 0.84, d: 0.24 }, { y: 0.95, w: 0.5, d: 0.1 }], 36), GREY, { at: [0, 0, -4.55] });
  model.add(m.plastic, ball([0.52, 0.2, 0.4]), '#5c5f66', { at: [-0.42, 0.95, -4.46] });
  model.add(m.plastic, box([0.3, 0.42, 0.14], 0.04), '#5c5f66', { at: [0.02, 0.76, -4.28], turn: [0.25, 0, 0] });
  model.add(m.plastic, box([0.2, 0.05, 0.02], 0.008), '#17181c', { at: [0.02, 0.89, -4.215], turn: [0.25, 0, 0] });
  model.add(m.eyes, box([0.1, 0.02, 0.01]), '#6fe0b0', { at: [0.02, 0.89, -4.204], turn: [0.25, 0, 0] });
  for (const x of [-0.06, 0.1]) model.add(m.plastic, ball([0.09, 0.05, 0.03]), '#2b2d33', { at: [x, 0.97, -4.32] });
  model.add(m.metal, stick([0.04, 0.72, -4.2], [0.05, 0.9, -4.08], 0.012), '#2a2a30');
  model.add(m.plastic, ball([0.055, 0.06, 0.055]), '#17181c', { at: [0.05, 0.92, -4.07] });
  for (const side of [-1, 1]) {
    shell.add(m.plastic, stick([side * 0.86, 0.9, -4.75], [side * 0.79, 1.64, -4.0], 0.042), '#a5a19b');
  }
  // The driver's seat
  model.add(m.seat, box([0.48, 0.14, 0.5], 0.05), '#fff', { at: [-0.42, 0.46, -3.62] });
  model.add(m.seat, loft([{ y: 0.45, w: 0.23, d: 0.06 }, { y: 0.8, w: 0.25, d: 0.07, z: 0.04 }, { y: 1.08, w: 0.2, d: 0.05, z: 0.08 }, { y: 1.12, w: 0.1, d: 0.03, z: 0.085 }]), '#fff', { at: [-0.42, 0, -3.37] });
  // Yellow handrails at the entrance
  const rail = (points: Vec[]) => model.add(m.metal, tube(points, 0.017, 10), YELLOW);
  rail([[0.42, 0, -3.3], [0.42, 0.9, -3.3], [0.42, H, -3.3]]);
  rail([[0.42, 0.72, -3.3], [0.44, 0.92, -3.3], [0.52, 0.99, -3.3], [0.66, 1, -3.3], [0.85, 1, -3.3]]);
  rail([[0.42, 0.42, -3.3], [0.6, 0.42, -3.3], [0.85, 0.42, -3.3]]);
  model.add(m.plastic, box([0.5, 0.1, 0.9], 0.02), '#4a4d53', { at: [0.62, -0.04, -3.85] });
}

/** Everything written inside the van is Georgian, and drawn by code. */
function addStickers(inside: THREE.Group) {
  const stick = (text: string, back: string, size: [number, number], at: Vec, tilt = 0, front?: string) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      new THREE.MeshStandardMaterial({ map: sign(text, back, front, 512, Math.round((512 * size[1]) / size[0])), roughness: 0.6 }),
    );
    mesh.position.set(...at);
    mesh.rotation.z = tilt;
    inside.add(mesh);
  };
  stick(ka.doorSign, '#fffaf0', [0.36, 0.085], [0.6, 1.72, -3.915], 0.02, '#c8322b');
  stick(ka.fareSign, '#ffd34d', [0.2, 0.075], [-0.62, 1.69, -3.915], -0.04, '#2d2226');
  stick(ka.noSmoking, '#c8322b', [0.26, 0.07], [-0.3, 1.8, -3.915], 0.03);
}

function addMovingParts(inside: THREE.Group, m: Materials) {
  // The front door turns around its front edge.
  const door = new THREE.Group();
  door.position.set(W, 0, -VAN.door.to);
  const width = VAN.door.to - VAN.door.from;
  const leaf = new Model();
  leaf.add(m.plastic, box([0.05, 0.86, width - 0.04], 0.015), GREY, { at: [0.015, 0.45, width / 2] });
  leaf.add(m.plastic, box([0.05, 0.07, 0.3], 0.02), '#2a2b30', { at: [-0.03, 0.66, width / 2 + 0.1] });
  const edge = (size: Vec, at: Vec) => leaf.add(m.metal, box(size, 0.012), YELLOW, { at });
  edge([0.065, 1.58, 0.06], [0, 0.79, width - 0.03]);
  edge([0.065, 1.0, 0.05], [0, 0.5, 0.02]);
  edge([0.065, 0.06, width], [0, 0.9, width / 2]);
  edge([0.065, 0.055, width * 0.68], [0, 1.56, width * 0.66]);
  leaf.add(m.metal, stick([0, 0.92, 0.04], [-0.02, 1.55, 0.3], 0.026), YELLOW);
  leaf.add(m.plastic, stick([0, 0.92, 0.36], [0, 1.54, 0.36], 0.012), '#22242a');
  door.add(leaf.build({ casts: true, receives: true }));
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.62, 0.6), m.glass);
  pane.rotation.y = Math.PI / 2;
  pane.position.set(0, 1.23, width * 0.66);
  door.add(pane);
  // Outside, the door asks for the one thing no passenger ever does.
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.06, 0.88), new THREE.MeshBasicMaterial({ color: '#f0ae00' }));
  outer.position.set(0.05, 0.44, width / 2);
  outer.rotation.y = Math.PI / 2;
  const plea = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.12), new THREE.MeshBasicMaterial({ map: sign(ka.doorSign, '#f0ae00', '#b3241c', 512, 102) }));
  plea.position.set(0.056, 0.68, width / 2);
  plea.rotation.y = Math.PI / 2;
  door.add(outer, plea);
  inside.add(door);

  const wheel = new THREE.Group();
  wheel.position.set(-0.42, 1.0, -4.12);
  wheel.rotation.x = -0.95;
  const spin = new Model();
  spin.add(m.plastic, new THREE.TorusGeometry(0.2, 0.017, 10, 40), '#26272c');
  spin.add(m.plastic, ball([0.13, 0.13, 0.05]), '#33343a');
  for (const a of [0, 2.1, 4.2]) spin.add(m.plastic, stick([0, 0, 0], [Math.sin(a) * 0.19, Math.cos(a) * 0.19, 0], 0.014, 8), '#33343a');
  wheel.add(spin.build());
  inside.add(wheel);

  // Every driver has something hanging from the mirror.
  const charm = new THREE.Group();
  charm.position.set(0.2, 1.6, -3.86);
  const hanging = new Model();
  hanging.add(m.cloth, stick([0, 0, 0], [0, -0.09, 0], 0.003, 5), '#5a2a2a');
  hanging.add(m.metal, box([0.012, 0.075, 0.008]), '#d9b04a', { at: [0, -0.13, 0] });
  hanging.add(m.metal, box([0.045, 0.012, 0.008]), '#d9b04a', { at: [0, -0.115, 0] });
  hanging.add(m.cloth, ball([0.03, 0.05, 0.03]), '#a8232c', { at: [0, -0.19, 0] });
  charm.add(hanging.build());
  inside.add(charm);
  return { door, wheel, charm };
}

/** Grandma's bags, which take up more room than she does. */
export function createBag(m: Materials, kind: 'red' | 'blue') {
  const model = new Model();
  const [w, h, d] = kind === 'red' ? [0.4, 0.36, 0.28] : [0.42, 0.38, 0.27];
  const cloth = kind === 'red' ? m.redPlaid : m.bluePlaid;
  model.add(cloth, loft([{ y: 0, w: w * 0.4, d: d * 0.42 }, { y: 0.03, w: w * 0.5, d: d * 0.52 }, { y: h * 0.6, w: w * 0.53, d: d * 0.56 }, { y: h, w: w * 0.48, d: d * 0.4 }, { y: h + 0.02, w: w * 0.4, d: d * 0.26 }], 24));
  model.add(m.plastic, box([w * 0.8, 0.012, 0.014]), '#8b8f94', { at: [0, h + 0.03, 0] });
  for (const side of [-1, 1]) {
    model.add(m.cloth, tube([[-w * 0.24, h * 0.7, side * d * 0.5], [-w * 0.2, h + 0.1, side * d * 0.32], [0, h + 0.17, side * 0.03], [w * 0.2, h + 0.1, side * d * 0.32], [w * 0.24, h * 0.7, side * d * 0.5]], 0.012), kind === 'red' ? '#2f5fa8' : '#a8322b');
  }
  // Something green always sticks out.
  if (kind === 'red') {
    for (const a of [-0.5, -0.15, 0.2, 0.55]) model.add(m.cloth, stick([a * 0.1, h, 0], [a * 0.3, h + 0.2 - Math.abs(a) * 0.08, 0.03], 0.011), '#4f8a3a');
  } else {
    model.add(m.wool, ball([0.1, 0.24, 0.1]), '#c9924e', { at: [0.08, h + 0.05, 0], turn: [0, 0, -0.4] });
    model.add(m.wool, ball([0.09, 0.2, 0.09]), '#b67f3d', { at: [-0.05, h + 0.04, 0.02], turn: [0, 0, 0.35] });
  }
  return model.build({ casts: true, receives: true });
}

export function createBackpack(m: Materials) {
  const model = new Model();
  model.add(m.cloth, box([0.33, 0.44, 0.19], 0.075), '#2f6350', { at: [0, 0.27, -0.23] });
  model.add(m.cloth, box([0.26, 0.2, 0.08], 0.035), '#285544', { at: [0, 0.18, -0.34] });
  model.add(m.metal, box([0.2, 0.01, 0.012]), '#c9b04a', { at: [0, 0.27, -0.375] });
  model.add(m.cloth, tube([[-0.05, 0.49, -0.24], [0, 0.55, -0.25], [0.05, 0.49, -0.24]], 0.012), '#1f4436');
  for (const s of [-1, 1]) model.add(m.cloth, tube([[s * 0.11, 0.46, -0.15], [s * 0.125, 0.545, 0], [s * 0.125, 0.4, 0.13], [s * 0.13, 0.12, 0.08], [s * 0.13, 0.08, -0.14]], 0.017), '#1f4436');
  // A small stuffed khinkali on the zip
  model.add(m.wool, ball([0.06, 0.05, 0.06]), '#f0e4cf', { at: [0.11, 0.08, -0.37] });
  model.add(m.wool, stick([0.11, 0.1, -0.37], [0.11, 0.125, -0.37], 0.008), '#f0e4cf');
  return model.build({ casts: true, receives: true });
}

export function createPotatoes(m: Materials) {
  const model = new Model();
  model.add(m.wool, loft([{ y: 0, w: 0.15, d: 0.13 }, { y: 0.05, w: 0.19, d: 0.17 }, { y: 0.26, w: 0.19, d: 0.17 }, { y: 0.42, w: 0.12, d: 0.11 }, { y: 0.5, w: 0.14, d: 0.12 }], 22), '#b69a63');
  model.add(m.cloth, new THREE.TorusGeometry(0.115, 0.014, 8, 24), '#6b4b2c', { at: [0, 0.42, 0], turn: [Math.PI / 2, 0, 0] });
  for (const [x, z] of [[-0.05, 0.02], [0.05, 0.03], [0, -0.05]] as const) model.add(m.wool, ball([0.09, 0.07, 0.075]), '#a5763f', { at: [x, 0.51, z] });
  return model.build({ casts: true, receives: true });
}

export function createPhone(m: Materials) {
  return new Model().add(m.eyes, box([0.012, 0.15, 0.075], 0.005), '#17181c').build();
}

export function createHeadphones(m: Materials) {
  const model = new Model();
  model.add(m.plastic, new THREE.TorusGeometry(0.168, 0.013, 8, 30, Math.PI), '#1d1d22', { at: [0, 0.03, -0.01] });
  for (const s of [-1, 1]) model.add(m.plastic, ball([0.045, 0.1, 0.09]), '#d9483b', { at: [s * 0.165, 0, -0.01] });
  return model.build({ casts: true });
}
