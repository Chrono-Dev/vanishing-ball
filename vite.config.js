import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/vanishing-ball/' : '/',

  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'cobalt-ripeness-studied.ngrok-free.dev'
    ]
  }
}));