import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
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
        test: { name: 'functions', include: ['supabase/functions/**/*.test.ts'], environment: 'node' },
      },
      {
        extends: true,
        test: { name: 'database', include: ['supabase/tests/**/*.test.ts'], environment: 'node' },
      },
    ],
  },
});
