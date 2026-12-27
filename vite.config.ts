// Vite and Vitest share this file. `vitest/config` is Vite's own defineConfig
// with the extra `test` section added.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Tests run in plain Node, with no simulated browser. The game rules must
    // not need one.
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
