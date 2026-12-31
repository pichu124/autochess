// Draws characters in seven poses, moved by the game itself: standing, walking, wind-up, blow, ultimate, cheer, fall.
// NODE_PATH=$(npm root -g) node moves.cjs out.png unit_iron_vanguard:2 enemy_stone_golem ...     (FILM=1 keeps the filmed version)
const { chromium } = require('playwright');
const [out, ...names] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 620 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/`);
  await page.waitForFunction(() => window.__g?.scene.scenes.some((s) => s.sys.isActive() && s.sys.settings.key !== 'default'), { timeout: 60000 });
  await page.waitForTimeout(2000);
  const url = await page.evaluate(
    async ([wanted, film]) => {
      const { CharacterRig, RIG_TICK } = await import('/src/game/entities/CharacterRig.ts');
      const { wantArt, rigTextureKey } = await import('/src/game/textures/artTextures.ts');
      const { BAKED_FILMS } = await import('/src/game/art/films.ts');
      const scene = window.__g.scene.scenes.find((s) => s.sys.isActive() && s.sys.settings.key !== 'default');
      const poses = [[() => {}, 0.1], ['walk', 0.4], [(r) => r.windUp(), 0.15], [(r) => r.strike(), 0.1], [(r) => r.play('ultimate'), 0.35], [(r) => r.play('cheer'), 0.3], [(r) => r.play('fall'), 0.45]];
      const table = scene.make.renderTexture({ x: 0, y: 0, width: poses.length * 170, height: wanted.length * 190 }, false).setOrigin(0).fill(0x3c5046);
      const tick = (sec) => { for (let i = 0; i < sec * 60; i += 1) scene.events.emit(RIG_TICK, 1 / 60); };
      for (const [row, name] of wanted.entries()) {
        const [key, star = '1'] = name.split(':');
        if (!film) delete BAKED_FILMS[key];
        await wantArt(scene, rigTextureKey(key, +star));
        for (const [column, [act, sec]] of poses.entries()) {
          const rig = new CharacterRig(scene, key, 150, +star);
          const place = scene.add.container(0, 0, [rig.view]);
          await new Promise((done) => setTimeout(done, film ? 900 : 60));
          tick(0.08);
          if (act === 'walk') for (let i = 0; i < 24; i += 1) { place.x += 2; tick(1 / 60); }
          else { act(rig); tick(sec); }
          table.draw(place, column * 170 + 85, row * 190 + 95);
          place.destroy();
        }
      }
      return new Promise((done) => table.snapshot((image) => done(image.src)));
    },
    [names, !!process.env.FILM],
  );
  require('fs').writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log(out, 'errors', errors);
  await browser.close();
})();
