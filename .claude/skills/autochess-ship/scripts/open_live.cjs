// Opens the public site the way a newcomer does and lists what went wrong. Usage: NODE_PATH=$(npm root -g) node open_live.cjs [picture.png]
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 693 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (answer) => answer.status() >= 400 && answer.url().includes('github.io') && errors.push(`${answer.status()} ${answer.url()}`));
  await page.goto('https://pichu124.github.io/autochess/');
  await page.waitForSelector('canvas', { timeout: 40000 });
  await page.waitForTimeout(12000);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  console.log('errors', errors);
  await browser.close();
  process.exitCode = errors.length ? 1 : 0;
})();
