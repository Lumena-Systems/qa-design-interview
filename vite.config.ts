import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  root: local('./frontend'),
  plugins: [react(), tailwindcss()],
  resolve: { alias: {
    '@': local('./frontend/src'),
    '@shared': local('./shared'),
    '@lumena/ui': local('./frontend/lumena-ui-entry.ts'),
  } },
  server: { host: '127.0.0.1', port: 3001 },
});
