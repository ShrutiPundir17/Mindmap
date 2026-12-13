import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // The commit being released, so error reports say which version broke.
    __APP_VERSION__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'dev'),
  },
  // The code is public anyway, and this turns a reported position into a line.
  build: { sourcemap: true },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'app',
          include: ['src/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: './src/test/setup.ts',
        },
      },
      {
        extends: true,
        test: { name: 'database', include: ['supabase/tests/**/*.test.ts'], environment: 'node' },
      },
    ],
  },
});
