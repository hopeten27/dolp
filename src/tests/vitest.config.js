import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    testTimeout: 60000, // 60 seconds
    include: ['**/*.test.js'], // Match test files
    environment: 'node' // Node environment for Puppeteer
  }
});