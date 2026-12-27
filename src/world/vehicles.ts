import * as THREE from 'three';
import { ka } from '../i18n/ka';
import { ball, box, Model, stick, type Vec } from './kit';
import { bakeSun, painted } from './materials';
import { sign } from './textures';

/**
 * Vehicles seen from the street. The rear end is at z = 0 and the front at -length, on
 * the road at y = 0. Their light is painted on, so they cost very little to draw.
 */
type Outline = readonly (readonly [d: number, y: number])[];

function bodyFrom(outline: Outline, width: number, round = 0.06) {
  const shape = new THREE.Shape(outline.map(([d, y]) => new THREE.Vector2(d, y)));
  const body = new THREE.ExtrudeGeometry(shape, { depth: width - round * 2, bevelSize: round, bevelThickness: round, bevelSegments: 3, curveSegments: 4 });
  return body.translate(0, 0, -(width - round * 2) / 2).rotateY(Math.PI / 2);
}

const wheel = (x: number, d: number, r: number) =>
  new THREE.CylinderGeometry(r, r, 0.2, 18).rotateZ(Math.PI / 2).translate(x, r, -d);

const baked = (model: Model) => model.shapes().map(([material, shape]) => new THREE.Mesh(bakeSun(shape), material));

export function createVehicles() {
  const paint = painted();
  const dark = '#1e2329';

  /** A car in two parts: the body takes any colour, and the details stay the same. */
  const carBody = new Model()
    .add(paint, bodyFrom([[0.05, 0.3], [4.1, 0.3], [4.18, 0.62], [3.95, 0.78], [2.95, 0.92], [0.12, 0.95], [0, 0.7]], 1.7))
    .add(paint, bodyFrom([[0.5, 0.92], [2.95, 0.9], [2.3, 1.4], [0.95, 1.42]], 1.42, 0.05));
  const carDetails = new Model();
  for (const x of [-0.76, 0.76]) for (const d of [0.8, 3.3]) {
    carDetails.add(paint, wheel(x, d, 0.32), dark);
    carDetails.add(paint, wheel(x * 1.14, d, 0.17), '#9a9da1', { scale: [1, 1, 1] });
  }
  carDetails.add(paint, bodyFrom([[0.68, 0.98], [2.72, 0.97], [2.22, 1.34], [1.02, 1.35]], 1.5, 0.02), '#3b4d57');
  carDetails.add(paint, box([1.2, 0.36, 0.05]), '#3b4d57', { at: [0, 1.15, -0.67], turn: [-0.72, 0, 0] });
  carDetails.add(paint, box([1.26, 0.42, 0.05]), '#54707b', { at: [0, 1.14, -2.7], turn: [0.95, 0, 0] });
  for (const x of [-0.66, 0.66]) {
    carDetails.add(paint, box([0.26, 0.15, 0.05], 0.02), '#d8261f', { at: [x, 0.74, 0.0] });
    carDetails.add(paint, box([0.28, 0.14, 0.05], 0.02), '#fff6d5', { at: [x, 0.68, -4.17] });
  }
  // A dark patch below keeps each car on the ground.
  carDetails.add(paint, box([1.95, 0.01, 4.5]), '#2a2430', { at: [-0.25, 0.012, -2.1] });
  carDetails.add(paint, box([0.46, 0.11, 0.03]), '#f3f0e6', { at: [0, 0.58, 0.05] });
  carDetails.add(paint, box([0.46, 0.11, 0.03]), '#f3f0e6', { at: [0, 0.45, -4.22] });

  const join = (model: Model) => model.shapes().map(([, shape]) => bakeSun(shape))[0] ?? new THREE.BufferGeometry();
  const car = { body: join(carBody), details: join(carDetails) };

  const taxiSign = new THREE.MeshBasicMaterial({ map: sign(ka.taxi, '#ffc522', '#2d2226', 256, 96) });

  function createCar(colour: THREE.ColorRepresentation, isTaxi = false) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(car.body, new THREE.MeshBasicMaterial({ vertexColors: true, color: isTaxi ? '#f4f1e8' : colour })));
    group.add(new THREE.Mesh(car.details, paint));
    if (isTaxi) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.16), taxiSign);
      lamp.position.set(0, 1.56, -1.6);
      group.add(lamp);
    }
    return group;
  }

  /** The yellow Transit from outside: a high roof, dark windows and black bumpers. */
  const van = new Model();
  const yellow = '#f7b500';
  van.add(paint, bodyFrom([[0.06, 0.42], [5.75, 0.42], [5.86, 0.85], [5.62, 1.12], [4.95, 1.28], [4.42, 2.02], [4.0, 2.42], [3.5, 2.56], [0.2, 2.56], [0.02, 1.9]], 1.96, 0.1), yellow);
  van.add(paint, box([1.5, 0.16, 1.5], 0.06), yellow, { at: [0, 2.7, -1.15] });
  van.add(paint, box([2.0, 0.26, 0.2], 0.06), '#26292e', { at: [0, 0.48, 0.0] });
  van.add(paint, box([2.0, 0.34, 0.3], 0.08), '#26292e', { at: [0, 0.52, -5.76] });
  van.add(paint, box([1.1, 0.2, 0.05], 0.02), '#17191d', { at: [0, 0.93, -5.88] });
  for (const x of [-0.42, 0.42]) van.add(paint, box([0.74, 0.62, 0.04], 0.03), '#27343c', { at: [x, 1.68, 0.09], turn: [-0.04, 0, 0] });
  van.add(paint, box([1.66, 0.86, 0.05], 0.03), '#3e535d', { at: [0, 1.72, -4.8], turn: [0.62, 0, 0] });
  for (const x of [-0.99, 0.99]) {
    van.add(paint, box([0.03, 0.66, 3.2], 0.01), '#1c262d', { at: [x, 1.74, -1.95] });
    van.add(paint, box([0.03, 0.62, 0.72], 0.01), '#27343c', { at: [x, 1.7, -4.05] });
    for (const d of [0.72, 1.55, 2.6, 3.62]) van.add(paint, box([0.035, 0.66, 0.05]), '#0f1418', { at: [x, 1.74, -d] });
    van.add(paint, box([0.035, 0.03, 5.4]), '#d99a00', { at: [x, 1.18, -2.8] });
    van.add(paint, box([0.035, 1.75, 0.02]), '#c98f00', { at: [x, 1.3, -3.6] });
    van.add(paint, box([0.035, 1.55, 0.02]), '#c98f00', { at: [x, 1.2, -4.48] });
    van.add(paint, box([0.05, 0.05, 0.16], 0.015), '#26292e', { at: [x * 1.01, 1.22, -3.74] });
    van.add(paint, box([0.18, 0.3, 0.1], 0.04), '#1c1f24', { at: [x * 1.16, 1.5, -4.62] });
    van.add(paint, box([0.12, 0.5, 0.06], 0.02), '#cf241d', { at: [x * 0.94, 0.95, 0.09] });
    van.add(paint, box([0.34, 0.24, 0.1], 0.04), '#fff6d5', { at: [x * 0.74, 0.98, -5.82] });
    for (const d of [1.05, 4.85]) {
      van.add(paint, wheel(x * 0.92, d, 0.37), dark);
      van.add(paint, wheel(x * 0.99, d, 0.21), '#b9bcc0');
    }
  }
  van.add(paint, box([0.5, 0.13, 0.03]), '#f3f0e6', { at: [0, 0.75, 0.11] });
  van.add(paint, box([2.5, 0.01, 6.2]), '#2a2430', { at: [-0.35, 0.012, -2.9] });
  const vanMeshes = baked(van);

  function createMarshrutka(route: string) {
    const group = new THREE.Group();
    for (const mesh of vanMeshes) group.add(mesh.clone());
    const plate = (text: string, size: [number, number], at: Vec, turn: number, back = '#fffaf0', front = '#c8322b') => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ map: sign(text, back, front, 256, Math.round((256 * size[1]) / size[0])) }));
      mesh.position.set(...at);
      mesh.rotation.y = turn;
      group.add(mesh);
    };
    plate(route, [0.42, 0.26], [-0.44, 1.55, 0.13], 0, '#1c262d', '#ffd200');
    plate(ka.advert, [1.5, 0.36], [0, 2.22, 0.12], 0, '#2f7fae');
    plate(route, [0.5, 0.3], [1.015, 1.76, -2.05], Math.PI / 2, '#1c262d', '#ffd200');
    plate(route, [0.5, 0.3], [-1.015, 1.76, -2.05], -Math.PI / 2, '#1c262d', '#ffd200');
    plate(ka.doorSign, [0.7, 0.13], [1.015, 1.06, -4.05], Math.PI / 2, yellow, '#b3241c');
    plate(route, [0.4, 0.25], [0.5, 1.38, -5.13], Math.PI);
    return group;
  }

  /** Four parts for a whole row of parked cars. */
  function createParkedCars(cars: readonly { x: number; z: number; colour: string; turned: boolean }[]) {
    const group = new THREE.Group();
    const place = new THREE.Matrix4();
    const colour = new THREE.Color();
    for (const [shape, takesColour] of [[car.body, true], [car.details, false]] as const) {
      const mesh = new THREE.InstancedMesh(shape, takesColour ? painted() : paint, cars.length);
      cars.forEach(({ x, z, colour: tone, turned }, i) => {
        place.makeRotationY(turned ? Math.PI : 0).setPosition(x, 0, turned ? z - 4.2 : z);
        mesh.setMatrixAt(i, place);
        if (takesColour) mesh.setColorAt(i, colour.set(tone));
      });
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    return group;
  }

  return { createCar, createMarshrutka, createParkedCars };
}
export type Vehicles = ReturnType<typeof createVehicles>;

/** Small figures for the pavement. */
export function figureShape() {
  const material = painted();
  const body = new Model()
    .add(material, stick([-0.08, 0.1, 0], [-0.07, 0.8, 0], 0.075, 8), '#8a8a92')
    .add(material, stick([0.08, 0.1, 0.05], [0.07, 0.8, 0], 0.075, 8), '#8a8a92')
    .add(material, ball([0.46, 0.76, 0.3], 14), '#fff', { at: [0, 1.12, 0] })
    .add(material, ball([0.24, 0.29, 0.25], 14), '#e7b897', { at: [0, 1.62, 0] })
    .add(material, ball([0.26, 0.2, 0.27], 14), '#4a3832', { at: [0, 1.7, 0.01] });
  return bakeSun(body.shapes()[0]?.[1] ?? new THREE.BufferGeometry());
}
