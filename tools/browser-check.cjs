const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright', { paths: [process.env.CODEX_NODE_MODULES || 'C:/Users/maryka/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'] }));
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:4173/playground.html';
  const response = await page.goto(baseUrl);
  assert.equal(response.status(), 200);
  await page.waitForSelector('.game-card');
  assert.equal(await page.locator('.game-card').count(), 6);
  const output = path.join(__dirname, '..', 'qa'); fs.mkdirSync(output, { recursive: true });
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Overflow at ${width}`);
    await page.screenshot({ path: path.join(output, `home-${width}.png`), fullPage: true });
  }
  await page.locator('.menu-toggle').click();
  assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'true');
  await page.locator('#navigation a[href="#games"]').click();
  assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const game of ['roulette', 'words', 'monster']) {
    await page.locator(`[data-game="${game}"]`).click();
    for (let i = 0; i < 3; i++) {
      await page.locator('[data-action="generate"]').click();
      await page.waitForFunction(() => !document.querySelector('.spinning'));
      assert.ok((await page.locator('.result-card').innerText()).length > 20);
      if (game === 'words') assert.equal(await page.locator('.word-result span').count(), 3);
    }
    await page.locator('[data-action="save"]').click();
    await page.locator('[data-action="save"]').click();
    await page.keyboard.press('Escape');
  }
  assert.equal(await page.locator('#favorite-count').innerText(), '3');
  await page.reload();
  assert.equal(await page.locator('#favorite-count').innerText(), '3');
  assert.equal(await page.locator('#stat-games').innerText(), '9');
  for (const game of ['fill', 'ruined']) {
    await page.locator(`[data-game="${game}"]`).click();
    for (let run = 0; run < 3; run++) {
      await page.locator('[data-action="generate"]').click();
      let count = 0;
      while (await page.locator('[data-action="next-step"]').count()) {
        assert.equal(await page.locator('.step-text').count(), 1);
        assert.equal(await page.locator('[data-action="save"]').count(), 0);
        await page.locator('[data-action="next-step"]').click(); count++;
        assert.ok(count <= 7);
      }
      assert.ok(count >= 5);
      await page.locator('[data-action="save"]').click();
    }
    await page.keyboard.press('Escape');
  }
  const daily = await page.locator('#daily-prompt').innerText();
  await page.reload(); assert.equal(await page.locator('#daily-prompt').innerText(), daily);
  await page.locator('[data-action="daily-complete"]').click();
  await page.reload(); assert.equal(await page.locator('#stat-daily').innerText(), '1');
  assert.equal(await page.locator('[data-action="daily-complete"]').isDisabled(), true);
  await page.locator('[data-game="timer"]').click();
  await page.locator('[data-minutes="1"]').click();
  assert.equal(await page.locator('.timer-display').innerText(), '01:00');
  await page.clock.install();
  await page.locator('[data-action="timer-toggle"]').click();
  await page.clock.fastForward(17000);
  assert.equal(await page.locator('.timer-display').innerText(), '00:43');
  await page.locator('[data-action="timer-toggle"]').click();
  await page.clock.fastForward(10000);
  assert.equal(await page.locator('.timer-display').innerText(), '00:43');
  await page.locator('[data-action="timer-toggle"]').click();
  await page.clock.fastForward(44000);
  assert.ok((await page.locator('.timer-status').innerText()).includes('Карандаш на стол'));
  await page.locator('[data-action="timer-reset"]').click();
  assert.equal(await page.locator('.timer-display').innerText(), '01:00');
  for (const minutes of [3, 5, 10]) { await page.locator(`[data-minutes="${minutes}"]`).click(); assert.equal(await page.locator('.timer-display').innerText(), `${String(minutes).padStart(2, '0')}:00`); }
  for (let i = 0; i < 3; i++) await page.locator('[data-action="timer-next"]').click();
  await page.setViewportSize({ width: 375, height: 812 });
  assert.equal(await page.evaluate(() => { const el = document.querySelector('dialog'); return el.scrollWidth <= el.clientWidth; }), true);
  await page.screenshot({ path: path.join(output, 'timer-mobile.png'), fullPage: true });
  // Keyboard focus stays inside the native modal and returns to its trigger.
  for (let i = 0; i < 16; i++) { await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => !!document.activeElement.closest('dialog')), true); }
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.game), 'timer');
  await page.locator('[data-action="favorites"]').click();
  const before = await page.locator('.favorite-item').count();
  await page.locator('[data-action="delete-favorite"]').first().click();
  assert.equal(await page.locator('.favorite-item').count(), before - 1);
  await page.locator('[data-action="clear-favorites"]').click();
  assert.equal(await page.locator('.favorite-item').count(), 0);
  await page.keyboard.press('Escape'); await page.reload();
  assert.equal(await page.locator('#favorite-count').innerText(), '0');
  // Deterministically cover native share, clipboard, denied copy and cancel branches.
  await page.locator('[data-game="words"]').click(); await page.locator('[data-action="generate"]').click();
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async data => { window.shared = data.text; } }); });
  await page.locator('[data-action="share"]').click(); assert.ok(await page.evaluate(() => window.shared.includes('Mari4try')));
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.copied = text; } } }); });
  await page.locator('[data-action="share"]').click(); assert.ok(await page.evaluate(() => window.copied.includes('Mari4try')));
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }); document.execCommand = () => false; });
  await page.locator('[data-action="share"]').click(); assert.ok((await page.locator('.copy-field').inputValue()).includes('Mari4try'));
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async () => { throw new DOMException('Cancelled', 'AbortError'); } }); document.querySelector('.manual-copy').remove(); });
  await page.locator('[data-action="share"]').click(); assert.equal(await page.locator('.manual-copy').count(), 0);
  await page.keyboard.press('Escape');
  // Corrupt and unavailable storage must not prevent playing.
  await page.evaluate(() => localStorage.setItem('mari4rty-art-games-v1', '{broken'));
  await page.reload(); assert.equal(await page.locator('#favorite-count').innerText(), '0');
  const denied = await context.newPage();
  await denied.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Denied', 'SecurityError'); } }); });
  await denied.goto(baseUrl);
  await denied.locator('[data-game="roulette"]').click(); await denied.locator('[data-action="generate"]').click(); await denied.locator('[data-action="save"]').click();
  assert.equal(await denied.locator('#favorite-count').innerText(), '1');
  // file:// mode is a required delivery path.
  const filePage = await context.newPage(); await filePage.goto('file:///' + path.resolve(__dirname, '..', 'playground.html').replaceAll('\\', '/'));
  await filePage.locator('[data-game="roulette"]').click(); await filePage.locator('[data-action="generate"]').click();
  await filePage.waitForFunction(() => !document.querySelector('.spinning'));
  assert.equal(await filePage.locator('.result-row').count(), 4);
  assert.deepEqual(errors, []);
  console.log('PASS: 6 games, repeated generation, all timer durations/pause/resume/reset/finish, favorites reload/delete/clear, daily completion, share/copy/manual/cancel, blocked/corrupt storage, modal keyboard, 4 responsive widths, file://. No browser console errors.');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
