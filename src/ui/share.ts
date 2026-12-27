import { ka } from '../i18n/ka';
import { GEORGIAN } from '../world/textures';

const SIZE = { width: 1080, height: 1350 };

function wrap(pen: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && pen.measureText(longer).width > width) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return [...lines, line];
}

/** Turns the last shot into a picture that looks like a still from a film. */
export function drawStill(scene: HTMLCanvasElement, caption: string) {
  const { width, height } = SIZE;
  const canvas = document.createElement('canvas');
  Object.assign(canvas, SIZE);
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;

  // Fill the picture without stretching, keeping the upper part, where the faces are.
  const zoom = Math.max(width / scene.width, height / scene.height);
  const [w, h] = [scene.width * zoom, scene.height * zoom];
  pen.drawImage(scene, (width - w) / 2, (height - h) * 0.3, w, h);

  const shade = pen.createLinearGradient(0, height * 0.55, 0, height);
  shade.addColorStop(0, 'rgba(20,12,10,0)');
  shade.addColorStop(0.6, 'rgba(20,12,10,.78)');
  shade.addColorStop(1, 'rgba(20,12,10,.94)');
  pen.fillStyle = shade;
  pen.fillRect(0, 0, width, height);

  pen.textAlign = 'center';
  pen.fillStyle = '#fff6e4';
  pen.font = `700 52px ${GEORGIAN}`;
  const lines = wrap(pen, caption, width - 130);
  lines.forEach((line, i) => pen.fillText(line, width / 2, height - 150 - (lines.length - 1 - i) * 70));
  pen.fillStyle = '#ffc91f';
  pen.font = `900 40px ${GEORGIAN}`;
  pen.fillText(ka.title, width / 2, height - 60);
  return canvas;
}

/** Opens the phone's own share sheet, or saves the picture where there is none. */
export async function shareStill(picture: HTMLCanvasElement): Promise<'shared' | 'saved' | 'closed'> {
  const blob = await new Promise<Blob | null>((done) => picture.toBlob(done, 'image/jpeg', 0.92));
  if (!blob) return 'closed';
  const file = new File([blob], 'gamicheret.jpg', { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: ka.shareText });
      return 'shared';
    } catch (error) {
      // Closing the share sheet is not a problem. Anything else falls back to saving.
      if (error instanceof DOMException && error.name === 'AbortError') return 'closed';
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return 'saved';
}
