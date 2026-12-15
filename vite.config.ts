import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { release } from './release';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface DevReq {
  method?: string;
  on(event: string, cb: (chunk?: unknown) => void): void;
}

interface DevRes {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

function calibrateSavePlugin(): Plugin {
  return {
    name: 'armchair-var-calibrate-save',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__calibrate/save', (rawReq, rawRes) => {
        const req = rawReq as unknown as DevReq;
        const res = rawRes as unknown as DevRes;
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method not allowed');
          return;
        }
        let body = '';
        req.on('data', (chunk) => {
          body += String(chunk ?? '');
        });
        req.on('end', () => {
          void (async () => {
            try {
              const parsed = JSON.parse(body) as { sql?: unknown };
              if (typeof parsed.sql !== 'string' || !parsed.sql.includes('update public.var_rulings')) {
                res.statusCode = 400;
                res.end('Invalid SQL payload');
                return;
              }
              const modName = (s: string) => s;
              const fsMod = (await import(/* @vite-ignore */ modName('node:fs'))) as {
                writeFileSync(p: string, data: string, enc: string): void;
              };
              const pathMod = (await import(/* @vite-ignore */ modName('node:path'))) as {
                resolve(...parts: string[]): string;
              };
              const rel = 'supabase/migrations/20261210000008_calibrated_official_lines.sql';
              const root = server.config.root;
              fsMod.writeFileSync(pathMod.resolve(root, rel), parsed.sql, 'utf8');
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true, file: rel }));
            } catch (err) {
              res.statusCode = 500;
              res.end(err instanceof Error ? err.message : 'Failed to save migration');
            }
          })();
        });
      });
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const classic = command === 'serve' && mode === 'classic';
  return {
    publicDir: classic ? 'public' : false,
    server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/bank/private/**', '**/assets/match-stills/**', '**/bank/*.{local,hosted}.html'] } },
    resolve: { alias: classic ? [{ find: /^\.\/App$/, replacement: resolve('src/ClassicApp.tsx') }] : [] },
    plugins: [react(), ...(classic ? [tailwindcss(), calibrateSavePlugin()] : [release(mode)])],
  };
});
