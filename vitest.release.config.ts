import { defineConfig } from 'vitest/config';
/** Runs the real `astro build`, so it is kept apart from the quick unit tests. */
export default defineConfig({ test: { include: ['tests/release/**/*.test.ts'], testTimeout: 180_000, hookTimeout: 180_000 } });
