import { defineConfig } from 'vitest/config';

// The worker's rules, run in Node: Request, Response and Headers are the same web standards there.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
