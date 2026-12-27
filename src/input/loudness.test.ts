import { expect, test } from 'vitest';
import { config } from '../game/config';
import { loudnessAfter } from './loudness';

test('loudness grows while holding and stops at the maximum', () => {
  expect(loudnessAfter(0)).toBe(0);
  expect(loudnessAfter(0.4)).toBeGreaterThan(loudnessAfter(0.2));
  expect(loudnessAfter(100)).toBe(1);
});

test('a quick tap is too quiet, but a full hold can be heard', () => {
  expect(loudnessAfter(0.1)).toBeLessThan(config.hearingThreshold);
  expect(loudnessAfter(1)).toBeGreaterThanOrEqual(config.hearingThreshold);
});
