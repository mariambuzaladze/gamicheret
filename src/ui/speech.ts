import type { Line, Speaker } from '../dialogue/speakers';

/** Longer lines stay longer, so there is time to read them. */
export const readingTime = (text: string) => 1 + text.length * 0.045;

type Spot = { readonly x: number; readonly y: number };

/** Shows what people say, one line at a time, in a bubble that follows the speaker. */
export function createSpeech(
  bubble: HTMLElement,
  whereIs: (who: Speaker) => Spot,
  onLine: (line: Line, seconds: number) => void,
) {
  let waiting: Line[] = [];
  let current: Line | null = null;
  let timeLeft = 0;

  function show(line: Line) {
    current = line;
    timeLeft = readingTime(line.text);
    bubble.textContent = line.text;
    bubble.dataset.who = line.who;
    bubble.classList.remove('visible');
    // Reading the size restarts the pop-up animation.
    void bubble.offsetWidth;
    bubble.classList.add('visible');
    onLine(line, timeLeft * 0.75);
  }

  function follow({ who }: Line) {
    const { x, y } = whereIs(who);
    const margin = 12;
    const { offsetWidth: w, offsetHeight: h } = bubble;
    const { innerWidth, innerHeight } = window;
    const left = Math.max(margin, Math.min(x - w / 2, innerWidth - w - margin));
    // Never so low that the bubble meets the button.
    const top = Math.max(margin + 4, Math.min(y - h - 16, innerHeight * 0.55 - h));
    bubble.style.transform = `translate(${left}px, ${top}px)`;
    bubble.style.setProperty('--tail', `${Math.max(20, Math.min(x - left, w - 20))}px`);
  }

  function stop() {
    waiting = [];
    current = null;
    timeLeft = 0;
    bubble.classList.remove('visible');
  }

  return {
    /** Says these lines now, interrupting anyone who was talking. */
    say(lines: readonly Line[]) {
      if (!lines[0]) return;
      waiting = lines.slice(1);
      show(lines[0]);
    },
    isQuiet: () => !current,
    stop,
    update(seconds: number) {
      if (!current) return;
      timeLeft -= seconds;
      if (timeLeft <= 0) {
        const next = waiting.shift();
        if (!next) return stop();
        show(next);
      }
      follow(current);
    },
  };
}
