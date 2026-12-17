const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
let seed=20260910;const math=Object.create(Math);math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const ctx={window:{},Math:math,Date};vm.createContext(ctx);
for(const file of ['js/config.js','data/prompts.js','data/playground.js','js/games/generators.js','js/games/sequences.js']){vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx);ctx.ArtGames=ctx.window.ArtGames;}
const app=ctx.ArtGames,data=app.data,report={seed:20260910,roulette:{},words:[],monster:[],fill:[],ruined:[],daily:data.daily};
for(const mode of ['easy','normal','chaos']){
 report.roulette[mode]=[];const pool=data.rouletteModes[mode];
 assert.ok(pool.constraints.length>=7);assert.equal(new Set(pool.constraints).size,pool.constraints.length);
 for(let i=0;i<100;i++){const task=app.generators.roulette(mode);assert.ok(pool.styles.includes(task.rows[2][1]));assert.ok(pool.constraints.includes(task.rows[3][1]));if(mode==='easy')assert.ok(pool.objects.includes(task.rows[0][1]));report.roulette[mode].push(task.text);}
}
for(const pool of Object.values(data.wordPools)){assert.ok(pool.length>=50);assert.equal(new Set(pool).size,pool.length);}
for(let i=0;i<200;i++){const t=app.generators.words();t.words.forEach((w,j)=>assert.ok(Object.values(data.wordPools)[j].includes(w)));report.words.push(t.words.join(' + '));}
for(let i=0;i<100;i++){const t=app.generators.monster();assert.equal(new Set(t.rows.map(r=>r[1])).size,5);t.rows.forEach(([key,val])=>assert.ok(data.monster[key].includes(val)));report.monster.push(t.text);}
for(let i=0;i<100;i++){
 const fill=app.sequences.fill();['start','object','connect','repeat','fill','contrast','finish'].forEach((key,j)=>assert.ok(data.fill[key].includes(fill[j])));report.fill.push(fill);
 const ruined=app.sequences.ruined();assert.ok(data.ruined.start.includes(ruined[0]));Object.values(data.ruined.stages).forEach((pool,j)=>assert.ok(pool.includes(ruined[j+1])));report.ruined.push(ruined);
}
assert.equal(new Set(data.daily).size,data.daily.length);
for(const text of data.daily){assert.ok(text.length>=20&&text.endsWith('.')&&!/undefined|TODO|https?:/.test(text));}
const output=path.join(__dirname,'../qa/v3');fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'content-samples.json'),JSON.stringify(report,null,2));
console.log('PASS: 100 Easy + 100 Normal + 100 Chaos; 200 Three Words; 100 Monster; 100 Fill + 100 escalating Ruined; all 60 Daily entries. Seed 20260910.');
for(const mode of ['easy','normal','chaos'])console.log(mode+': '+report.roulette[mode].slice(0,5).join('\n---\n'));
console.log('WORDS: '+report.words.slice(0,12).join(' / '));
console.log('FILL: '+report.fill[0].join(' → '));console.log('RUINED: '+report.ruined[0].join(' → '));
