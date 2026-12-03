import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    // Stop before booting anything when Postgres or Redis is down.
    globalSetup: ['./test/support/require-services.ts'],
    // Each file boots the full app (Nest, Prisma pool, BullMQ worker): one at a time, not one per CPU.
    fileParallelism: false,
    // A boot or request stuck on a lost connection fails the test instead of hanging the run.
    hookTimeout: 20_000,
    testTimeout: 15_000,
  },
});
