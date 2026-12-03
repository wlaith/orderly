import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

const BACKEND_PATHS = ['/login', '/logout', '/auth', '/api', '/static'];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.API_PROXY_TARGET ?? 'http://localhost:3000';

  return {
    plugins: [react(), ...(mode === 'preview' ? [viteSingleFile()] : [])],
    server: {
      port: 5173,
      strictPort: true,
      proxy: Object.fromEntries(
        BACKEND_PATHS.map((p) => [
          p,
          {
            target,
            changeOrigin: true,
            configure: (proxy) => {
              proxy.on('error', (err, req) => {
                console.error(`[proxy] ${req.url} -> ${target} failed: ${err.message}`);
              });
            },
          },
        ]),
      ),
    },
  };
});
