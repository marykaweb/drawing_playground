// Deterministic local OG artwork, using browser Canvas and existing QA runtime.
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(require.resolve('playwright',{paths:[process.env.CODEX_NODE_MODULES||'C:/Users/maryka/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}));
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 try{
  const page=await browser.newPage();
  const png=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=1200;c.height=630;const x=c.getContext('2d');
   x.fillStyle='#f5f4ef';x.fillRect(0,0,1200,630);x.fillStyle='#dedbd0';for(let i=6;i<1200;i+=10)for(let j=6;j<630;j+=10)x.fillRect(i,j,.7,.7);
   x.fillStyle='#22231f';x.font='bold 29px Arial';x.fillText('Mari4try Art Games',65,86);x.font='bold 61px Arial';x.fillText('Не знаешь,',65,227);x.fillText('что нарисовать?',65,303);
   x.fillStyle='#c1f36b';x.save();x.translate(70,320);x.rotate(-.025);x.fillRect(0,0,474,11);x.restore();
   x.fillStyle='#65665d';x.font='27px Arial';x.fillText('Давай сыграем.',65,391);
   x.fillStyle='#c1f36b';x.fillRect(65,442,300,66);x.fillStyle='#22231f';x.font='bold 23px Arial';x.fillText('Идея для скетчбука ↗',84,483);
   x.save();x.translate(908,302);x.rotate(.105);x.fillStyle='#dedbd0';x.fillRect(-131,-163,297,356);x.fillStyle='#fffef9';x.fillRect(-144,-176,297,356);x.strokeStyle='#22231f';x.lineWidth=2;x.strokeRect(-144,-176,297,356);
   x.fillStyle='#d8c8f4';x.fillRect(-41,-190,107,27);x.fillStyle='#22231f';x.font='15px Arial';x.fillText('СКЕТЧБУК ИДЕЙ',-121,-130);x.font='italic 220px Georgia';x.fillText('?',-55,75);x.font='bold 23px Arial';x.fillText('А что, если начать?',-117,139);x.restore();
   x.save();x.translate(747,133);x.strokeStyle='#9a79c7';x.lineWidth=5;for(let i=0;i<8;i++){x.rotate(Math.PI/4);x.beginPath();x.moveTo(7,0);x.lineTo(47,0);x.stroke();}x.restore();
   x.save();x.translate(935,536);x.rotate(-.07);x.fillStyle='#d8c8f4';x.fillRect(-111,-25,223,44);x.fillStyle='#22231f';x.font='bold 20px Arial';x.fillText('Рисуй странное.',-83,4);x.restore();
   return c.toDataURL('image/png').split(',')[1];
  });
  fs.writeFileSync(path.join(__dirname,'../assets/og-preview.png'),Buffer.from(png,'base64'));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
