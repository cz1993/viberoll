import assert from 'node:assert/strict';
import { chromium, devices, webkit, type Browser, type BrowserContextOptions } from 'playwright';
import { preview } from 'vite';
import { derive } from '../src/engine';
import { SAVE_KEY, SAVE_VERSION, type SaveFile } from '../src/game/save';
import { copiesState, starfallState } from '../tests/pullStates';

async function play(browser: Browser, url: string, options: BrowserContextOptions, failFlight = false) {
  for (const create of [starfallState, copiesState]) {
    const g = create();
    const file: SaveFile = {
      v: SAVE_VERSION,
      g,
      sound: false,
      savedAt: Date.now(),
      phase: 'play',
      tutorialDone: true,
      hudSeen: Object.keys(derive(g).hud),
      hudReleased: true,
    };
    const page = await browser.newPage({
      ...options,
      storageState: {
        cookies: [],
        origins: [
          { origin: new URL(url).origin, localStorage: [{ name: SAVE_KEY, value: JSON.stringify(file) }] },
        ],
      },
    });
    const errors: Error[] = [];
    page.on('pageerror', (e) => errors.push(e));
    page.setDefaultTimeout(12000);
    const press = (selector: string) => (options.hasTouch ? page.tap(selector) : page.click(selector));
    const save = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!) as SaveFile, SAVE_KEY);
    const ready = () => page.waitForSelector('.reveal-tray', { state: 'detached' });
    try {
      await page.goto(url);
      await press('.prompt-button');
      if (create === starfallState) {
        await press('.tray-heading');
        await press('[data-panel=spotlight] [role=button]');
        await page.waitForSelector('[data-tut=collect]');
        const tray = page.locator('.reveal-tray');
        assert.match(await tray.innerText(), /8 rejected/);
        assert.match(await tray.innerText(), /3 passes · target hit/);
        assert.equal(await tray.locator('[data-art=relic-starfall]').count(), 1);
        assert.equal(await tray.locator('.skip-pulls').count(), 0);
        if (failFlight)
          await page.locator('[data-card]').evaluate((el) => {
            el.animate = () => {
              throw Error('Simulated card flight failure');
            };
          });
        await press('[data-tut=collect]');
        await ready();
        const after = await save();
        assert.equal(after.g.relics.starfall, 1);
        await press('.prompt-button');
        await page.waitForSelector('.reveal-tray');
        await ready();
        const next = await save();
        assert.equal(next.g.samples - after.g.samples, 9);
        assert.equal(next.g.target, 'mythic');
        assert.equal(next.g.budget, 3);
        await page.reload();
        await page.waitForSelector('[data-relic=starfall]');
        await press('.map-toggle');
        const offsets = await page
          .locator('.map-view[data-expanded]')
          .evaluate((el) => [
            el.scrollLeft - (el.scrollWidth - el.clientWidth) / 2,
            el.scrollTop - (el.scrollHeight - el.clientHeight) / 2,
          ]);
        assert(
          offsets.every((n) => Math.abs(n) <= 1),
          'Map opened off center',
        );
      } else {
        await press('.skip-pulls');
        await ready();
        assert((await save()).g.insight > g.insight);
        assert.match(await page.locator('.camp-notice').innerText(), /Charcoal dust reached Lv 5/);
        if (options.hasTouch) await press('.compact-bar [data-hud=options]');
        await press('.repeat-option');
        await page.reload();
        assert.equal((await save()).skipRepeats, true);
        await press('.prompt-button');
        await page.waitForSelector('.camp-notice');
        assert.equal((await save()).g.prompts, g.prompts + 2);
        assert.equal(await page.locator('.reveal-tray').count(), 0);
      }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
try {
  const url = server.resolvedUrls!.local[0];
  const chrome = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
  try {
    await play(chrome, url, { viewport: { width: 1440, height: 900 } });
    console.log('Desktop pulls passed');
    await play(chrome, url, { ...devices['Pixel 7'], reducedMotion: 'reduce' });
    console.log('Pixel 7 emulation with reduced motion passed');
  } finally {
    await chrome.close();
  }
  const safari = await webkit.launch();
  try {
    await play(safari, url, devices['iPhone 13'], true);
    console.log('iPhone 13 WebKit emulation with interrupted card flight passed');
  } finally {
    await safari.close();
  }
} finally {
  await server.close();
}
