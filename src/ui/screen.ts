import type { Action } from '../game/types';
import { ka } from '../i18n/ka';

const find = <T extends HTMLElement>(id: string) => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`#${id} is missing from index.html`);
  return element as T;
};

/** Everything on the page that is not the 3D picture. */
export function createScreen() {
  const page = find('game');
  const button = find<HTMLButtonElement>('button');
  const label = find('label');
  const hint = find('hint');
  const shout = find('shout');
  const caption = find('caption');
  const toast = find('toast');
  const again = find<HTMLButtonElement>('again');
  const share = find<HTMLButtonElement>('share');
  find('title').textContent = ka.title;
  find('subtitle').textContent = ka.subtitle;
  again.textContent = ka.again;
  share.textContent = ka.share;
  let hideShout = 0;

  const write = (element: HTMLElement, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };

  return {
    canvas: find<HTMLCanvasElement>('scene'),
    bubble: find('bubble'),
    button,
    again,
    share,

    show(stage: 'riding' | 'leaving' | 'ending') {
      page.dataset.stage = stage;
      button.hidden = stage === 'ending';
      find('ending').hidden = stage !== 'ending';
    },

    /** Plays the film title again. */
    playTitle() {
      const card = find('card');
      card.classList.remove('playing');
      void card.offsetWidth;
      card.classList.add('playing');
    },

    /** The one button says what we would say or do now. */
    offer(action: Action | 'shout', isWaiting: boolean, showHint: boolean) {
      write(label, action === 'shout' ? ka.shout : ka.actions[action]);
      button.dataset.action = action;
      button.classList.toggle('waiting', isWaiting);
      const isHeld = action === 'shout' || action === 'squeeze' || action === 'door';
      write(hint, action === 'tug' ? ka.tapFast : isHeld ? ka.hold : '');
      hint.classList.toggle('visible', showHint && !isWaiting && (isHeld || action === 'tug'));
    },

    /** The shout itself grows on the screen while we breathe in. 0 hides it. */
    voice(loudness: number) {
      page.style.setProperty('--voice', loudness.toFixed(3));
      if (loudness === 0) return;
      clearTimeout(hideShout);
      const [start, vowel, end] = ka.shoutParts;
      write(shout, `${start}${(vowel ?? '').repeat(1 + Math.round(loudness * 7))}${end}`);
      shout.className = 'visible';
    },
    shoutOut() {
      shout.className = 'visible gone';
      clearTimeout(hideShout);
      hideShout = window.setTimeout(() => (shout.className = ''), 700);
    },

    hush() {
      if (shout.className === 'visible') shout.className = '';
    },

    ending(text: string) {
      caption.textContent = text;
      caption.focus({ preventScroll: true });
    },
    toast(text: string) {
      toast.textContent = text;
      toast.classList.add('visible');
      setTimeout(() => toast.classList.remove('visible'), 2200);
    },
    fail() {
      page.dataset.stage = 'broken';
      caption.textContent = ka.noPictures;
      find('ending').hidden = false;
      button.hidden = again.hidden = share.hidden = true;
    },
  };
}
