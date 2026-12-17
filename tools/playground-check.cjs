const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright', { paths: [process.env.CODEX_NODE_MODULES || 'C:/Users/maryka/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'] }));
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 900 }, reducedMotion: 'reduce' });
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if(m.type() === 'error') errors.push(m.text()); });
    page.on('request', r => requests.push({ url:r.url(), method:r.method() }));
    const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:4173/playground.html';
    const origin = new URL(baseUrl).origin;
    await page.goto(baseUrl);
    const output = path.join(__dirname,'../qa/iteration-2'); fs.mkdirSync(output,{ recursive:true });
    // A local test drawing, generated with native canvas; never uploaded.
    const png = await page.evaluate(() => { const c=document.createElement('canvas');c.width=500;c.height=620;const x=c.getContext('2d');x.fillStyle='#f7eedc';x.fillRect(0,0,500,620);x.strokeStyle='#332b41';x.lineWidth=5;x.beginPath();x.ellipse(250,315,115,130,0,0,7);x.moveTo(150,245);x.lineTo(130,125);x.lineTo(220,190);x.moveTo(280,190);x.lineTo(370,125);x.lineTo(350,245);x.stroke();x.beginPath();x.arc(213,290,10,0,7);x.arc(287,290,10,0,7);x.fillStyle='#332b41';x.fill();x.font='24px Georgia';x.fillText('a very unusual cat',140,530);return c.toDataURL().split(',')[1]; });
    const image = { name:'drawing.png',mimeType:'image/png',buffer:Buffer.from(png,'base64') };
    const checkOverflow = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && (!document.querySelector('dialog').open || document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth)),true);
    for(const width of [1440,1024,768,375]) {
      await page.setViewportSize({width,height:1000});
      await page.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0);});
      await checkOverflow(); await page.screenshot({path:path.join(output,`home-${width}.png`),fullPage:true});
      for(const game of ['roulette','words','timer','monster']) {
        await page.locator(`[data-game="${game}"]`).click();
        if(game !== 'timer') await page.locator('[data-action="generate"]').click();
        await checkOverflow(); await page.screenshot({path:path.join(output,`${game}-${width}.png`)});
        if(game === 'words') {
          await page.locator('#drawing-file').setInputFiles(image);
          await page.locator('.drawing-card img').waitFor();
          const count = await page.locator('#stat-drawings').innerText();
          await page.locator('#drawing-file').setInputFiles({...image,name:'replacement.png'});
          await page.waitForFunction(() => ArtGames.drawing.model().file.name === 'replacement.png');
          assert.equal(await page.locator('#stat-drawings').innerText(),count);
          await page.locator('.drawing-card').scrollIntoViewIfNeeded(); await checkOverflow();
          await page.screenshot({path:path.join(output,`result-${width}.png`)});
          await page.locator('[data-photo="remove"]').click(); assert.equal(await page.locator('.drawing-card').count(),0);
          // Repeated completion clicks, even after removal, count only once.
          await page.evaluate(() => { document.querySelector('#drawing-file').click=()=>{}; });
          await page.locator('[data-photo="choose"]').click();await page.locator('[data-photo="choose"]').click();
          assert.equal(await page.locator('#stat-drawings').innerText(),count);
        }
        await page.keyboard.press('Escape');
      }
    }
    const count = await page.locator('#stat-drawings').innerText(); await page.reload(); assert.equal(await page.locator('#stat-drawings').innerText(),count);
    await page.locator('[data-game="roulette"]').click();
    for(const mode of ['easy','normal','chaos']) {
      await page.locator(`[data-mode="${mode}"]`).click();
      for(let i=0;i<35;i++) { await page.locator('[data-action="generate"]').click();assert.equal(await page.locator('.result-row').count(),4); }
    }
    await page.keyboard.press('Escape'); await page.locator('[data-game="words"]').click();
    for(let i=0;i<100;i++){await page.locator('[data-action="generate"]').click();assert.equal(await page.locator('.word-result>span').count(),3);}
    // Longest authored values must fit the phone, and file input stays keyboard reachable.
    await page.evaluate(() => document.querySelectorAll('.word-result>span').forEach((el,i)=> { el.append(document.createTextNode(Object.values(ArtGames.data.wordPools)[i].reduce((a,b)=>a.length>b.length?a:b))); }));
    await checkOverflow();
    await page.locator('#drawing-file').setInputFiles({name:'broken.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
    await page.waitForFunction(()=>document.querySelector('.photo-status').textContent.includes('Не получилось'));
    assert.equal(await page.locator('.drawing-card').count(),0);
    await page.locator('#drawing-file').focus();await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>!!document.activeElement.closest('dialog')),true);
    await page.keyboard.press('Escape');await page.locator('[data-game="monster"]').click();
    for(let i=0;i<50;i++){await page.locator('[data-action="generate"]').click();assert.equal(await page.locator('.result-row').count(),5);}
    await page.keyboard.press('Escape');
    await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-game="roulette"]').click();
    await page.locator('[data-action="generate"]').click();assert.equal(await page.locator('.spinning').count(),1);
    await page.keyboard.press('Escape');await page.locator('[data-game="words"]').click();
    await page.waitForTimeout(800);assert.equal(await page.locator('#dialog-title').innerText(),'Три слова');
    assert.deepEqual(errors,[]); assert.ok(requests.every(r=>r.method==='GET' && (r.url.startsWith(origin)||r.url.startsWith('blob:'))));
    console.log('PASS: 105 roulette, 100 words, 50 monsters; local photo preview/replace/delete; deduplicated completion + reload; animation cancellation; 24 screenshots / 4 widths; no overflow, errors or uploads.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
