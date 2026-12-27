import * as THREE from 'three';
import type { Speaker } from '../dialogue/speakers';
import { SLOTS, createPeople } from './people';
import type { Beat, JourneyPlan, JourneyState } from '../game/types';
import { createCity } from './city';
import { clamp, ease, lerp } from './kit';
import { createLight, createReflections, MIRROR_LAYER } from './light';
import { createMaterials } from './materials';
import { planStreet } from './street';
import { createTraffic, type Traffic } from './traffic';
import { createOuterSkin, createVan, VAN } from './van';
import { createVehicles } from './vehicles';

export type EndingShot = 'street' | 'grandma';

/** Where the player stands before each person in the exit scene: x, and distance forward. */
const STATIONS: readonly (readonly [x: number, d: number])[] = [
  [0.2, 0.3],
  ...SLOTS.map((d) => [0.24, d - 0.68] as const),
  [0.5, 3.7],
];
const EYES = 1.5;
const SKY = '#6f9fbd';
const OUTSIDE = { x: 2.1, y: 0.95, d: 3.4 };

/** The whole picture: the van, the people, the street, and the camera that is our body. */
export function createWorld(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(SKY);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#f0c492', 35, 210);
  scene.environment = createReflections(renderer);
  scene.environmentIntensity = 0.42;
  const camera = new THREE.PerspectiveCamera(70, 1, 0.035, 480);
  camera.rotation.order = 'YXZ';

  const m = createMaterials();
  const vehicles = createVehicles();
  const city = createCity(vehicles);
  const van = createVan(m);
  const skin = createOuterSkin();
  const people = createPeople(m);
  const light = createLight(scene);
  const ourVan = vehicles.createMarshrutka('51');
  ourVan.position.set(0, -VAN.aboveRoad, 0.2);
  scene.add(city.root, van.inside, skin, people.root, ourVan);

  // The mirror films the driver's face with a second small camera.
  const reflection = new THREE.WebGLRenderTarget(320, 112, { samples: 4 });
  reflection.texture.wrapS = THREE.RepeatWrapping;
  reflection.texture.repeat.x = -1;
  const mirrorCamera = new THREE.PerspectiveCamera(17, 320 / 112, 0.05, 4);
  mirrorCamera.position.set(-0.36, 1.47, -4.95);
  mirrorCamera.lookAt(-0.42, 1.42, -3.62);
  mirrorCamera.layers.set(MIRROR_LAYER);
  for (const part of [people.people.driver.root, people.people.driver.armGroup]) part.traverse((object) => object.layers.enable(MIRROR_LAYER));
  const mirror = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.03), new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: 0.5 }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.335, 0.117), new THREE.MeshBasicMaterial({ map: reflection.texture }));
  glass.position.z = 0.017;
  mirror.add(frame, glass);
  mirror.position.set(-0.08, 1.655, -3.8);
  mirror.rotation.set(0.06, 0.1, 0);
  van.inside.add(mirror);

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
  const eye = { x: 0.2, y: EYES, z: 0, yaw: 0, pitch: 0, roll: 0 };
  let traffic: Traffic = { vehicles: [], advance() {} };
  let time = 0;
  let speed = 0;
  let lurch = 0;
  let jolt = 0;
  let nextBump = 1;
  let shake = 0;
  let tugged = 0;
  let sinceThanks = -1;
  let door = 0;
  let ending: EndingShot | null = null;
  let position = 0;
  let endingFrom = 0;
  let endingTime = 0;
  let isFresh = true;
  let slowness = 0;
  let sharpness = Math.min(window.devicePixelRatio, 1.75);

  const point = new THREE.Vector3();
  const us = new THREE.Vector3();

  function showInside(isInside: boolean) {
    van.inside.visible = isInside;
    ourVan.visible = !isInside;
    if (!isInside) skin.visible = false;
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(sharpness);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Phones held upright see enough to both sides, and wide screens are not too wide.
    const half = clamp(0.58 / camera.aspect, 0.6, 1.22);
    camera.fov = THREE.MathUtils.radToDeg(Math.atan(half)) * 2;
    // The horizon is above the middle, because the button needs the lower part.
    camera.setViewOffset(w, h, 0, h * (w < h ? 0.12 : 0.06), w, h);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  /** Where our eyes want to be, and where they look. */
  function aim(state: JourneyState) {
    const target = { x: 0.2, y: EYES, z: 0, yaw: 0, pitch: -0.03 };
    const look = (x: number, y: number, z: number, how = 1) => {
      target.yaw = Math.atan2(target.x - x, target.z - z) * how;
      target.pitch = Math.atan2(y - target.y, Math.hypot(x - target.x, z - target.z)) * how;
    };

    if (ending === 'street') {
      Object.assign(target, { x: 2.45, y: 1.0, z: 0.55 + (position - endingFrom) });
      look(0.85, 0.72, -1.6);
      return target;
    }
    if (ending === 'grandma') {
      Object.assign(target, { x: 0.13, y: 1.4, z: -0.36 });
      look(-0.2, 1.33, -1.16);
      return target;
    }
    if (state.stage === 'riding') {
      // Near the stop we look out of the right window, as anyone would.
      const left = state.ride.stopPosition - state.ride.position;
      const isNear = clamp((95 - left) / 30, 0, 1) * clamp((left + 25) / 15, 0, 1);
      target.yaw = Math.sin(time * 0.37) * 0.05 - 0.05 - isNear * 0.24;
      target.x += isNear * 0.05;
      return target;
    }

    const { beats, index, progress } = state.exit;
    const beat = beats[Math.min(index, beats.length - 1)];
    if (!beat) return target;
    if (sinceThanks > 1 || index >= beats.length) {
      Object.assign(target, { x: OUTSIDE.x, y: OUTSIDE.y, z: -OUTSIDE.d });
      look(-0.2, 1.05, -3.75);
      return target;
    }
    const order = [...new Set(beats.map(({ who }) => who))];
    const place = order.indexOf(beat.who);
    const from = STATIONS[place] ?? [0.2, 0];
    const to = STATIONS[place + 1] ?? from;
    // While a bag holds us, we have already squeezed past its owner.
    const way = beat.action === 'squeeze' ? progress * 0.92 : beat.action === 'tug' ? 0.72 + progress * 0.1 : 0;
    const side = Math.sin(way * Math.PI);
    target.x = lerp(from[0], to[0], way) + side * 0.15;
    target.z = -lerp(from[1], to[1], way);
    // Standing passengers duck a little, and so do we between the racks.
    target.y = EYES + (place > 0 && beat.who !== 'driver' ? 0.06 : 0) - side * 0.05;
    people.headOf(beat.who, point);
    if (beat.action === 'tug') look(0.12, 0.3, -1.02, 0.62);
    else {
      look(point.x, point.y - 0.03, point.z, beat.action === 'squeeze' ? 0.72 : 0.9);
      target.yaw = clamp(target.yaw, -1.2, 1.75);
    }
    return target;
  }

  return {
    canvas,

    /** Builds a new street and seats everyone. */
    start(plan: JourneyPlan, random: () => number) {
      traffic = createTraffic(random);
      city.build(planStreet(plan.stopPosition, random), traffic);
      people.insideAgain();
      people.start(plan.crowd);
      showInside(true);
      skin.visible = false;
      ending = null;
      sinceThanks = -1;
      door = tugged = shake = 0;
      speed = plan.speed;
      position = 0;
      isFresh = true;
    },

    react(beat: Beat) {
      people.react(beat);
      if (beat.who === 'driver' && beat.action === 'thanks') sinceThanks = 0;
      if (beat.action === 'nudge') shake = Math.max(shake, 0.4);
    },
    driverMood: people.driverMood,
    talk: people.talk,
    tug() {
      tugged = 1;
      shake = Math.max(shake, 0.7);
    },
    slip() {
      shake = Math.max(shake, 0.35);
    },
    bang() {
      shake = 1.6;
    },

    /** Cuts to the last shot. */
    end(shot: EndingShot) {
      ending = shot;
      endingFrom = position;
      endingTime = 0;
      isFresh = shot === 'street';
      if (shot === 'street') {
        showInside(false);
        people.leanOut();
      } else {
        skin.visible = false;
        people.offerApple();
      }
    },

    /** Moves everything and draws one picture. `voice` is how loudly we are shouting now. */
    update(seconds: number, state: JourneyState, voice: number) {
      time += seconds;
      // After the ending, the van drives on without the rules.
      if (ending) {
        endingTime += seconds;
        const wanted = ending === 'street' ? 0.25 + Math.max(0, endingTime - 1.2) * 0.35 : 9;
        speed = ease(speed, Math.min(wanted, 9), 1.5, seconds);
        position += speed * seconds;
      } else {
        const before = speed;
        speed = state.ride.speed;
        position = state.ride.position;
        const pull = seconds > 0 ? clamp((before - speed) / seconds, -4, 8) : 0;
        lurch = ease(lurch, pull * 0.035, 5, seconds);
      }
      if (ending) lurch = ease(lurch, 0, 5, seconds);

      const pace = clamp(speed / 11, 0, 1.2);
      nextBump -= seconds * pace;
      if (nextBump < 0) {
        nextBump = 0.7 + Math.random() * 2;
        jolt += 0.02 + Math.random() * 0.03;
      }
      jolt = ease(jolt, 0, 9, seconds);
      const sway = (Math.sin(time * 1.25) * 0.02 + Math.sin(time * 2.9) * 0.009) * pace;
      const bump = jolt * Math.sin(time * 26) + Math.sin(time * 47) * 0.0012 * (0.4 + pace);

      if (sinceThanks >= 0) sinceThanks += seconds;
      const beat = state.stage === 'leaving' ? state.exit.beats[state.exit.index] : undefined;
      const isOut = sinceThanks > 1;
      const closing = beat?.action === 'door' ? state.exit.progress : 0;
      const isClosed = sinceThanks >= 0 && state.exit.index >= state.exit.beats.length;
      door = ease(door, isClosed ? 0 : sinceThanks > 0.45 ? 1.25 * (1 - closing * 0.9) : 0, isClosed && state.exit.slammed ? 30 : 8, seconds);
      van.door.rotation.y = door;
      if (!ending) skin.visible = isOut && eye.x > VAN.wall + 0.2;

      traffic.advance(seconds, position, speed);
      city.update(position);
      light.update(seconds, position, ending === 'street');
      van.wheel.rotation.z = Math.sin(time * 0.9) * 0.16 * pace;
      van.charm.rotation.set(lurch * 1.6 + Math.sin(time * 4) * 0.08 * pace, 0, Math.sin(time * 3.1) * 0.16 * pace + sway * 3);

      tugged = ease(tugged, 0, 6, seconds);
      shake = ease(shake, 0, 5, seconds);
      const target = aim(state);
      const follow = isFresh ? 1000 : ending ? 5 : isOut ? 3.4 : beat?.action === 'squeeze' ? 7 : 3.6;
      for (const key of ['x', 'y', 'z', 'yaw', 'pitch'] as const) eye[key] = ease(eye[key], target[key], follow, seconds || 1);
      isFresh = false;

      const squeeze = beat?.action === 'squeeze' ? state.exit.progress : 0;
      const effort = squeeze > 0 && state.exit.pressed ? 1 : 0;
      eye.roll = ease(eye.roll, squeeze ? -0.12 * Math.sin(squeeze * Math.PI) : 0, 6, seconds);
      const isBody = ending !== 'street' && !isOut;
      const body = isBody ? calm : 0;
      const rattle = (shake * 0.035 + voice ** 2 * 0.007 + effort * 0.004) * calm;
      camera.position.set(
        eye.x + (sway * 1.1 + Math.sin(time * 0.7) * 0.006) * body + Math.sin(time * 61) * rattle,
        eye.y + bump * 0.55 * body + Math.sin(time * 1.6) * 0.004 + Math.sin(time * 53) * rattle,
        eye.z - lurch * body,
      );
      camera.rotation.set(
        eye.pitch - (lurch * 0.35 + bump * 0.2) * body + voice * 0.03,
        eye.yaw + Math.sin(time * 0.53) * 0.008,
        eye.roll + sway * 0.9 * body + Math.sin(time * 44) * rattle * 0.5,
      );
      us.set(eye.x, eye.y, eye.z);
      people.update(seconds, time, { sway: sway * 1.6 - lurch * 0.1, jolt: bump * 0.5 }, us, beat, squeeze, tugged, ending === 'street');

      if (van.inside.visible) {
        glass.visible = false;
        const { fog } = scene;
        scene.fog = null;
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(reflection);
        renderer.setClearColor('#8b7a6c');
        renderer.render(scene, mirrorCamera);
        renderer.setRenderTarget(null);
        renderer.setClearColor(SKY);
        renderer.shadowMap.autoUpdate = true;
        scene.fog = fog;
        glass.visible = true;
      }
      renderer.render(scene, camera);

      // Slow phones get a softer picture instead of a slower one.
      slowness = lerp(slowness, seconds > 0.024 ? 1 : 0, 0.02);
      if (slowness > 0.7 && sharpness > 0.8) {
        sharpness = Math.max(0.8, sharpness * 0.8);
        slowness = 0;
        resize();
      }
    },

    /** Where a speaker's head is on the screen, in CSS pixels, or null if it is behind us. */
    whereIs(who: Speaker) {
      people.headOf(who, point);
      point.y += 0.16;
      point.project(camera);
      const visible = point.z < 1;
      return {
        x: visible ? (point.x * 0.5 + 0.5) * canvas.clientWidth : canvas.clientWidth * 0.3,
        y: visible ? (0.5 - point.y * 0.5) * canvas.clientHeight : canvas.clientHeight * 0.3,
      };
    },
  };
}
export type World = ReturnType<typeof createWorld>;
