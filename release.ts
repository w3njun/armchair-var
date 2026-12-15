import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { loadEnv, type HtmlTagDescriptor, type Plugin } from 'vite';
import { matchStills } from './src/game/stills';
import { evidence } from './bank/evidence';
import fingerprints from './assets/stills.sha256.json';

// Only explicitly staged bytes with matching source metadata may enter a release.
// A new reference in the private reviewer never publishes it.
function publicPhotos() {
  const files: Record<string, Buffer> = {};
  const urls: Record<string, string> = {};
  for (const [id, sha] of Object.entries(fingerprints)) {
    if (!/^[a-z0-9-]+$/.test(id) || !matchStills[id]) throw new Error(`Unknown match still: ${id}`);
    const bytes = readFileSync(`assets/match-stills/${id}.jpg`);
    if (bytes.length > 300_000 || bytes.readUInt16BE() !== 0xffd8 ||
        createHash('sha256').update(bytes).digest('hex') !== sha) throw new Error(`Unexpected match still: ${id}`);
    const name = `stills/${sha.slice(0, 20)}.jpg`;
    files[name] = bytes;
    urls[id] = '/' + name;
  }
  return { files, urls };
}

function licences() {
  const packages = ['react', 'react-dom', 'scheduler', 'lucide-react', 'qrcode.react', '@fontsource/barlow-condensed'];
  const notices = packages.map(name => `${name}\n\n${readFileSync(`node_modules/${name}/LICENSE`, 'utf8')}`);
  const mit = notices[0].slice(notices[0].indexOf('Permission is hereby granted'));
  notices.push(`QR Code generator library (TypeScript) — MIT\nCopyright (c) Project Nayuki.\n\n${mit}`);
  notices.push(`Feather — MIT\nCopyright (c) 2013-2022 Cole Bemis\n\n${mit}`);
  return notices.join('\n\n');
}

function previewTags(origin: string): HtmlTagDescriptor[] {
  const tags: Record<string, string> = { 'twitter:card': origin ? 'summary_large_image' : 'summary' };
  if (origin) {
    const image = `${origin}/offside-v1.png`;
    const alt = 'Onside or offside? A striker races the defensive line. 15 seconds to decide.';
    Object.assign(tags, {
      'og:image': image, 'og:image:type': 'image/png', 'og:image:width': '1200', 'og:image:height': '630',
      'og:image:alt': alt, 'twitter:image': image, 'twitter:image:alt': alt,
    });
  }
  return Object.entries(tags).map(([key, content]) => ({
    tag: 'meta', injectTo: 'head', attrs: { [key.startsWith('og:') ? 'property' : 'name']: key, content },
  }));
}

export function release(mode: string): Plugin {
  const photos = mode === 'release' && process.env.PUBLISH_MATCH_STILLS === 'true'
    ? publicPhotos() : { files: {}, urls: {} };
  // Expose just the first publisher page per playable incident. Keep review notes private.
  const events = Object.fromEntries(Object.keys(matchStills).flatMap(id => {
    const event = evidence[id]?.videos[0];
    return event ? [[id, event]] : [];
  }));
  const env = loadEnv(mode, process.cwd(), ['VITE_SITE_URL', 'VITE_ROOM_ENABLED', 'VITE_ROOM_URL', 'VITE_ROOM_PUBLISHABLE_KEY']);
  const origin = env.VITE_SITE_URL?.replace(/\/$/, '') ?? '';
  if (mode === 'release' && !origin) throw new Error('Set VITE_SITE_URL to the public HTTPS origin for link previews.');
  if (origin && (!origin.startsWith('https://') || new URL(origin).origin !== origin)) {
    throw new Error('VITE_SITE_URL must be an HTTPS origin without a path, query, credentials or fragment.');
  }
  if (env.VITE_ROOM_URL || env.VITE_ROOM_PUBLISHABLE_KEY || !['true', 'false', ''].includes(env.VITE_ROOM_ENABLED ?? '')) {
    throw new Error('Remove direct database settings and use VITE_ROOM_ENABLED=true or false.');
  }

  return {
    name: 'armchair-var-release',
    config: () => ({ define: { __MATCH_STILLS__: JSON.stringify(photos.urls), __EVENT_LINKS__: JSON.stringify(events) } }),
    configureServer(server) {
      server.middlewares.use('/licences.txt', (_request, response) => {
        response.setHeader('Content-Type', 'text/plain; charset=utf-8');
        response.end(licences());
      });
    },
    transformIndexHtml: () => previewTags(origin),
    generateBundle(_options, bundle) {
      for (const item of Object.values(bundle)) {
        const content = item.type === 'chunk' ? item.code : item.source;
        if (typeof content === 'string' && /private\/stills\/|data:image\/(?:jpe?g|webp|avif|png)/i.test(content)) {
          this.error(`Unreviewed inline image or private reference in ${item.fileName}`);
        }
        if (item.type === 'chunk') {
          if (Object.keys(item.modules).some(path => /\/ClassicApp\.tsx|\/@supabase\/|\/(public|bank)\//.test(path)) ||
              /sb_secret_|supabase\.co|\/samples\/|\/brand\/|\/art\//.test(item.code)) {
            this.error('Legacy or private resources detected in the browser bundle.');
          }
        } else if (!/^(index\.html|assets\/(index-[\w-]+\.css|chair-[\w-]+\.svg|barlow-condensed-latin-800-italic-[\w-]+\.woff2?))$/.test(item.fileName)) {
          this.error(`Unreviewed public asset: ${item.fileName}`);
        }
      }
      this.emitFile({ type: 'asset', fileName: 'licences.txt', source: licences() });
      for (const [fileName, source] of Object.entries(photos.files)) {
        this.emitFile({ type: 'asset', fileName, source });
      }
      for (const fileName of ['_headers', 'offside-v1.png']) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(`assets/${fileName}`) });
      }
    },
  };
}
