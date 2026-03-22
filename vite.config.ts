import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5174,
    strictPort: true, // Fail if 5174 is already in use
  },
});
