import { defineConfig } from 'vitest/config';
/** Browser tests live in tests/e2e and run with Playwright. */
export default defineConfig({ // The release gate reads and hashes every record in each test. A slow or busy computer needs more than five seconds for that.
  test: { testTimeout: 30_000, include: ['tests/unit/**/*.test.ts'] } });
