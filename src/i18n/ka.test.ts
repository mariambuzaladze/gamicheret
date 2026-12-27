import { expect, test } from 'vitest';
import { ka } from './ka';

test.each(Object.entries(ka))('"%s" is written in Georgian', (_key, text) => {
  expect(text).toMatch(/\p{Script=Georgian}/u);
});
