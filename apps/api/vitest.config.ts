import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    // Run test files sequentially to prevent data conflicts
    // Each test file cleans up shared data, which affects parallel tests
    fileParallelism: false,
    env: {
      // Load test environment variables
      NODE_ENV: 'test',
    },
    // Increase timeout for database operations
    testTimeout: 30000,
    hookTimeout: 30000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'dist/', 'tests/'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@kameleon/db': path.resolve(__dirname, '../../packages/db/src'),
      '@kameleon/platform-types': path.resolve(__dirname, '../../packages/platform-types/src'),
      '@kameleon/platform-tenancy': path.resolve(__dirname, '../../packages/platform-tenancy/src'),
      '@kameleon/platform-authz': path.resolve(__dirname, '../../packages/platform-authz/src'),
      '@kameleon/platform-audit': path.resolve(__dirname, '../../packages/platform-audit/src'),
    },
  },
});
