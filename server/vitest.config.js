import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: './tests/global-setup.js',
    setupFiles: './tests/env.js',
    // The API tests share one database.
    fileParallelism: false,
    // Reusing one worker saves starting the app again for every file.
    isolate: false,
  },
});
