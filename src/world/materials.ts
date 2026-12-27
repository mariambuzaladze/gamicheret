import * as THREE from 'three';
import { carpet, knit, plaid, roses, seatFabric, vinyl, weave } from './textures';

/** Lit materials, for everything inside the van. Colours come from the shapes themselves. */
const lit = (options: THREE.MeshStandardMaterialParameters) =>
  new THREE.MeshStandardMaterial({ vertexColors: true, ...options });

export function createMaterials() {
  return {
    skin: lit({ roughness: 0.52, envMapIntensity: 0.9 }),
    cloth: lit({ roughness: 0.95, bumpMap: weave(), bumpScale: 0.5 }),
    wool: lit({ roughness: 1, bumpMap: knit(), bumpScale: 2.2 }),
    hair: lit({ roughness: 0.62 }),
    plastic: lit({ roughness: 0.6 }),
    metal: lit({ roughness: 0.32, metalness: 0.35 }),
    eyes: lit({ roughness: 0.08, envMapIntensity: 1.6 }),
    scarf: lit({ roughness: 0.8, map: roses('#8d2433') }),
    redPlaid: lit({ roughness: 0.55, map: plaid('#c8322b', '#2f5fa8') }),
    bluePlaid: lit({ roughness: 0.55, map: plaid('#2c5cab', '#c8322b') }),
    seat: lit({ roughness: 1, map: seatFabric() }),
    carpet: lit({ roughness: 1, map: carpet() }),
    floor: lit({ roughness: 0.75, map: vinyl() }),
    glass: new THREE.MeshStandardMaterial({
      color: '#a9c4c4', transparent: true, opacity: 0.13, roughness: 0.05, depthWrite: false,
    }),
  };
}

export type Materials = ReturnType<typeof createMaterials>;

/** The low sun, seen from the van: from the right, a little behind us. */
export const SUN = new THREE.Vector3(0.72, 0.5, 0.48).normalize();

/**
 * The street does not need real lights. Its light and shade are painted onto the shapes
 * once, which is much cheaper on a phone.
 */
export function bakeSun(shape: THREE.BufferGeometry, strength = 1) {
  const normal = shape.getAttribute('normal');
  const colour = shape.getAttribute('color');
  const point = new THREE.Vector3();
  for (let i = 0; i < normal.count; i++) {
    point.fromBufferAttribute(normal, i);
    const sun = Math.max(0, point.dot(SUN)) * strength;
    const sky = 0.5 + 0.5 * point.y;
    // Shade is cool and sunlight is warm.
    colour.setXYZ(
      i,
      colour.getX(i) * (0.34 + sky * 0.16 + sun * 0.95),
      colour.getY(i) * (0.35 + sky * 0.18 + sun * 0.76),
      colour.getZ(i) * (0.42 + sky * 0.24 + sun * 0.5),
    );
  }
  return shape;
}

export const painted = (options: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ vertexColors: true, ...options });
