import * as THREE from 'three';
import { luck } from './kit';
import { picture } from './textures';

/** Objects on this layer also appear in the driver's mirror, so lights must be on it too. */
export const MIRROR_LAYER = 1;

/** Evening sun through the right windows, as a picture that the lamp projects. */
function windowShadows() {
  return picture(256, 256, (pen) => {
    pen.fillStyle = '#2c2624';
    pen.fillRect(0, 0, 256, 256);
    pen.filter = 'blur(3px)';
    pen.fillStyle = '#fff';
    for (const [x, w] of [[14, 48], [70, 50], [128, 52], [188, 54]] as const) pen.fillRect(x, 58, w, 118);
    pen.filter = 'none';
  });
}

/** Soft reflections, made from a tiny room with one bright side. */
export function createReflections(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  const wall = (colour: string, strength: number, at: [number, number, number], size: [number, number, number]) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(strength), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...at);
    room.add(mesh);
  };
  wall('#5b5048', 0.5, [0, 0, 0], [10, 10, 10]);
  wall('#ffd39a', 5, [4.6, 1, 0], [0.2, 2.4, 7]);
  wall('#9fc4dd', 2.2, [-4.6, 1, 0], [0.2, 2.4, 7]);
  wall('#ffe6c0', 2.5, [0, 1.4, -4.6], [6, 2.4, 0.2]);
  const maker = new THREE.PMREMGenerator(renderer);
  const { texture } = maker.fromScene(room, 0.05);
  maker.dispose();
  return texture;
}

export function createLight(scene: THREE.Scene) {
  const fill = new THREE.HemisphereLight('#ffe8cc', '#b09a8c', 1.5);

  // The sun is really low, so that it reaches faces under the luggage racks.
  const sun = new THREE.SpotLight('#ffbf78', 0, 0, 0.42, 0.5, 0);
  sun.position.set(6, 2.0, 2.0);
  sun.target.position.set(0, 1.28, -1.7);
  sun.map = windowShadows();
  // Smaller versions of the picture would leave a bright line along its edge.
  sun.map.generateMipmaps = false;
  sun.map.minFilter = THREE.LinearFilter;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 3;
  sun.shadow.camera.far = 11;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3;

  const sky = new THREE.DirectionalLight('#a9cbe6', 0.75);
  sky.position.set(-3, 2, 1);
  // Light from the windshield draws an edge around everyone.
  const front = new THREE.DirectionalLight('#ffdcae', 1.1);
  front.position.set(0.4, 1.4, -5);

  for (const light of [fill, sun, sky, front]) light.layers.enable(MIRROR_LAYER);
  scene.add(fill, sun, sun.target, sky, front);

  // Dust, which is only visible because of the sun
  const random = luck(5);
  const spots = new Float32Array(150 * 3);
  for (let i = 0; i < spots.length; i += 3) {
    spots[i] = random() * 1.6 - 0.8;
    spots[i + 1] = 0.7 + random() * 1.1;
    spots[i + 2] = -0.25 - random() * 3.6;
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  const speck = picture(32, 32, (pen) => {
    const soft = pen.createRadialGradient(16, 16, 0, 16, 16, 16);
    soft.addColorStop(0, '#fff');
    soft.addColorStop(1, '#000');
    pen.fillStyle = soft;
    pen.fillRect(0, 0, 32, 32);
  });
  const glow = new THREE.PointsMaterial({ color: '#ffdca6', size: 0.006, map: speck, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
  const dust = new THREE.Points(shape, glow);
  scene.add(dust);

  // Slanted beams from the windows on the right
  const beams = new THREE.Group();
  const haze = new THREE.MeshBasicMaterial({
    map: picture(64, 64, (pen) => {
      const fade = pen.createLinearGradient(0, 0, 64, 0);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, '#fff');
      pen.fillStyle = fade;
      pen.fillRect(0, 0, 64, 64);
      const edges = pen.createLinearGradient(0, 0, 0, 64);
      edges.addColorStop(0, '#000');
      edges.addColorStop(0.5, 'rgba(0,0,0,0)');
      edges.addColorStop(1, '#000');
      pen.fillStyle = edges;
      pen.fillRect(0, 0, 64, 64);
    }),
    color: '#ffb868', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  for (const [d, tilt] of [[0.9, 0.12], [1.55, 0.1], [2.3, 0.13], [2.95, 0.1]] as const) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.62), haze);
    beam.position.set(0.12, 1.2, -d);
    beam.rotation.set(0, 0.25, tilt);
    beams.add(beam);
  }
  scene.add(beams);

  let strength = 0;
  return {
    /** Houses and trees pass in front of the sun as we drive. */
    update(seconds: number, position: number, outside: boolean) {
      const shade = Math.sin(position * 0.21) + Math.sin(position * 0.083 + 2) + 0.6 * Math.sin(position * 0.63);
      const wanted = outside ? 1 : THREE.MathUtils.clamp(0.75 + shade * 0.4, 0.22, 1);
      strength += (wanted - strength) * (1 - Math.exp(-9 * seconds));
      sun.intensity = 5.2 * strength;
      glow.opacity = 0.6 * strength;
      haze.opacity = 0.1 * strength;
      dust.position.y = Math.sin(position * 0.03 + performance.now() / 4000) * 0.05;
      dust.visible = beams.visible = !outside;
    },
  };
}
