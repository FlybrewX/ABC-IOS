// Captures the six gameplay shots for the 1.4 App Store screenshots, for iPhone and iPad,
// from the Expo web preview. Run the preview first (npx expo start --web --port 8082), then:
//   cd <playwright skill dir> && STORE_DIR="<repo>/marketing/store-v1.4" node run.js "<repo>/marketing/store-v1.4/capture.js"
// Output: marketing/store-v1.4/captures/<device>/<nn>-<name>.png at the device's pixel size.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const URL = process.env.APP_URL || 'http://localhost:8082';
// The playwright runner copies this script elsewhere, so pass the folder in: STORE_DIR=<repo>/marketing/store-v1.4
const OUT = path.join(process.env.STORE_DIR || __dirname, 'captures');
const DEVICES = {
  // 6.7" iPhone landscape: 932 × 430 pt at 3x = 2796 × 1290 px
  iphone: { viewport: { width: 932, height: 430 }, deviceScaleFactor: 3 },
  // 13" iPad landscape: 1376 × 1032 pt at 2x = 2752 × 2064 px
  ipad: { viewport: { width: 1376, height: 1032 }, deviceScaleFactor: 2 },
};

const SETTINGS = { soundEnabled: false, bgMusicEnabled: false, letterSize: 150, gamesPlayed: 12, isPaid: true, legacyFreeAccess: false, settingsVersion: 2, difficulty: 'easy' };
const day = offset => { const d = new Date(); d.setDate(d.getDate() - offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ALL = ['touch', 'image', 'bubble', 'tracing', 'peekaboo', 'lanes', 'dressUp', 'bingo', 'monster', 'memory', 'train', 'catcher', 'drums', 'garden'];
const letters = Object.fromEntries('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l, i) => [l, 3 + (i % 5)]));
// A child who has played a while: a few wins in most games, a short streak.
const PLAYED = { wins: { touch: 3, image: 2, bubble: 2, tracing: 2, bingo: 1, dressUp: 1 }, letters, playDays: [day(2), day(1), day(0)], triedActivities: ALL, childName: '' };
// A child who has played everything: all stickers, the grown-up pet.
const EVERYTHING = { wins: Object.fromEntries(ALL.map(a => [a, 4])), letters, playDays: [0, 1, 2, 3, 4, 5, 6].map(day), triedActivities: ALL, childName: '' };

(async () => {
  const browser = await chromium.launch({ headless: true });
  for (const [device, opts] of Object.entries(DEVICES)) {
    const dir = path.join(OUT, device);
    fs.mkdirSync(dir, { recursive: true });
    const open = async (progress) => {
      const page = await browser.newPage(opts);
      page.on('pageerror', e => console.log(`[${device}] page error:`, e.message.slice(0, 160)));
      await page.addInitScript(([s, p]) => {
        localStorage.setItem('@abc_touch_move_settings', JSON.stringify(s));
        localStorage.setItem('@abc_touch_move_progress', JSON.stringify(p));
      }, [SETTINGS, progress]);
      await page.goto(URL, { waitUntil: 'networkidle', timeout: 180000 });
      await page.waitForTimeout(1200);
      return page;
    };
    const toMap = async page => { await page.getByText('World Map', { exact: true }).first().click(); await page.waitForTimeout(1800); };
    const play = async (page, name) => {
      await toMap(page);
      await page.evaluate(n => [...document.querySelectorAll('[aria-label]')].find(e => e.getAttribute('aria-label') === n).click(), name);
    };
    const shot = async (page, name) => { await page.screenshot({ path: path.join(dir, name) }); console.log(`[${device}] ${name}`); await page.close(); };

    // 1. The World Map with all 14 games
    let p = await open(PLAYED);
    await toMap(p);
    await shot(p, '01-world-map.png');

    // 2. Hungry Monster, mouth wide open as a cookie comes near
    p = await open({ ...PLAYED, wins: { ...PLAYED.wins, monster: 1 } });
    await play(p, 'Hungry Monster');
    await p.waitForTimeout(3500);
    {
      const m = await p.getByTestId('monster').boundingBox();
      const target = (await p.locator('[aria-label^="The monster wants"]').getAttribute('aria-label')).match(/wants (\w)/)[1];
      const c = await p.getByTestId(`monster-cookie-${target}`).boundingBox();
      await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
      await p.mouse.down();
      await p.mouse.move(m.x + m.width * 0.78, m.y + m.height * 0.5, { steps: 14 });
      await p.waitForTimeout(450);
    }
    await shot(p, '02-hungry-monster.png');

    // 3. Alphabet Train, one letter already placed and the help hand showing the next
    p = await open(PLAYED);
    await play(p, 'Alphabet Train');
    await p.waitForTimeout(3200);
    {
      const blocks = await p.locator('[data-testid^="train-block-"]').all();
      for (const b of blocks) {
        await b.click();
        await p.waitForTimeout(700);
        if ((await p.locator('[data-testid^="train-block-"]').count()) < blocks.length) break;
      }
      await p.waitForTimeout(9500); // let the help hand appear
    }
    await shot(p, '03-alphabet-train.png');

    // 4. Star Catcher, the basket under a falling star
    p = await open(PLAYED);
    await play(p, 'Star Catcher');
    await p.waitForTimeout(5200);
    {
      const b = await p.getByTestId('catcher-basket').boundingBox();
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await p.mouse.down();
      for (let k = 0; k < 10; k++) {
        const xs = await p.$$eval('[data-testid^="catcher-star-"]', els => els.map(e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y]; }));
        if (xs.length) { xs.sort((a, c) => c[1] - a[1]); await p.mouse.move(xs[0][0], b.y + b.height / 2, { steps: 3 }); }
        await p.waitForTimeout(170);
      }
    }
    await shot(p, '04-star-catcher.png');

    // 5. Memory Cards with one pair found and one card turned over
    p = await open({ ...PLAYED, wins: { ...PLAYED.wins, memory: 2 } });
    await play(p, 'Memory Cards');
    await p.waitForTimeout(3500);
    {
      // The score badge reads "<found> of <total> pairs found".
      const pairsFound = async () => Number((await p.locator('[aria-label$="pairs found"]').getAttribute('aria-label')).split(' ')[0]);
      const cards = await p.locator('[data-testid^="memory-card-"]').all();
      const label = async c => c.getAttribute('aria-label');
      // Try card 0 against each other card until they match (a miss flips both back).
      let match = -1;
      for (let j = 1; j < cards.length && match < 0; j++) {
        await cards[0].click(); await p.waitForTimeout(450);
        await cards[j].click(); await p.waitForTimeout(1500);
        if (await pairsFound() > 0) match = j;
      }
      // Turn over one more card that is still hidden, so the shot shows play in progress.
      for (let k = 1; k < cards.length; k++) {
        if (k !== match && (await label(cards[k])) === 'Hidden card') { await cards[k].click(); break; }
      }
      await p.waitForTimeout(700);
    }
    await shot(p, '05-memory-cards.png');

    // 6. The sticker book, full, with the grown-up pet
    p = await open(EVERYTHING);
    await p.getByTestId('home-stickers').click();
    await p.waitForTimeout(1800);
    await shot(p, '06-sticker-book.png');
  }
  await browser.close();
})();
