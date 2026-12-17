import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Integration tests use the pod_test database from .env.test (copy .env.example; never commit it).
if (existsSync('.env.test')) process.loadEnvFile('.env.test');

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 15_000,
  },
});
