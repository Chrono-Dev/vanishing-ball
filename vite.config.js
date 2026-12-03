
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/vanishing-ball/',

  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'cobalt-ripeness-studied.ngrok-free.dev'
    ]
  }
});
