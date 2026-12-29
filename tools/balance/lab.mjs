// Lets the machine play: random squads of five with three random relics against random camps.
// Then a straight-line fit tells what each hero, relic and pair adds to the result.
//
//   npm i --no-save playwright      (once; Chromium is needed too: npx playwright install chromium)
//   node tools/balance/lab.mjs [--sec 60] [--workers 4] [--foes 14] [--save fights.json] [--read a.json,b.json]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? fallback : process.argv[at + 1];
};
const SEC = Number(arg('sec', 60));
const WORKERS = Number(arg('workers', 4));
/** How much tougher the camps are than in the game, so that about half of the fights are lost. */
const FOES = Number(arg('foes', 14));

/** Runs inside the page. */
async function playFights({ sec, foes }) {
  const { useGameStore: ui } = await import('/src/ui/store/useGameStore.ts');
  const { EventBus } = await import('/src/game/EventBus.ts');
  const data = await import('/src/data/index.ts');
  while (!ui.getState().runState) await new Promise((go) => setTimeout(go, 50));
  const game = window.__g;
  let clock = Date.now();
  Date.now = () => clock;
  game.loop.stop();
  const step = () => game.headlessStep((clock += 33), 33);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const answerChoices = () => {
    for (let i = 0; i < 12; i += 1) {
      const { evolving, relicOptions, draftOptions } = ui.getState();
      if (evolving) EventBus.emit('evolution:selected', { unitId: evolving.instanceId, wayId: pick(data.EVOLUTIONS[evolving.definitionId]).id });
      else if (relicOptions) EventBus.emit('relic:selected', { relicId: pick(relicOptions) });
      else if (draftOptions) EventBus.emit('draft:selected', { option: pick(draftOptions) });
      else return;
    }
  };

  const rows = [];
  const start = performance.now();
  const isOver = () => performance.now() - start > sec * 1000;
  while (!isOver()) {
    ui.getState().startStage(pick(['stage_1', 'stage_2', 'stage_3']), 0);
    step();
    step();
    const scene = game.scene.getScene('ExploreCombatScene');
    let result = null;
    const finish = scene.handleCombatEnded.bind(scene);
    scene.handleCombatEnded = (id, victory, isBoss) => {
      result = { win: victory, mine: scene.squad.reduce((sum, unit) => sum + Math.max(0, unit.alive ? unit.hp / unit.maxHp : 0), 0) / scene.squad.length };
      finish(id, true, isBoss);
    };
    for (const camp of [...scene.camps]) {
      if (isOver()) break;
      answerChoices();
      const heroes = shuffle(data.UNITS.map(({ id }) => id)).slice(0, 5);
      const relics = shuffle(data.RELICS.map(({ id }) => id)).slice(0, 3);
      const byRange = [...heroes].sort((a, b) => data.UNIT_MAP[a].baseStats.range - data.UNIT_MAP[b].baseStats.range);
      const roster = byRange.map((definitionId, i) => ({ instanceId: `lab${rows.length}_${i}`, definitionId, star: 2, deployed: true, gridCol: i % 3, gridRow: i < 3 ? 0 : 2, items: [] }));
      scene.runState = { ...scene.runState, relics, maxSlots: 6, roster };
      scene.syncSquadVisuals();
      step();
      for (const unit of scene.squad) unit.hp = unit.maxHp;
      // Only the squad is measured: the Commander cannot fall, and the fight is lost once the squad has.
      const team = [...scene.squad];
      for (const foe of camp.enemies) {
        foe.maxHp *= foes;
        foe.hp = foe.maxHp;
        foe.atk *= Math.sqrt(foes);
      }
      const crowd = camp.enemies;
      const full = crowd.reduce((sum, foe) => sum + foe.maxHp, 0);
      result = null;
      scene.commander.container.setPosition(camp.def.x, camp.def.y + 130);
      let castAt = 0;
      for (let t = 0; t < 70 && !result && !scene.runEnded; t += 0.5) {
        if (t >= castAt) {
          castAt = t + 4 + Math.random() * 4;
          EventBus.emit('skill:castRequested', { skillId: pick(scene.skills).id });
        }
        answerChoices();
        for (let i = 0; i < 15 && !result; i += 1) {
          scene.commander.hp = scene.commander.maxHp;
          step();
          if (!result && t > 1 && team.every((unit) => !unit.alive)) result = { win: false, mine: 0 };
        }
      }
      if (!result && !scene.runEnded) break;
      const left = crowd.reduce((sum, foe) => sum + Math.max(0, foe.alive ? foe.hp : 0), 0) / full;
      rows.push({ camp: camp.def.id, heroes, relics, win: result?.win ?? false, mine: result?.mine ?? 0, left });
      if (scene.runEnded || !result?.win) break;
    }
    await new Promise((go) => setTimeout(go, 0));
  }
  return rows;
}

async function collect() {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const { createServer } = await import('vite');
  const server = await createServer({ root: ROOT, server: { port: 5188 }, logLevel: 'error' });
  await server.listen();
  const [url] = server.resolvedUrls.local;
  const works = Array.from({ length: WORKERS }, async () => {
    const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 270, height: 480 } });
    await page.addInitScript(() => {
      const stories = Array.from({ length: 12 }, (_, i) => [`stage_${i + 1}_start`, `stage_${i + 1}_end`]).flat();
      const talentRanks = Object.fromEntries(['talent_vitality', 'talent_might', 'talent_bulwark', 'talent_tempo', 'talent_arcana', 'talent_precision'].map((id) => [id, 2]));
      const commander = { level: 12, exp: 0, gold: 0, skillLevels: {}, talentRanks, talentPoints: 0 };
      const settings = { sound: false, music: false, shake: false, sharp: false, fast: false };
      const save = { schemaVersion: 2, lastActiveTimestamp: Date.now(), highestStageCleared: 9, highestTierCleared: 9, totalRunsCompleted: 9, tutorialDone: true, losses: {}, storySeen: stories, inventory: [], commander, settings };
      localStorage.setItem('autochess_explorer_save_v1', JSON.stringify(save));
    });
    await page.goto(url);
    const rows = await page.evaluate(playFights, { sec: SEC, foes: FOES });
    await browser.close();
    return rows;
  });
  const rows = (await Promise.all(works)).flat();
  await server.close();
  return rows;
}

/** Solves A·x = b for several b at once (Gauss-Jordan); returns the inverse. */
function invert(matrix) {
  const n = matrix.length;
  const a = matrix.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))]);
  for (let i = 0; i < n; i += 1) {
    let best = i;
    for (let r = i + 1; r < n; r += 1) if (Math.abs(a[r][i]) > Math.abs(a[best][i])) best = r;
    [a[i], a[best]] = [a[best], a[i]];
    const by = a[i][i];
    a[i] = a[i].map((x) => x / by);
    for (let r = 0; r < n; r += 1) {
      const times = r === i ? 0 : a[r][i];
      if (times !== 0) a[r] = a[r].map((x, c) => x - times * a[i][c]);
    }
  }
  return a.map((row) => row.slice(n));
}

function report(rows) {
  const { units } = JSON.parse(readFileSync(`${ROOT}/src/data/units.json`, 'utf8'));
  const cost = Object.fromEntries(units.map((unit) => [unit.id, unit.cost]));
  const names = (get) => [...new Set(rows.flatMap(get))].sort();
  const heroes = names((row) => row.heroes);
  const relics = names((row) => row.relics);
  const camps = names((row) => [row.camp]);
  const lines = rows.map((row) => [...heroes.map((id) => +row.heroes.includes(id)), ...relics.map((id) => +row.relics.includes(id)), ...camps.map((id) => +(row.camp === id))]);
  // 100 = won without a scratch, 50 = both sides just about gone, 0 = lost without a scratch on them.
  const scores = rows.map(({ win, mine, left }) => 100 * (win ? 0.5 + 0.5 * mine : 0.5 * (1 - left)));
  const n = lines[0].length;
  const square = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => lines.reduce((sum, line) => sum + line[i] * line[j], i === j ? 1 : 0)));
  const inverse = invert(square);
  const right = Array.from({ length: n }, (_, i) => lines.reduce((sum, line, r) => sum + line[i] * scores[r], 0));
  const worth = inverse.map((row) => row.reduce((sum, x, i) => sum + x * right[i], 0));
  const rest = lines.map((line, r) => scores[r] - line.reduce((sum, x, i) => sum + x * worth[i], 0));
  const noise = Math.sqrt(rest.reduce((sum, x) => sum + x * x, 0) / Math.max(1, rows.length - n));
  const margin = (i) => (noise * Math.sqrt(inverse[i][i])).toFixed(1);
  const mean = (list) => list.reduce((sum, x) => sum + x, 0) / list.length;
  const table = (list) => {
    const middle = mean(list.map(([, x]) => x));
    return [...list].sort((a, b) => b[1] - a[1]).map(([id, x]) => `${id} ${x - middle >= 0 ? '+' : ''}${(x - middle).toFixed(1)}`).join('  ');
  };

  console.log(`${rows.length} fights, ${Math.round(100 * mean(rows.map(({ win }) => +win)))}% won`);
  for (const price of [...new Set(Object.values(cost))].sort()) {
    const list = heroes.map((id, i) => [id, worth[i]]).filter(([id]) => cost[id] === price);
    if (list.length > 0) console.log(`\nheroes for ${price}, average ${mean(list.map(([, x]) => x)).toFixed(1)} (give or take ${margin(0)})\n  ${table(list)}`);
  }
  console.log(`\nrelics (give or take ${margin(heroes.length)})\n  ${table(relics.map((id, i) => [id, worth[heroes.length + i]]))}`);
  const pairs = heroes.flatMap((a, i) =>
    heroes.slice(i + 1).map((b) => {
      const both = rest.filter((_, r) => rows[r].heroes.includes(a) && rows[r].heroes.includes(b));
      return { a, b, extra: mean(both), sure: (mean(both) * Math.sqrt(both.length)) / noise, fights: both.length };
    }),
  ).filter(({ fights }) => fights >= 12).sort((x, y) => y.sure - x.sure);
  const show = ({ a, b, extra, sure, fights }) => `  ${a} + ${b}: ${extra >= 0 ? '+' : ''}${extra.toFixed(0)} (${fights} fights, ${Math.abs(sure).toFixed(1)} sigma)`;
  if (pairs.length > 0) console.log(`\nbest pairs\n${pairs.slice(0, 8).map(show).join('\n')}\nworst pairs\n${pairs.slice(-4).map(show).join('\n')}`);
}

const saved = arg('read', '');
const rows = saved ? saved.split(',').flatMap((file) => JSON.parse(readFileSync(file, 'utf8'))) : await collect();
if (arg('save', '')) writeFileSync(arg('save'), JSON.stringify(rows));
report(rows);
