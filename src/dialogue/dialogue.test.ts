import { expect, test } from 'vitest';
import { writeScene } from '../game/exit';
import { everyone } from '../game/plan';
import type { Outcome } from '../game/types';
import { ka } from '../i18n/ka';
import { chats } from './chats.ka';
import { createChatter } from './chatter';
import { endingOf, endings } from './endings.ka';
import * as lines from './lines.ka';

/** Every text in an object, however deeply it is nested. */
const texts = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];

const spoken = [...texts(lines.driver), ...texts(lines.grandma), ...texts(lines.answers), ...texts(lines.doorClosed), ...chats.flatMap((chat) => chat.lines.map(({ text }) => text))];

test('everything is written in Georgian', () => {
  for (const text of [...texts({ ...ka }), ...spoken, ...texts(endings)]) {
    expect(text).toMatch(/\p{Script=Georgian}/u);
    // Latin letters in Georgian text are nearly always a typing mistake.
    expect(text.replace('3D', '')).not.toMatch(/[A-Za-z]/);
  }
});

test('spoken lines are short enough to read in a moving marshrutka', () => {
  for (const text of spoken) expect(text.length, text).toBeLessThanOrEqual(58);
});

test('everyone has an answer to everything the player can do', () => {
  for (const { who, action } of writeScene(everyone)) {
    if (action !== 'door') expect(lines.answers[who][action], `${who}: ${action}`).toBeDefined();
  }
});

test('each way to finish has its own joke', () => {
  const end = (outcome: Partial<Outcome>, whispered = false) =>
    endingOf({ stopped: 'atStop', exit: 'out', slammed: false, ...outcome }, whispered);
  expect(end({})).toBe('perfect');
  expect(end({ slammed: true })).toBe('slammed');
  expect(end({ stopped: 'early' })).toBe('early');
  expect(end({ stopped: 'late', slammed: true })).toBe('late');
  expect(end({ exit: 'carriedOff' })).toBe('carriedOff');
  expect(end({ stopped: 'missed', exit: null })).toBe('missed');
  expect(end({ stopped: 'missed', exit: null }, true)).toBe('whispered');
});

test('passengers do not repeat themselves, and hush near the stop', () => {
  const chatter = createChatter(chats, () => 0.5);
  const heard = chats.map(() => chatter.listen(10, 200));
  expect(new Set(heard).size).toBe(chats.length);
  expect(chatter.listen(10, 30)).toBeNull();
});
