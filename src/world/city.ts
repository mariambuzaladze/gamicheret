import * as THREE from 'three';
import { config } from '../game/config';
import { ka } from '../i18n/ka';
import { ball, box, luck, mix, Model, sculpt, stick, type Vec } from './kit';
import { bakeSun, painted } from './materials';
import { FRONT, KERB, POLE_X, STOP_SIGN_X, type Building, type Street } from './street';
import { GEORGIAN, picture } from './textures';
import type { Traffic, Vehicle } from './traffic';
import { figureShape, type Vehicles } from './vehicles';
import { VAN } from './van';

/** One window with its piece of wall. The wall is white, so each house can tint it. */
function windowPicture(kind: 'old' | 'soviet' | 'shop') {
  const texture = picture(128, 128, (pen) => {
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, 128, 128);
    const random = luck(kind.length * 9);
    for (let i = 0; i < 90; i++) {
      pen.fillStyle = `rgba(90,70,60,${random() * 0.12})`;
      pen.fillRect(random() * 128, random() * 128, 4 + random() * 16, 1 + random() * 5);
    }
    const glass = (x: number, y: number, w: number, h: number) => {
      const shine = pen.createLinearGradient(x, y, x + w, y + h);
      shine.addColorStop(0, '#8fb0b8');
      shine.addColorStop(0.45, '#3f5a66');
      shine.addColorStop(1, '#26363f');
      pen.fillStyle = shine;
      pen.fillRect(x, y, w, h);
    };
    if (kind === 'old') {
      pen.fillStyle = '#d9cbb8';
      pen.fillRect(34, 12, 60, 92);
      pen.fillRect(28, 8, 72, 9);
      pen.fillRect(30, 102, 68, 8);
      glass(42, 22, 44, 76);
      pen.fillStyle = '#7b5138';
      for (const [x, y, w, h] of [[40, 20, 4, 80], [84, 20, 4, 80], [62, 20, 4, 80], [40, 20, 48, 4], [40, 46, 48, 4], [40, 97, 48, 4]] as const) pen.fillRect(x, y, w, h);
    } else if (kind === 'soviet') {
      pen.strokeStyle = 'rgba(60,60,60,.5)';
      pen.lineWidth = 2;
      pen.strokeRect(0, 0, 128, 128);
      glass(24, 30, 80, 56);
      pen.fillStyle = '#efeee8';
      for (const x of [22, 62, 102]) pen.fillRect(x, 28, 4, 60);
      pen.fillRect(22, 26, 84, 4);
      pen.fillRect(22, 86, 84, 4);
      pen.fillStyle = '#d8d6cf';
      pen.fillRect(84, 94, 26, 18);
      pen.fillStyle = '#8b8b88';
      pen.beginPath();
      pen.arc(97, 103, 7, 0, 7);
      pen.fill();
    } else {
      pen.fillStyle = '#8a6148';
      pen.fillRect(12, 40, 104, 88);
      glass(17, 45, 58, 66);
      glass(82, 45, 29, 83);
      const lamp = pen.createRadialGradient(46, 60, 4, 46, 78, 46);
      lamp.addColorStop(0, 'rgba(255,232,170,.95)');
      lamp.addColorStop(1, 'rgba(255,180,90,.28)');
      pen.fillStyle = lamp;
      pen.fillRect(17, 45, 58, 66);
      for (let i = 0; i < 12; i++) {
        pen.fillStyle = ['#c8453d', '#e8b13a', '#4f8a5b', '#e9e4da'][i % 4] ?? '#fff';
        pen.fillRect(20 + (i % 6) * 9, 74 + Math.floor(i / 6) * 19, 7, 8 + (i * 5) % 7);
      }
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** All shop names in one picture, one under another. */
function shopSigns() {
  return picture(512, 64 * ka.shops.length, (pen) => {
    const backs = ['#2f8f5b', '#c8322b', '#7a3b66', '#b5762e', '#2d2730', '#b04a78', '#a4462f', '#3a6b52'];
    ka.shops.forEach((name, i) => {
      pen.fillStyle = backs[i % backs.length] ?? '#333';
      pen.fillRect(0, i * 64, 512, 64);
      pen.fillStyle = '#fff8e8';
      pen.font = `800 42px ${GEORGIAN}`;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.fillText(name, 256, i * 64 + 35, 480);
    });
  });
}

function stopSign() {
  return picture(256, 256, (pen) => {
    pen.fillStyle = '#1668c9';
    pen.fillRect(0, 0, 256, 256);
    pen.strokeStyle = '#fff';
    pen.lineWidth = 9;
    pen.strokeRect(10, 10, 236, 236);
    pen.fillStyle = '#ffd200';
    pen.beginPath();
    pen.roundRect(52, 44, 152, 104, 16);
    pen.fill();
    pen.fillStyle = '#1668c9';
    for (const x of [66, 112, 158]) pen.fillRect(x, 60, 34, 36);
    pen.fillStyle = '#fff';
    for (const x of [88, 168]) {
      pen.beginPath();
      pen.arc(x, 150, 14, 0, 7);
      pen.fill();
    }
    pen.font = `900 38px ${GEORGIAN}`;
    pen.textAlign = 'center';
    pen.fillText(ka.stopSign, 128, 216, 220);
  });
}

/** The sky, the hills and the sights of Tbilisi, painted on a ring far around us. */
function createBackdrop() {
  const texture = picture(2048, 512, (pen) => {
    const sky = pen.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#6f9fbd');
    sky.addColorStop(0.45, '#c9cdbb');
    sky.addColorStop(0.68, '#ffd9a0');
    sky.addColorStop(1, '#f3b27a');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, 2048, 512);
    const random = luck(12);
    for (let i = 0; i < 60; i++) {
      pen.fillStyle = `rgba(255,240,215,${0.05 + random() * 0.12})`;
      pen.beginPath();
      pen.ellipse(random() * 2048, 60 + random() * 230, 60 + random() * 160, 6 + random() * 14, 0, 0, 7);
      pen.fill();
    }
    const ridge = (base: number, height: number, colour: string, seed: number) => {
      pen.fillStyle = colour;
      pen.beginPath();
      pen.moveTo(0, 512);
      for (let x = 0; x <= 2048; x += 8) {
        const a = (x / 2048) * Math.PI * 2;
        pen.lineTo(x, base - height * (0.5 + 0.25 * Math.sin(a * 3 + seed) + 0.16 * Math.sin(a * 7 + seed * 2) + 0.07 * Math.sin(a * 19 + seed)));
      }
      pen.lineTo(2048, 512);
      pen.fill();
    };
    ridge(395, 110, '#a9a9b4', 1);
    ridge(415, 90, '#8f9180', 2.4);
    // The sights stand on the hill straight ahead, and again behind us.
    for (const x of [512, 1536]) {
      pen.fillStyle = '#7d8169';
      pen.beginPath();
      pen.ellipse(x + 20, 430, 190, 92, 0, 0, 7);
      pen.fill();
      // The television tower on Mtatsminda
      pen.strokeStyle = '#8e4a3e';
      pen.lineWidth = 3;
      pen.beginPath();
      pen.moveTo(x - 72, 372);
      pen.lineTo(x - 62, 262);
      pen.lineTo(x - 52, 368);
      pen.moveTo(x - 66, 330);
      pen.lineTo(x - 57, 330);
      pen.stroke();
      // Narikala fortress
      pen.fillStyle = '#b48d63';
      pen.fillRect(x - 4, 332, 92, 16);
      for (const [dx, h] of [[-6, 30], [26, 24], [58, 32], [84, 22]] as const) pen.fillRect(x + dx, 346 - h, 13, h);
      pen.fillStyle = '#c9a274';
      pen.fillRect(x + 36, 322, 14, 14);
      pen.beginPath();
      pen.moveTo(x + 34, 322);
      pen.lineTo(x + 43, 304);
      pen.lineTo(x + 52, 322);
      pen.fill();
      // Mother of Georgia
      pen.fillStyle = '#dcd9d0';
      pen.fillRect(x + 128, 324, 9, 34);
      pen.fillRect(x + 118, 330, 28, 4);
      pen.beginPath();
      pen.arc(x + 132.500, 320, 5, 0, 7);
      pen.fill();
      // Old houses climbing the hill
      for (let i = 0; i < 46; i++) {
        pen.fillStyle = ['#d9a982', '#c98e74', '#e3c9a0', '#b9775c'][i % 4] ?? '#ccc';
        const [dx, dy] = [random() * 330 - 150, random() * 44];
        pen.fillRect(x + dx, 392 + dy, 12, 11);
        pen.fillStyle = '#8f4a38';
        pen.fillRect(x + dx - 1, 389 + dy, 14, 4);
      }
    }
    ridge(440, 26, '#9c8f7b', 4);
  });
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(330, 330, 200, 48, 1, true),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false }),
  );
  ring.position.y = 62;
  // Turned so that a painted hill is straight ahead.
  ring.rotation.y = Math.PI / 2;
  return ring;
}

/** Low enough to be seen by someone standing in a van, whose window ends at eye level. */
const SIGN_HEIGHT = 2.02;

export type City = ReturnType<typeof createCity>;

/** The street outside. It moves past us while the van stays where it is. */
export function createCity(vehicles: Vehicles) {
  const root = new THREE.Group();
  root.position.y = -VAN.aboveRoad;
  const moving = new THREE.Group();
  root.add(moving, createBackdrop());

  const plain = painted();
  const windows = {
    old: painted({ map: windowPicture('old') }),
    soviet: painted({ map: windowPicture('soviet') }),
    shop: painted({ map: windowPicture('shop') }),
  };
  const signs = painted({ map: shopSigns(), side: THREE.DoubleSide });
  const stopPanel = new THREE.MeshBasicMaterial({ map: stopSign() });
  const wireInk = new THREE.LineBasicMaterial({ color: '#2f2a30' });
  const figure = figureShape();
  let traffic: { vehicle: Vehicle; mesh: THREE.Object3D }[] = [];
  let scenery: THREE.Object3D | null = null;

  /** A flat front with windows, `length` along the road from `z`. */
  function front(material: THREE.Material, model: Model, b: Building, y1: number, y2: number, columns: number, rows: number, tint: string) {
    const x = b.side < 0 ? FRONT.left : FRONT.right;
    const shape = new THREE.PlaneGeometry(b.length, y2 - y1);
    const uv = shape.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * columns, uv.getY(i) * rows);
    model.add(material, shape, tint, { turn: [0, (-b.side * Math.PI) / 2, 0], at: [x, (y1 + y2) / 2, -(b.start + b.length / 2)] });
  }

  function addBuilding(model: Model, b: Building, random: () => number) {
    const { side, start, length, floors, wall, roof, balcony, awning, soviet, sign } = b;
    const x = side < 0 ? FRONT.left : FRONT.right;
    const height = 3.1 + (floors - 1) * 2.9;
    const middle = -(start + length / 2);
    const bays = Math.max(2, Math.round(length / 3));

    model.add(plain, box([10, height, length]), wall, { at: [x + side * 5.01, height / 2, middle] });
    front(windows.shop, model, b, 0, 3.1, bays, 1, mix(wall, '#8a7466', 0.2).getStyle());
    front(soviet ? windows.soviet : windows.old, model, b, 3.1, height, bays, floors - 1, wall);
    model.add(plain, box([0.5, 0.35, length + 0.2]), roof, { at: [x - side * 0.15, height + 0.1, middle] });
    model.add(plain, box([0.24, 0.16, length]), mix(wall, '#fff', 0.3), { at: [x - side * 0.08, 3.08, middle] });
    if (!soviet) model.add(plain, box([10, 0.9, length + 0.3]), roof, { at: [x + side * 5.2, height + 0.6, middle] });

    if (sign) {
      const row = ka.shops.indexOf(sign.text);
      const shop = (size: [number, number], at: Vec, turn: number) => {
        const shape = new THREE.PlaneGeometry(...size);
        const uv = shape.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / ka.shops.length);
        model.add(signs, shape, '#fff', { at, turn: [0, turn, 0] });
      };
      shop([Math.min(length * 0.7, 6), 0.56], [x - side * 0.1, 2.3, middle], (-side * Math.PI) / 2);
      shop([1.5, 0.42], [x - side * 0.95, 2.45, -(start + 1.3)], 0);
    }
    if (awning) {
      model.add(plain, box([1.2, 0.05, length * 0.42]), awning, { at: [x - side * 0.6, 2.32, middle + length * 0.2], turn: [0, 0, side * 0.3] });
      model.add(plain, box([0.03, 0.2, length * 0.42]), '#fff3dc', { at: [x - side * 1.17, 2.06, middle + length * 0.2] });
    }
    if (balcony) {
      // A carved wooden gallery, the pride of old Tbilisi
      const deep = 1.25;
      const cx = x - side * (deep / 2);
      const edge = x - side * deep;
      model.add(plain, box([deep, 0.14, length - 1.2]), balcony, { at: [cx, 3.16, middle] });
      model.add(plain, box([deep + 0.2, 0.1, length - 0.9]), roof, { at: [cx, 5.6, middle], turn: [0, 0, side * 0.12] });
      for (const y of [3.4, 4.12]) model.add(plain, box([0.08, 0.08, length - 1.2]), balcony, { at: [edge, y, middle] });
      const posts = Math.round((length - 1.2) / 0.28);
      for (let i = 0; i <= posts; i++) {
        const z = middle - (length - 1.2) / 2 + (i / posts) * (length - 1.2);
        model.add(plain, box([0.05, 0.7, 0.07]), mix(balcony, '#fff', 0.16), { at: [edge, 3.76, z] });
        if (i % 7 === 0) {
          model.add(plain, box([0.12, 2.4, 0.12]), balcony, { at: [edge, 4.35, z] });
          for (const s of [-1, 1]) model.add(plain, box([0.05, 0.3, 0.42]), mix(balcony, '#fff', 0.16), { at: [edge, 5.36, z + s * 0.22], turn: [s * 0.5, 0, 0] });
        }
      }
      if (random() < 0.7) addLaundry(model, edge - side * 0.02, 4.7, middle, Math.min(3.4, length / 2), random);
    }
    if (soviet) {
      const tones = ['#8fb0a8', '#c98f6a', '#d9cba8', '#7f9bb0', '#a8b58c'];
      for (let floor = 1; floor < floors; floor++) {
        for (let bay = 0; bay < bays; bay++) {
          if (random() > 0.4) continue;
          const z = -(start + (bay + 0.5) * (length / bays));
          const y = 3.1 + (floor - 1) * 2.9;
          const tone = tones[Math.floor(random() * tones.length)] ?? '#aaa';
          if (random() < 0.6) {
            model.add(plain, box([1.1, 2.5, 2.4]), tone, { at: [x - side * 0.55, y + 1.3, z] });
            model.add(plain, box([0.04, 1.05, 2.1]), '#46606b', { at: [x - side * 1.12, y + 1.75, z] });
            model.add(plain, box([0.06, 1.05, 0.06]), '#efeee8', { at: [x - side * 1.13, y + 1.75, z] });
          } else {
            model.add(plain, box([1.1, 0.12, 2.4]), '#9a9a94', { at: [x - side * 0.55, y + 0.1, z] });
            model.add(plain, box([0.05, 0.85, 2.4]), tone, { at: [x - side * 1.08, y + 0.6, z] });
            addLaundry(model, x - side * 1.18, y + 1.5, z, 2, random);
          }
        }
      }
    }
  }

  function addLaundry(model: Model, x: number, y: number, z: number, length: number, random: () => number) {
    const tones = ['#fff8e8', '#d9584a', '#7fa8c9', '#fff8e8', '#e8b13a', '#9cbf9a'];
    for (let at = -length / 2; at < length / 2; at += 0.52) {
      const drop = 0.4 + random() * 0.5;
      model.add(plain, box([0.02, drop, 0.42]), tones[Math.floor(random() * tones.length)], { at: [x, y - drop / 2, z + at], turn: [0, 0, (random() - 0.5) * 0.2] });
    }
  }

  function addGround(model: Model, street: Street, end: number) {
    const from = -60;
    const long = end - from;
    const middle = -(from + long / 2);
    // Very long shapes are drawn imprecisely and shine through the van, so cut them up.
    const strip = (w: number, h: number) => new THREE.BoxGeometry(w, h, long, 1, 1, Math.ceil(long / 8));
    model.add(plain, strip(60, 0.02), '#a89f86', { at: [0, -0.06, middle] });
    model.add(plain, strip(KERB.right - KERB.left, 0.02), '#6b6672', { at: [(KERB.right + KERB.left) / 2, -0.01, middle] });
    const walk = (x1: number, x2: number) => model.add(plain, strip(Math.abs(x2 - x1), 0.14), '#c9b49b', { at: [(x1 + x2) / 2, 0.06, middle] });
    walk(KERB.right, FRONT.right);
    walk(FRONT.left, KERB.left);
    model.add(plain, strip(0.22, 0.17), '#e8dcc8', { at: [KERB.right + 0.1, 0.06, middle] });
    model.add(plain, strip(0.22, 0.17), '#e8dcc8', { at: [KERB.left - 0.1, 0.06, middle] });
    const line = (x: number, d: number, w: number, length: number, colour = '#efe6d2') =>
      model.add(plain, box([w, 0.01, length]), colour, { at: [x, 0.006, -(d + length / 2)] });
    for (const x of [-3.9, -4.1]) model.add(plain, strip(0.1, 0.01), '#efe6d2', { at: [x, 0.006, middle] });
    const random = luck(8);
    for (let d = from; d < end; d += 6.5) {
      line(-1.35, d, 0.13, 2.8);
      // Tbilisi asphalt is a collection of repairs.
      if (random() < 0.8) line(KERB.left + random() * 9, d + random() * 5, 0.8 + random() * 1.4, 1 + random() * 2.4, random() < 0.5 ? '#5d5863' : '#767180');
    }
    for (let d = from; d < end; d += 2) model.add(plain, box([FRONT.right - KERB.right, 0.004, 0.03]), '#a8937c', { at: [(FRONT.right + KERB.right) / 2, 0.135, -d] });
    for (const at of street.crossings) {
      for (let x = KERB.left + 0.4; x < KERB.right - 0.4; x += 1.05) line(x + 0.3, at, 0.6, 3.6, '#fff8e8');
      line(-0.2, at - 1.6, 6, 0.35, '#fff8e8');
    }
  }

  function addThings(model: Model, street: Street) {
    const trees: { x: number; at: number; colour: string }[] = [];
    const people: { x: number; at: number; colour: string }[] = [];
    for (const { kind, x, at, colour } of street.things) {
      const z = -at;
      if (kind === 'tree') trees.push({ x, at, colour });
      if (kind === 'person') people.push({ x, at, colour });
      if (kind === 'pole') {
        const reach = x > 0 ? -1 : 1;
        model.add(plain, stick([x, 0, z], [x, 6.6, z], 0.085, 8), '#7d776e');
        model.add(plain, box([1.3, 0.09, 0.09]), '#6a5a4c', { at: [x, 6.2, z] });
        model.add(plain, stick([x, 5.4, z], [x + reach * 1.3, 5.75, z], 0.035, 6), '#6b6660');
        model.add(plain, ball([0.42, 0.14, 0.24], 10), '#fff1c4', { at: [x + reach * 1.35, 5.7, z] });
        // Old notices, layer upon layer
        model.add(plain, box([0.2, 0.34, 0.2]), '#efe8d6', { at: [x, 1.5, z] });
      }
      if (kind === 'light') {
        model.add(plain, stick([x, 0, z], [x, 3.1, z], 0.06, 8), '#4a4f57');
        model.add(plain, box([0.32, 0.9, 0.26], 0.06), '#23262b', { at: [x, 3.3, z] });
        for (const [y, tone] of [[3.58, '#6b2320'], [3.3, '#6b5420'], [3.02, '#52ff9c']] as const) model.add(plain, ball([0.2, 0.2, 0.08], 12), tone, { at: [x, y, z + 0.13] });
      }
      if (kind === 'truck') {
        model.add(plain, box([1.8, 2.1, 3.4], 0.05), '#e9e2d2', { at: [x, 1.6, z - 1.8] });
        model.add(plain, box([1.7, 1.5, 1.3], 0.12), '#4f7fa3', { at: [x, 1.2, z - 4.2] });
        for (const dx of [-0.75, 0.75]) for (const dz of [-0.9, -4.1]) model.add(plain, new THREE.CylinderGeometry(0.36, 0.36, 0.22, 16).rotateZ(Math.PI / 2), '#1e2329', { at: [x + dx, 0.36, z + dz] });
        model.add(plain, box([1.7, 0.12, 0.05]), '#c8322b', { at: [x, 0.62, z] });
      }
      if (kind === 'church') addChurch(model, x, z);
    }
    return { trees, people };
  }

  function addChurch(model: Model, x: number, z: number) {
    const stone = '#e8c48f';
    const roof = '#9a5a44';
    model.add(plain, box([5.6, 5.4, 8]), stone, { at: [x, 2.7, z] });
    model.add(plain, new THREE.CylinderGeometry(3.6, 3.6, 8.2, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, 0.5, 1), roof, { at: [x, 6.0, z] });
    model.add(plain, new THREE.CylinderGeometry(1.45, 1.45, 3.2, 12), stone, { at: [x, 7.8, z] });
    for (let i = 0; i < 12; i += 2) model.add(plain, box([0.3, 1.5, 0.1]), '#4a3a34', { at: [x + Math.sin(i * 0.524) * 1.42, 7.9, z + Math.cos(i * 0.524) * 1.42], turn: [0, i * 0.524, 0] });
    model.add(plain, new THREE.ConeGeometry(1.75, 2.8, 12), roof, { at: [x, 10.8, z] });
    model.add(plain, box([0.09, 0.9, 0.09]), '#e8c25a', { at: [x, 12.6, z] });
    model.add(plain, box([0.5, 0.09, 0.09]), '#e8c25a', { at: [x, 12.7, z] });
    model.add(plain, box([0.1, 2.2, 1.3]), '#5a3a2a', { at: [x - Math.sign(x) * 2.83, 1.2, z] });
  }

  function addStop(model: Model, group: THREE.Group, at: number) {
    const blue = '#1f74d6';
    const long = 6.4;
    const x = 5.5;
    model.add(plain, box([1.9, 0.14, long]), blue, { at: [x, 2.42, -at], turn: [0, 0, 0.05] });
    model.add(plain, box([0.12, 0.42, long]), blue, { at: [x - 0.95, 2.3, -at] });
    model.add(plain, box([0.13, 0.09, long]), '#ffd200', { at: [x - 0.96, 2.3, -at] });
    model.add(plain, box([0.05, 1.9, long]), '#4f9be8', { at: [x + 0.8, 1.35, -at] });
    for (const d of [-long / 2, 0, long / 2]) model.add(plain, box([0.08, 2.5, 0.08]), '#3a4a5a', { at: [x + 0.8, 1.25, -at + d] });
    for (const d of [-long / 2, long / 2]) model.add(plain, box([0.08, 2.5, 0.08]), '#3a4a5a', { at: [x - 0.85, 1.25, -at + d] });
    model.add(plain, box([0.45, 0.07, long * 0.8]), '#a8663f', { at: [x + 0.4, 0.6, -at] });
    model.add(plain, box([0.05, 1.2, 0.9]), '#e8734a', { at: [x + 0.76, 1.5, -at - 1.8] });
    // The painted kerb is exactly as long as the stop in the rules.
    const { stopTolerance } = config;
    for (let d = -stopTolerance; d < stopTolerance; d += 2) {
      model.add(plain, box([0.25, 0.19, 1]), '#ffcf1a', { at: [KERB.right + 0.09, 0.06, -(at + d + 0.5)] });
      model.add(plain, box([0.16, 0.012, 1.5]), '#ffcf1a', { at: [2.9, 0.008, -(at + d + 1)], turn: [0, 0.9, 0] });
    }
    // The sign stands a little before the shelter, so it is seen first.
    const z = -(at - config.exit.crowd - 1.5);
    model.add(plain, stick([STOP_SIGN_X, 0, z], [STOP_SIGN_X, 2.8, z], 0.06, 8), '#dfe3e6');
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), stopPanel);
    panel.position.set(STOP_SIGN_X, SIGN_HEIGHT, z + 0.07);
    group.add(panel);
    model.add(plain, box([1.42, 1.42, 0.05]), '#dfe3e6', { at: [STOP_SIGN_X, SIGN_HEIGHT, z] });
  }

  function crowd(shape: THREE.BufferGeometry, spots: readonly { x: number; at: number; colour: string }[], size: (i: number) => number) {
    const mesh = new THREE.InstancedMesh(shape, painted(), spots.length);
    const place = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const colour = new THREE.Color();
    spots.forEach(({ x, at, colour: tone }, i) => {
      turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.4);
      place.compose(new THREE.Vector3(x, 0.12, -at), turn, new THREE.Vector3().setScalar(size(i)));
      mesh.setMatrixAt(i, place);
      mesh.setColorAt(i, colour.set(tone).lerp(new THREE.Color('#fff'), 0.25));
    });
    mesh.frustumCulled = false;
    return mesh;
  }

  const treeShape = (() => {
    const model = new Model().add(plain, stick([0, 0, 0], [0.1, 2.6, 0], 0.13, 8), '#8a6a50');
    for (const [x, y, z, r] of [[0, 3.6, 0, 1.25], [0.7, 3.2, 0.5, 0.9], [-0.75, 3.3, -0.3, 0.95], [0.1, 4.4, -0.2, 0.95], [-0.2, 3.1, 0.8, 0.8], [0.3, 3.1, -0.9, 0.85]] as const) {
      const leaf = sculpt(new THREE.IcosahedronGeometry(r, 3), (p) => p.multiplyScalar(0.94 + 0.13 * Math.sin(p.x * 7) * Math.cos(p.y * 6 + p.z * 5)));
      model.add(plain, leaf, '#fff', { at: [x, y, z] });
    }
    return bakeSun(model.shapes()[0]?.[1] ?? new THREE.BufferGeometry(), 1.1);
  })();

  function addWires(street: Street) {
    const points: number[] = [];
    const wire = (a: Vec, b: Vec, sag: number) => {
      let last = a;
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        const next: Vec = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
        points.push(...last, ...next);
        last = next;
      }
    };
    street.poles.forEach((at, i) => {
      const next = street.poles[i + 1];
      wire([POLE_X.right, 6.2, -at], [POLE_X.left, 6.1, -at - 6], 0.7);
      wire([POLE_X.right, 5.7, -at], [FRONT.left, 4.9, -at - 13], 0.5);
      if (next === undefined) return;
      for (const [dx, y, sag] of [[-0.6, 6.25, 0.5], [0, 6.25, 0.65], [0.6, 6.25, 0.45], [0, 5.5, 0.9]] as const) {
        wire([POLE_X.right + dx, y, -at], [POLE_X.right + dx, y, -next], sag);
        wire([POLE_X.left + dx, y, -at - 6], [POLE_X.left + dx, y, -next - 6], sag);
      }
    });
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return new THREE.LineSegments(shape, wireInk);
  }

  return {
    root,

    /** Builds a new street and puts new traffic on it. */
    build(street: Street, { vehicles: cars }: Traffic) {
      if (scenery) {
        moving.remove(scenery);
        scenery.traverse((object) => {
          if (object instanceof THREE.InstancedMesh) object.dispose();
          if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
            if (object.geometry !== figure && object.geometry !== treeShape && !(object instanceof THREE.InstancedMesh)) (object.geometry as THREE.BufferGeometry).dispose();
          }
        });
      }
      for (const { mesh } of traffic) moving.remove(mesh);

      const group = new THREE.Group();
      const random = luck(Math.round(street.stopPosition * 1000) + 1);
      const end = street.stopPosition + 260;
      const model = new Model();
      addGround(model, street, end);
      for (const building of street.buildings) addBuilding(model, building, random);
      const { trees, people } = addThings(model, street);
      addStop(model, group, street.stopPosition);
      for (const [material, shape] of model.shapes()) {
        // Signs glow by themselves, so they stay readable in the shade.
        const mesh = new THREE.Mesh(material === signs ? shape : bakeSun(shape), material);
        mesh.frustumCulled = false;
        group.add(mesh);
      }
      group.add(addWires(street), crowd(treeShape, trees, (i) => 0.85 + (i % 5) * 0.09), crowd(figure, people, (i) => 0.94 + (i % 4) * 0.04));
      group.add(vehicles.createParkedCars(street.things.filter(({ kind }) => kind === 'parked').map(({ x, at, colour }) => ({ x, z: -at, colour, turned: x < 0 }))));
      moving.add(group);
      scenery = group;

      let route = 0;
      traffic = cars.map((vehicle) => {
        const mesh = vehicle.kind === 'marshrutka' ? vehicles.createMarshrutka(['51', '148', '37', '87'][route++ % 4] ?? '51') : vehicles.createCar(vehicle.colour, vehicle.kind === 'taxi');
        if (vehicle.oncoming) mesh.rotation.y = Math.PI;
        moving.add(mesh);
        return { vehicle, mesh };
      });
    },

    /** `position` is where our front door is along the street. */
    update(position: number) {
      moving.position.z = position - (VAN.door.from + VAN.door.to) / 2;
      for (const { vehicle, mesh } of traffic) mesh.position.set(vehicle.x, 0, -vehicle.at - (vehicle.oncoming ? 4.2 : 0));
    },
  };
}
