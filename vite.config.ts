import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
    return {
      base: './',
      server: {
        port: 3000,
        host: '0.0.0.0',
        // server.ts appends every HTTP request to this file; watching it
        // triggers a full-page reload after each request and can loop forever.
        watch: {
          ignored: ['**/server.log', '**/dist/**', '**/extension-package/**'],
        },
      },
      plugins: [react()],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
