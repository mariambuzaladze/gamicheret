import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Small tools for modelling with code. Everything is in metres: x to the right, y up.
 * Like in Three.js, the camera looks along -z, so "forward" in the van is -z.
 */
export type Vec = readonly [x: number, y: number, z: number];
export type Tint = THREE.ColorRepresentation;
/** A colour, or a function that picks one for each point. */
export type Paint = Tint | ((x: number, y: number, z: number) => THREE.Color);

export const vec = ([x, y, z]: Vec) => new THREE.Vector3(x, y, z);
export const mix = (a: Tint, b: Tint, t: number) =>
  new THREE.Color(a).lerp(new THREE.Color(b), THREE.MathUtils.clamp(t, 0, 1));
export const { clamp, lerp, smoothstep } = THREE.MathUtils;

type Placement = { at?: Vec; turn?: Vec; scale?: Vec | number };

export function place(shape: THREE.BufferGeometry, { at, turn, scale }: Placement) {
  if (scale !== undefined) {
    const [x, y, z] = typeof scale === 'number' ? [scale, scale, scale] : scale;
    shape.scale(x, y, z);
  }
  if (turn) {
    shape.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)));
  }
  if (at) shape.translate(...at);
  return shape;
}

export const box = (size: Vec, round = 0) =>
  round > 0
    ? new RoundedBoxGeometry(size[0], size[1], size[2], 3, round)
    : new THREE.BoxGeometry(...size);

export const ball = (size: Vec, detail = 20) =>
  new THREE.SphereGeometry(0.5, detail, Math.ceil(detail * 0.7)).scale(...size);

/** A rounded stick from `a` to `b`. */
export function stick(a: Vec, b: Vec, radius: number, detail = 10) {
  const [from, to] = [vec(a), vec(b)];
  const length = from.distanceTo(to);
  const shape = new THREE.CapsuleGeometry(radius, length, 4, detail);
  const direction = to.clone().sub(from).normalize();
  shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction));
  const middle = from.add(to).multiplyScalar(0.5);
  return shape.translate(middle.x, middle.y, middle.z);
}

/** A smooth tube through these points. */
export const tube = (points: readonly Vec[], radius: number, detail = 8) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(vec)), points.length * 5, radius, detail);

export type Ring = { y: number; w: number; d: number; x?: number; z?: number };

/** A body made by stretching a skin over oval rings, from the bottom to the top. */
export function loft(rings: readonly Ring[], detail = 24, steps = 5) {
  const track = (get: (ring: Ring) => number) =>
    new THREE.SplineCurve(rings.map((ring, i) => new THREE.Vector2(i, get(ring))));
  const tracks = [track((r) => r.w), track((r) => r.d), track((r) => r.y), track((r) => r.x ?? 0), track((r) => r.z ?? 0)];
  const rows = (rings.length - 1) * steps;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];

  for (let row = 0; row <= rows; row++) {
    const [w = 0, d = 0, y = 0, x = 0, z = 0] = tracks.map((one) => one.getPoint(row / rows).y);
    for (let i = 0; i <= detail; i++) {
      // The seam is at the back, where nobody looks.
      const angle = (i / detail) * Math.PI * 2 + Math.PI;
      position.push(x + Math.sin(angle) * Math.max(w, 0.001), y, z + Math.cos(angle) * Math.max(d, 0.001));
      uv.push((i / detail) * 2, y * 2);
      if (row < rows && i < detail) {
        const a = row * (detail + 1) + i;
        const b = a + detail + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

/** Moves every point of a shape. */
export function sculpt(shape: THREE.BufferGeometry, move: (point: THREE.Vector3) => void) {
  const position = shape.getAttribute('position');
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    move(point.fromBufferAttribute(position, i));
    position.setXYZ(i, point.x, point.y, point.z);
  }
  shape.computeVertexNormals();
  return shape;
}

export function paint(shape: THREE.BufferGeometry, colour: Paint) {
  const position = shape.getAttribute('position');
  const colours = new Float32Array(position.count * 3);
  const flat = typeof colour === 'function' ? null : new THREE.Color(colour);
  for (let i = 0; i < position.count; i++) {
    const c = flat ?? (colour as Exclude<Paint, Tint>)(position.getX(i), position.getY(i), position.getZ(i));
    colours.set([c.r, c.g, c.b], i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return shape;
}

/**
 * Collects many small shapes and joins them into one mesh per material. Phones slow down
 * with many separate objects, but hardly notice many points in one object.
 */
export class Model {
  private readonly parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  /** Without a colour, a shape keeps the one it already has. */
  add(material: THREE.Material, shape: THREE.BufferGeometry, colour?: Paint, where: Placement = {}) {
    const part = place(shape.index ? shape.toNonIndexed() : shape, where);
    if (colour !== undefined || !part.hasAttribute('color')) paint(part, colour ?? '#fff');
    for (const name of Object.keys(part.attributes)) {
      if (!['position', 'normal', 'uv', 'color'].includes(name)) part.deleteAttribute(name);
    }
    const list = this.parts.get(material);
    if (list) list.push(part);
    else this.parts.set(material, [part]);
    return this;
  }

  /** The joined shape for each material. */
  shapes(): [THREE.Material, THREE.BufferGeometry][] {
    return [...this.parts].map(([material, parts]) => [material, mergeGeometries(parts)]);
  }

  build({ casts = false, receives = false } = {}): THREE.Group {
    const group = new THREE.Group();
    for (const [material, shape] of this.shapes()) {
      const mesh = new THREE.Mesh(shape, material);
      mesh.castShadow = casts;
      mesh.receiveShadow = receives;
      group.add(mesh);
    }
    return group;
  }
}

/** Moves `now` towards `target` smoothly, at the same pace on every screen. */
export const ease = (now: number, target: number, speed: number, seconds: number) =>
  now + (target - now) * (1 - Math.exp(-speed * seconds));

/** Repeatable luck, for scenery that should look the same every time. */
export function luck(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
