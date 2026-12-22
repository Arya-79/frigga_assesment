import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The first run downloads MongoDB, so setup gets a long timeout.
  test: { include: ['tests/**/*.test.js'], hookTimeout: 180_000, fileParallelism: false },
});
