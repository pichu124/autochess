/** Writes the sounds made from their recipes as raw floats at 32 kHz, for finish.py to mix. Usage: node art/sound/made.mjs <out dir> */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const out = process.argv[2];
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { renderSound } = await server.ssrLoadModule('/src/core/synth.ts');
const { createSeededRng } = await server.ssrLoadModule('/src/core/rng.ts');
const { SOUNDS } = await server.ssrLoadModule('/src/data/index.ts');
const about = {};
for (const id of Object.keys(JSON.parse(readFileSync(new URL('./prompts.json', import.meta.url), 'utf8')))) {
  about[id] = { takes: SOUNDS[id].takes ?? 1, level: SOUNDS[id].level };
  for (let take = 0; take < about[id].takes; take += 1) writeFileSync(join(out, `${id}.${take}.f32`), new Uint8Array(renderSound(SOUNDS[id], 32000, createSeededRng(take + 1)).buffer));
}
writeFileSync(join(out, 'about.json'), JSON.stringify(about));
await server.close();
