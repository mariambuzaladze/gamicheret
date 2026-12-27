import * as THREE from 'three';
import { luck } from './kit';

/** Pictures painted with code, so nothing has to be downloaded. */
type Painter = (pen: CanvasRenderingContext2D, size: number) => void;

export const GEORGIAN = "'Noto Sans Georgian', 'BPG Arial', Sylfaen, sans-serif";

export function picture(width: number, height: number, draw: Painter, colour = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('This browser cannot draw pictures');
  draw(pen, width);
  const texture = new THREE.CanvasTexture(canvas);
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function repeating(size: number, repeat: number, draw: Painter, colour = true) {
  const texture = picture(size, size, draw, colour);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  return texture;
}

function speckle(pen: CanvasRenderingContext2D, size: number, count: number, tones: readonly string[], dot = 1.5) {
  const random = luck(size + count);
  for (let i = 0; i < count; i++) {
    pen.fillStyle = tones[Math.floor(random() * tones.length)] ?? '#888';
    pen.fillRect(random() * size, random() * size, dot, dot);
  }
}

/** The worn dotted fabric of the real seats. */
export const seatFabric = () =>
  repeating(256, 3, (pen, size) => {
    pen.fillStyle = '#93aab0';
    pen.fillRect(0, 0, size, size);
    speckle(pen, size, 5000, ['#8ba2a8', '#9db3b8', '#879da4'], 2);
    pen.fillStyle = '#5a737c';
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        // The dots grow and shrink in waves.
        const r = 2.4 + 1.9 * Math.sin((x + y) * 0.42) * Math.cos((x - y) * 0.42);
        pen.beginPath();
        pen.arc((x + (y % 2) / 2 + 0.25) * 16, (y + 0.5) * 16, Math.max(r, 0.7), 0, 7);
        pen.fill();
      }
    }
  });

/** Grey carpet on the walls and ceiling. */
export const carpet = () =>
  repeating(256, 4, (pen, size) => {
    pen.fillStyle = '#c9c4be';
    pen.fillRect(0, 0, size, size);
    speckle(pen, size, 16000, ['#b9b3ac', '#d8d3cd', '#aaa49d', '#c3beb8'], 1.6);
  });

export const vinyl = () =>
  repeating(256, 2, (pen, size) => {
    pen.fillStyle = '#8f9398';
    pen.fillRect(0, 0, size, size);
    speckle(pen, size, 5000, ['#84888d', '#9a9ea3', '#7d8186'], 2);
    const random = luck(5);
    pen.strokeStyle = 'rgba(60,58,56,.35)';
    for (let i = 0; i < 40; i++) {
      const [x, y] = [random() * size, random() * size];
      pen.lineWidth = random() * 1.6;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + (random() - 0.5) * 60, y + random() * 40);
      pen.stroke();
    }
  });

/** The bag that every grandmother owns. */
export const plaid = (main: string, second: string) =>
  repeating(128, 1, (pen, size) => {
    pen.fillStyle = '#f1ebdf';
    pen.fillRect(0, 0, size, size);
    pen.globalAlpha = 0.72;
    for (const [colour, from, width] of [[main, 6, 26], [second, 44, 10], [main, 70, 26], [second, 108, 10]] as const) {
      pen.fillStyle = colour;
      pen.fillRect(from, 0, width, size);
      pen.fillRect(0, from, size, width);
    }
    pen.globalAlpha = 0.12;
    pen.fillStyle = '#000';
    for (let i = 0; i < size; i += 4) pen.fillRect(0, i, size, 1.5);
  });

/** Small roses on a headscarf. */
export const roses = (ground: string) =>
  repeating(256, 2, (pen, size) => {
    pen.fillStyle = ground;
    pen.fillRect(0, 0, size, size);
    const random = luck(21);
    for (let i = 0; i < 26; i++) {
      const [x, y] = [random() * size, random() * size];
      const petals = random() < 0.5 ? '#e9b7a0' : '#f0d9a8';
      for (const [dx, dy] of [[-9, 5], [10, 6]] as const) {
        pen.fillStyle = '#4f6b4a';
        pen.beginPath();
        pen.ellipse(x + dx, y + dy, 7, 3.4, dx * 0.06, 0, 7);
        pen.fill();
      }
      for (let p = 0; p < 5; p++) {
        pen.fillStyle = petals;
        pen.beginPath();
        pen.arc(x + Math.cos(p * 1.257) * 5, y + Math.sin(p * 1.257) * 5, 4.6, 0, 7);
        pen.fill();
      }
      pen.fillStyle = '#a8433c';
      pen.beginPath();
      pen.arc(x, y, 3.2, 0, 7);
      pen.fill();
    }
  });

/** Height maps: light is high, dark is low. */
export const weave = () =>
  repeating(64, 14, (pen, size) => {
    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        pen.fillStyle = (x + y) % 16 ? '#b0b0b0' : '#6a6a6a';
        pen.fillRect(x, y, 8, 8);
      }
    }
  }, false);

export const knit = () =>
  repeating(64, 9, (pen, size) => {
    pen.fillStyle = '#333';
    pen.fillRect(0, 0, size, size);
    pen.strokeStyle = '#ddd';
    pen.lineWidth = 5;
    pen.lineCap = 'round';
    for (let y = -16; y < size + 16; y += 16) {
      for (let x = 0; x < size; x += 16) {
        pen.beginPath();
        pen.moveTo(x + 2, y);
        pen.lineTo(x + 8, y + 12);
        pen.lineTo(x + 14, y);
        pen.stroke();
      }
    }
  }, false);

/** A sign with Georgian text on it. */
export const sign = (text: string, back: string, front = '#fffaf0', width = 512, height = 128) =>
  picture(width, height, (pen) => {
    pen.fillStyle = back;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = front;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `800 ${height * 0.56}px ${GEORGIAN}`;
    pen.fillText(text, width / 2, height * 0.54, width * 0.9);
  });
