
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'cobalt-ripeness-studied.ngrok-free.dev'
    ]
  }
});
