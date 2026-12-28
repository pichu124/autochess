import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const PWA_DIR = new URL('./src/pwa/', import.meta.url);

/** Adds the service worker, the manifest and the icons, so the site can be installed and played offline. */
function installable(): Plugin {
  return {
    name: 'installable',
    apply: 'build',
    generateBundle(_options, bundle) {
      const extras = readdirSync(PWA_DIR).filter((name) => /\.(png|webmanifest)$/.test(name));
      const hash = createHash('sha256');
      for (const name of extras) {
        const source = readFileSync(new URL(name, PWA_DIR));
        hash.update(source);
        this.emitFile({ type: 'asset', fileName: name, source });
      }
      const built = Object.keys(bundle).filter((name) => name !== 'index.html');
      for (const name of built.sort()) hash.update(name);
      const files = JSON.stringify(['./', ...built, ...extras]);
      const worker = readFileSync(new URL('sw.js', PWA_DIR), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', () => files);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), installable()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: true,
  },
  preview: {
    port: 5173,
    host: true,
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
    // Phaser alone is about 1.2 MB; it sits in its own lazily loaded chunk.
    chunkSizeWarningLimit: 1400,
  },
});
