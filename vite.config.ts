import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tenantAuthHandler from './api/tenant-auth';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    for (const key of [
      'FIREBASE_SERVICE_ACCOUNT_JSON',
      'FIREBASE_DATABASE_ID',
      'TENANT_SESSION_SECRET',
    ]) {
      if (env[key]) process.env[key] = env[key];
    }
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        headers: {
          'Cache-Control': 'no-store',
        },
      },
      preview: {
        headers: {
          'Cache-Control': 'no-store',
        },
      },
      plugins: [
        react(),
        {
          name: 'tenant-auth-local-api',
          configureServer(server) {
            server.middlewares.use('/api/tenant-auth', (request, response, next) => {
              tenantAuthHandler(request, response).catch(next);
            });
          },
        },
      ],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
