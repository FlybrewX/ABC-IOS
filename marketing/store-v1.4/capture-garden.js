// Captures the Letter Garden gameplay shot (07) for iPhone and iPad, like capture.js does for 01–06.
// Run the web preview first (npx expo start --web --port 8082), then:
//   cd <playwright skill dir> && STORE_DIR="<repo>/marketing/store-v1.4" node run.js "<repo>/marketing/store-v1.4/capture-garden.js"
// Output: marketing/store-v1.4/captures/<device>/07-letter-garden.png
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const URL = process.env.APP_URL || 'http://localhost:8082';
const OUT = path.join(process.env.STORE_DIR || __dirname, 'captures');
const DEVICES = {
  iphone: { viewport: { width: 932, height: 430 }, deviceScaleFactor: 3 },
  ipad: { viewport: { width: 1376, height: 1032 }, deviceScaleFactor: 2 },
};
const SETTINGS = { soundEnabled: false, bgMusicEnabled: false, letterSize: 150, gamesPlayed: 12, isPaid: true, legacyFreeAccess: false, settingsVersion: 2, difficulty: 'easy' };
const ALL = ['touch', 'image', 'bubble', 'tracing', 'peekaboo', 'lanes', 'dressUp', 'bingo', 'monster', 'memory', 'train', 'catcher', 'drums', 'garden'];
const letters = Object.fromEntries('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l, i) => [l, 3 + (i % 5)]));
const today = new Date().toISOString().slice(0, 10);
const PROGRESS = { wins: { touch: 3, image: 2, bubble: 2, tracing: 2, garden: 1 }, letters, playDays: [today], triedActivities: ALL, childName: '' };

(async () => {
  const browser = await chromium.launch({ headless: true });
  for (const [device, opts] of Object.entries(DEVICES)) {
    const dir = path.join(OUT, device);
    fs.mkdirSync(dir, { recursive: true });
    const page = await browser.newPage(opts);
    page.on('pageerror', e => console.log(`[${device}] page error:`, e.message.slice(0, 160)));
    await page.addInitScript(([s, p]) => {
      localStorage.setItem('@abc_touch_move_settings', JSON.stringify(s));
      localStorage.setItem('@abc_touch_move_progress', JSON.stringify(p));
    }, [SETTINGS, PROGRESS]);
    await page.goto(URL, { waitUntil: 'networkidle', timeout: 180000 });
    await page.waitForTimeout(1200);
    await page.getByText('World Map', { exact: true }).first().click();
    await page.waitForTimeout(1800);
    await page.evaluate(() => [...document.querySelectorAll('[aria-label]')].find(e => e.getAttribute('aria-label') === 'Letter Garden').click());
    await page.waitForTimeout(3500);

    const target = async () => (await page.getByTestId('garden-ask').getAttribute('aria-label')).match(/Water the (\w) flower/)?.[1];
    const pot = async l => { const b = await page.getByTestId(`garden-pot-${l}`).boundingBox(); return [b.x + b.width / 2, b.y + b.height * 0.7]; };

    // Grow flowers until one pot is left, then hold that last pot part-way.
    for (let n = 0; n < 6; n++) {
      const l = await target();
      if (!l) break;
      const left = await page.$$eval('[data-testid^="garden-pot-"]', els => els.filter(e => !/all grown/.test(e.getAttribute('aria-label') || '')).length);
      const [x, y] = await pot(l);
      await page.mouse.move(x, y);
      await page.mouse.down();
      if (left <= 1 || n === 2) {
        await page.waitForTimeout(900); // stem part-grown, can pouring, "Keep holding…"
        await page.screenshot({ path: path.join(dir, '07-letter-garden.png') });
        console.log(`[${device}] 07-letter-garden.png (holding ${l})`);
        await page.mouse.up();
        break;
      }
      await page.waitForTimeout(4000);
      await page.mouse.up();
      await page.waitForTimeout(1500);
    }
    await page.close();
  }
  await browser.close();
})();
