// Example to copy: starts a fight as a player who has everything open and takes a picture.
// NODE_PATH=$(npm root -g) node shot.cjs out.png [stage_3]
const { open, save } = require('./lib.cjs');
(async () => {
  const [out = 'shot.png', stage = 'stage_1'] = process.argv.slice(2);
  const { b, p, errs } = await open(save({ highestStageCleared: 7, totalRunsCompleted: 9, fightsWon: 1000, tutorialDone: true }), undefined, { deviceScaleFactor: 2 });
  await p.evaluate((id) => { const s = u.getState(); s.startStage(id, 0); s.skipRoute?.(); }, stage);
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const s = __g.scene.getScene('ExploreCombatScene'); const c = s.camps[0]?.def; if (c) s.commander.container.setPosition(c.x, c.y + 130); });
  await p.waitForTimeout(3500);
  await p.screenshot({ path: out });
  console.log(out, 'errors', errs);
  await b.close();
})();
