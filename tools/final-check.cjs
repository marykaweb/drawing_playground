const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[process.env.CODEX_NODE_MODULES||'C:/Users/maryka/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}));
const base=process.env.BASE_URL||'http://127.0.0.1:4173/playground.html',origin=new URL(base).origin,out=path.join(__dirname,'../qa/v3');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 try{
 const page=await browser.newPage({viewport:{width:375,height:900},reducedMotion:'reduce'}),errors=[],requests=[];
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});page.on('request',r=>requests.push(r));
 await page.addInitScript(()=>{window.liveURLs=new Set();const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);URL.createObjectURL=value=>{const url=create(value);liveURLs.add(url);return url;};URL.revokeObjectURL=url=>{liveURLs.delete(url);return revoke(url);};});
 await page.goto(base);
 assert.equal(await page.title(),'Drawing Playground by Mari4try — генератор идей');
 assert.equal(await page.locator('#footer-club').isVisible(),false);assert.equal(await page.locator('#club-placeholder').isVisible(),false);
 const fixture=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=1200;c.height=1200;const x=c.getContext('2d');x.fillStyle='#f3e9d2';x.fillRect(0,0,1200,1200);x.strokeStyle='#353341';x.lineWidth=9;x.lineCap='round';
  x.beginPath();x.ellipse(600,625,190,200,-.06,0,7);x.moveTo(426,538);x.lineTo(406,343);x.lineTo(540,438);x.moveTo(662,437);x.lineTo(788,342);x.lineTo(775,551);x.stroke();
  x.beginPath();x.arc(538,592,12,0,7);x.arc(657,588,12,0,7);x.fillStyle='#353341';x.fill();x.beginPath();x.moveTo(579,640);x.lineTo(604,656);x.lineTo(624,638);x.moveTo(601,657);x.quadraticCurveTo(578,688,561,664);x.moveTo(601,657);x.quadraticCurveTo(622,684,640,663);x.moveTo(485,634);x.lineTo(353,612);x.moveTo(485,661);x.lineTo(355,673);x.moveTo(708,634);x.lineTo(842,613);x.moveTo(708,660);x.lineTo(844,677);x.stroke();
  x.fillStyle='#c5afdc';x.beginPath();x.moveTo(516,391);x.lineTo(511,306);x.lineTo(560,333);x.lineTo(594,278);x.lineTo(625,331);x.lineTo(684,300);x.lineTo(674,390);x.closePath();x.fill();x.stroke();
  x.font='italic 31px Georgia';x.fillStyle='#353341';x.fillText('a rather important cat',435,909);return c.toDataURL().split(',')[1];
 });
 const file={name:'my-drawing.png',mimeType:'image/png',buffer:Buffer.from(fixture,'base64')};
 const overflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&(!document.querySelector('dialog').open||document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth)),true);
 const upload=async f=>{const image=page.locator('.drawing-card img'),before=await image.count()?await image.getAttribute('src'):null;await page.locator('#drawing-file').setInputFiles(f);await page.waitForFunction(old=>{const img=document.querySelector('.drawing-card img');return img&&img.src!==old&&img.complete;},before);};
 await page.locator('.menu-toggle').click();await page.locator('#navigation a[href="#games"]').click();
 await page.locator('[data-game="roulette"]').click();await page.locator('[data-mode="easy"]').click();
 // Deterministic cat prompt for the exported example; subsequent games use real randomness.
 await page.evaluate(()=>{const original=Math.random;let calls=0;Math.random=()=>{const values=[.04,.46,.3,.93];if(calls<4)return values[calls++];Math.random=original;return original();};});
 await page.locator('[data-action="generate"]').click();await page.locator('[data-action="save"]').click();
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.taskShared=data.text;}}));await page.locator('[data-action="share"]').click();assert.ok(await page.evaluate(()=>taskShared.includes('Арт')||taskShared.includes('Нарисуй')));
 // Keyboard activation on the visually hidden native input opens a real file chooser.
 await page.locator('#drawing-file').focus();assert.equal(await page.locator('.upload-label').evaluate(el=>getComputedStyle(el).outlineStyle),'solid');
 const chooser=page.waitForEvent('filechooser');await page.keyboard.press('Enter');await(await chooser).setFiles(file);await page.locator('.drawing-card img').waitFor();
 const count=await page.locator('#stat-drawings').innerText();
 await page.evaluate(()=>{document.querySelector('#drawing-file').click=()=>{};});await page.locator('[data-photo="choose"]').click();await page.locator('[data-photo="choose"]').click();assert.equal(await page.locator('#stat-drawings').innerText(),count);
 let downloadEvent=page.waitForEvent('download');await page.locator('[data-photo="download"]').click();let download=await downloadEvent;await download.saveAs(path.join(out,'export-example-1080x1350.png'));
 let bytes=fs.readFileSync(path.join(out,'export-example-1080x1350.png'));assert.equal(bytes.readUInt32BE(16),1080);assert.equal(bytes.readUInt32BE(20),1350);assert.equal(bytes.toString('ascii',1,4),'PNG');
 const countURLs=await page.evaluate(()=>liveURLs.size);assert.equal(countURLs,1);
 console.log('PASS: upload + PNG dimensions. Checking repeated export and file sharing.');
 for(let i=0;i<3;i++){downloadEvent=page.waitForEvent('download');await page.locator('[data-photo="download"]').click();await downloadEvent;assert.equal(await page.evaluate(()=>liveURLs.size),countURLs);}
 // File share, unsupported files fallback, rejection fallback, cancellation.
 await page.evaluate(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:data=>data.files?.[0]?.type==='image/png'});Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.fileShared={name:data.files[0].name,size:data.files[0].size};}});});
 await page.locator('[data-photo="share"]').click();assert.ok(await page.evaluate(()=>fileShared.size>1000&&fileShared.name.endsWith('.png')));
 await page.evaluate(()=>Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false}));downloadEvent=page.waitForEvent('download');await page.locator('[data-photo="share"]').click();await downloadEvent;
 await page.evaluate(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new Error('Denied');}});});downloadEvent=page.waitForEvent('download');await page.locator('[data-photo="share"]').click();await downloadEvent;
 let extraDownloads=0;const onDownload=()=>extraDownloads++;page.on('download',onDownload);
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new DOMException('Cancel','AbortError');}}));await page.locator('[data-photo="share"]').click();await page.waitForTimeout(150);assert.equal(extraDownloads,0);page.off('download',onDownload);
 const oldURL=await page.locator('.drawing-card img').getAttribute('src');
 await page.locator('#drawing-file').setInputFiles({name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')});assert.ok((await page.locator('#toast').innerText()).includes('JPG, PNG или WebP'));assert.equal(await page.locator('.drawing-card img').getAttribute('src'),oldURL);
 await page.locator('#drawing-file').setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('broken')});await page.waitForFunction(()=>document.querySelector('.photo-status').textContent.startsWith('Не получилось'));assert.equal(await page.locator('.drawing-card img').getAttribute('src'),oldURL);
 await upload({...file,name:'replacement.png'});assert.equal(await page.locator('#stat-drawings').innerText(),count);assert.equal(await page.evaluate(()=>liveURLs.size),1);
 await page.locator('[data-photo="remove"]').click();assert.equal(await page.evaluate(()=>liveURLs.size),0);assert.equal(await page.locator('.drawing-card').count(),0);
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.dataset.game),'roulette');
 await page.reload();assert.equal(await page.locator('#stat-drawings').innerText(),count);assert.equal(await page.locator('#favorite-count').innerText(),'1');
 await page.locator('[data-action="daily-complete"]').click();await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.dataset.action==='daily-photo');
 console.log('PASS: Share branches, invalid files, completion, URL cleanup. Checking JPEG and large files.');
 // JPEG EXIF orientation 6: landscape source must decode as portrait.
 const jpeg=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=120;c.height=80;const x=c.getContext('2d');x.fillStyle='red';x.fillRect(0,0,60,80);x.fillStyle='blue';x.fillRect(60,0,60,80);return c.toDataURL('image/jpeg').split(',')[1];});
 const original=Buffer.from(jpeg,'base64'),exif=Buffer.from('45786966000049492a0008000000010012010300010000000600000000000000','hex'),segment=Buffer.alloc(4);segment.writeUInt16BE(0xffe1);segment.writeUInt16BE(exif.length+2,2);
 const oriented=Buffer.concat([original.subarray(0,2),segment,exif,original.subarray(2)]);
 await page.locator('[data-game="words"]').click();await page.locator('[data-action="generate"]').click();
 await page.evaluate(()=>{const render=ArtGames.resultCard.render;ArtGames.resultCard.render=(task,source)=>{window.decodedSize=[source.width,source.height];return render(task,source);};});
 await upload({name:'portrait-exif.jpg',mimeType:'image/jpeg',buffer:oriented});assert.deepEqual(await page.evaluate(()=>decodedSize),[1600,2400]);
 const webp=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=240;c.height=180;c.getContext('2d').fillRect(0,0,240,180);return c.toDataURL('image/webp').split(',')[1];});
 await upload({name:'drawing.webp',mimeType:'image/webp',buffer:Buffer.from(webp,'base64')});assert.deepEqual(await page.evaluate(()=>decodedSize),[1600,1200]);
 const large=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=6000;c.height=4000;const x=c.getContext('2d');x.fillStyle='#e3d2b2';x.fillRect(0,0,6000,4000);x.fillStyle='#443759';x.fillRect(1000,1000,2000,2000);return c.toDataURL('image/jpeg',.9).split(',')[1];});
 await upload({name:'large-photo.jpg',mimeType:'image/jpeg',buffer:Buffer.from(large,'base64')});assert.deepEqual(await page.evaluate(()=>decodedSize),[1600,1067]);
 // Renderer: contain all authored sequence text, exact format, center-cover math, long-word wrapping.
 const rendering=await page.evaluate(async()=>{
  const source=document.createElement('canvas');source.width=500;source.height=400;
  const cases=[ArtGames.generators.roulette('chaos'),ArtGames.generators.words(),ArtGames.generators.monster(),ArtGames.generators.daily()];
  for(const id of ['fill','ruined'])cases.push({title:id,text:ArtGames.sequences[id]().map((v,i)=>`${i+1}. ${v}`).join('\n')});
  for(const task of cases){const b=await ArtGames.resultCard.render(task,source);if(b.type!=='image/png'||b.size<1000)return false;}
  const context=source.getContext('2d');context.font='29px Arial';
  return ArtGames.resultCard.wrap(context,'длинноеслово'.repeat(30),200).every(line=>context.measureText(line).width<=200)&&JSON.stringify(ArtGames.resultCard.crop(200,100,100,100))==='[50,0,100,100]';
 });assert.equal(rendering,true);
 await page.keyboard.press('Escape');await page.waitForFunction(()=>liveURLs.size===0);
 console.log('PASS: EXIF, large input, renderer. Capturing final screens.');
 // Final screenshots and responsive/focus checks.
 for(const width of [1440,1024,768,375]){
  await page.setViewportSize({width,height:1000});await page.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0);});await overflow();
  await page.screenshot({path:path.join(out,`home-${width}.png`),fullPage:true});
  for(const game of ['roulette','words','monster','timer']){
   await page.locator(`[data-game="${game}"]`).click();if(game!=='timer')await page.locator('[data-action="generate"]').click();else await page.locator('[data-action="timer-toggle"]').click();
   await overflow();await page.screenshot({path:path.join(out,`${game}-${width}.png`)});
   if(game==='words'){
    await page.locator('.upload-control').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,`upload-${width}.png`)});
    await upload(file);await overflow();await page.waitForFunction(()=>!document.querySelector('#toast').classList.contains('visible'));await page.screenshot({path:path.join(out,`result-${width}.png`)});
   }
   for(let i=0;i<12;i++){await page.keyboard.press(i%3===0?'Shift+Tab':'Tab');assert.equal(await page.evaluate(()=>!!document.activeElement.closest('dialog')),true);}
   await page.keyboard.press('Escape');await page.waitForFunction(()=>liveURLs.size===0);
  }
  await page.locator('#daily').scrollIntoViewIfNeeded();await page.locator('#daily').screenshot({path:path.join(out,`daily-${width}.png`)});
 }
 assert.deepEqual(errors,[]);assert.ok(requests.every(r=>r.method()==='GET'&&(r.url().startsWith(origin)||r.url().startsWith('blob:'))));
 console.log('PASS: final mobile flow; native keyboard file chooser; PNG 1080x1350; repeated export; file Share + fallback + cancel; MIME + corrupt file; EXIF orientation; 24 MP input; 6 renderer formats; URLs released; persistent counts; 32 screenshots / 4 widths; no overflow or browser errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
