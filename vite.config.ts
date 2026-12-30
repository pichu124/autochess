import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin, type Rollup } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { isEarlyFilm, isFilm } from './src/core/pictures';
import PICTURE_CONFIG from './src/data/pictures.json';
import { needs } from './src/data/update.json';

const PWA_DIR = new URL('./src/pwa/', import.meta.url);

/** The built files whose source passes the test. */
function madeFrom(bundle: Rollup.OutputBundle, test: (source: string) => boolean): string[] {
  return Object.values(bundle).flatMap((file) => (file.type === 'asset' && file.originalFileNames.some(test) ? [file.fileName] : []));
}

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
      const films = new Set(madeFrom(bundle, isFilm));
      const files = JSON.stringify(['./', ...built.filter((name) => !films.has(name)), ...extras]);
      const worker = readFileSync(new URL('sw.js', PWA_DIR), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', () => files)
        .replace('__LATER__', () => JSON.stringify([...films]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker });
    },
  };
}

/** The time of the commit, so the site and an app built from the same code carry the same number. */
const build = Number(execSync('git log -1 --format=%ct', { encoding: 'utf8' }));

/** Lists every file with its hash, and which of them the app comes without. The Android app reads this to fetch just what changed. */
function updatable(): Plugin {
  let outDir = 'dist';
  let late = new Set<string>();
  return {
    name: 'updatable',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    generateBundle(_options, bundle) {
      late = new Set(madeFrom(bundle, (source) => isFilm(source) && !isEarlyFilm(source, PICTURE_CONFIG)));
    },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'update.json')
        .map((entry) => join(entry.parentPath, entry.name))
        .sort()
        .map((path) => ({
          name: path.slice(outDir.length + 1).replaceAll('\\', '/'),
          hash: createHash('sha256').update(readFileSync(path)).digest('hex'),
        }))
        .map((file) => (late.has(file.name) ? { ...file, late: true } : file));
      writeFileSync(join(outDir, 'update.json'), JSON.stringify({ build, needs, files }));
    },
  };
}

export default defineConfig({
  define: { __BUILD__: build },
  base: './',
  plugins: [react(), tailwindcss(), installable(), updatable()],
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
