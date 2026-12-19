import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Matches a module inside one of the given packages (POSIX or Windows separators). */
const inPackages = (names) => new RegExp(`node_modules[\\\\/](${names.join('|')})[\\\\/]`);

const VENDOR_CHUNKS = [
  { name: 'vendor-react', test: inPackages(['react', 'react-dom', 'scheduler']) },
  { name: 'vendor-router', test: inPackages(['react-router', 'react-router-dom']) },
  { name: 'vendor-motion', test: inPackages(['framer-motion', 'motion-dom', 'motion-utils']) },
  { name: 'vendor-konva', test: inPackages(['konva', 'react-konva', 'react-reconciler', 'its-fine']) },
];

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks: they change far less often than app code,
        // so repeat visits keep them cached across deploys.
        codeSplitting: {
          groups: VENDOR_CHUNKS,
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: false,
    include: ['src/**/*.test.{js,jsx}'],
  },
});
