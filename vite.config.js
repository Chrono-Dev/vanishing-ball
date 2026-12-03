
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/terra-que-derrete/',

  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'cobalt-ripeness-studied.ngrok-free.dev'
    ]
  }
});
