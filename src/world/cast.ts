import type { Character } from '../game/types';
import type { Looks } from './person';

/** How the main characters look. */
export const cast: Record<Character, Looks> = {
  grandma: {
    height: 1.62, shoulders: 1.12, belly: 1.5, skin: '#dba182',
    head: { wide: 1.08, tall: 0.97, jaw: 0.92, cheeks: 1.5 }, nose: { long: 1.7, wide: 1.25 },
    brows: { colour: '#8d8583', thick: 1.15 }, hair: { style: 'none', colour: '#b9b2ae' }, hat: { style: 'scarf', colour: '#8d2433' },
    wrinkles: true, top: { colour: '#6f3152', wool: true, open: '#c9b79a' }, trousers: '#3a3340', mouth: -1, sleepy: 0.12,
  },
  driver: {
    height: 1.76, shoulders: 1.22, belly: 1.45, skin: '#c98a66',
    head: { wide: 1.06, tall: 1, jaw: 1, cheeks: 1 }, nose: { long: 2, wide: 1.4 },
    brows: { colour: '#1d1514', thick: 1.7 }, hair: { style: 'short', colour: '#2a2120' }, hat: { style: 'flat', colour: '#3c3a3e' },
    moustache: '#1d1514', stubble: true, top: { colour: '#4a4038', collar: '#2f2a28', open: '#8f9aa0' }, trousers: '#2e2c33', mouth: -0.7, sleepy: 0.35,
  },
  backpackMan: {
    height: 1.7, shoulders: 1.02, belly: 0.88, skin: '#dda27c',
    head: { wide: 0.92, tall: 1.08, jaw: 0.78, cheeks: 0.4 }, nose: { long: 1.5, wide: 1 },
    brows: { colour: '#241815', thick: 1.2 }, hair: { style: 'short', colour: '#241815' },
    stubble: true, top: { colour: '#47719a', collar: '#3a5f83', open: '#e4ded2' }, trousers: '#33384a', mouth: -0.2, sleepy: 0.4,
  },
  phoneLady: {
    height: 1.56, shoulders: 0.88, belly: 0.98, skin: '#e8b592',
    head: { wide: 0.95, tall: 1, jaw: 0.72, cheeks: 0.8 }, nose: { long: 1, wide: 0.86 },
    brows: { colour: '#4a2a1c', thick: 0.8 }, hair: { style: 'long', colour: '#7c3f22' },
    lipstick: '#c02942', top: { colour: '#d25c86', collar: '#e58aa8' }, trousers: '#3a2b3b', mouth: 0.3, sleepy: 0.1,
  },
  potatoMan: {
    height: 1.62, shoulders: 1.3, belly: 1.4, skin: '#cf8d69',
    head: { wide: 1.1, tall: 0.94, jaw: 1.05, cheeks: 1.3 }, nose: { long: 1.6, wide: 1.6 },
    brows: { colour: '#5e5350', thick: 1.5 }, hair: { style: 'balding', colour: '#7d7370' },
    moustache: '#6b605c', top: { colour: '#76583c', collar: '#5d4530', open: '#b8543f' }, trousers: '#46402f', mouth: 0.4, sleepy: 0.15,
  },
  sleeper: {
    height: 1.64, shoulders: 1.05, belly: 1.15, skin: '#d7a081',
    head: { wide: 0.98, tall: 1.05, jaw: 0.86, cheeks: 0.9 }, nose: { long: 1.9, wide: 1.1 },
    brows: { colour: '#77706e', thick: 1.3 }, hair: { style: 'short', colour: '#8f8987' },
    moustache: '#8f8987', top: { colour: '#5d6b58', wool: true, collar: '#4c5948' }, trousers: '#3b3a3a', mouth: -0.4, sleepy: 1.6,
  },
  lateMan: {
    height: 1.6, shoulders: 1, belly: 1.05, skin: '#d99a76',
    head: { wide: 1, tall: 0.98, jaw: 0.9, cheeks: 0.8 }, nose: { long: 1.3, wide: 1.2 },
    brows: { colour: '#2b1c18', thick: 1.1 }, hair: { style: 'none', colour: '#222' }, hat: { style: 'beanie', colour: '#2f6b58' },
    stubble: true, top: { colour: '#b0702c', collar: '#8d5820' }, trousers: '#2d3340', mouth: 0.2, sleepy: 0,
  },
};

/** The people who got a seat. They only fill the van, so they are simpler. */
const plain = cast.sleeper;
export const extras: readonly Looks[] = [
  { ...plain, height: 1.6, belly: 1.2, skin: '#dba88a', hair: { style: 'bun', colour: '#a39c99' }, moustache: undefined, top: { colour: '#7d4656', wool: true } },
  { ...plain, height: 1.7, hair: { style: 'balding', colour: '#c9c3c0' }, moustache: undefined, top: { colour: '#54657c' } },
  { ...plain, height: 1.66, hair: { style: 'long', colour: '#2b1c18' }, moustache: undefined, top: { colour: '#c08b3e', wool: true } },
  { ...plain, height: 1.72, hat: { style: 'flat', colour: '#59524a' }, top: { colour: '#5b4a3c' } },
  { ...plain, height: 1.62, hair: { style: 'long', colour: '#a5642f' }, moustache: undefined, top: { colour: '#4f7d72' } },
  { ...plain, height: 1.7, hair: { style: 'short', colour: '#241815' }, moustache: undefined, top: { colour: '#3d4358' } },
  { ...plain, height: 1.58, hat: { style: 'scarf', colour: '#333' }, hair: { style: 'none', colour: '#999' }, moustache: undefined, top: { colour: '#5a5148', wool: true } },
];
