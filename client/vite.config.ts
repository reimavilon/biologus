import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.BASE_URL || '/',
  server: {
    allowedHosts: ['.lhr.life'],
  },
});
