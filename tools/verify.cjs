const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const files = ['js/config.js', 'data/prompts.js', 'data/playground.js', 'js/storage.js', 'js/games/generators.js', 'js/games/sequences.js', 'js/games/timer.js', 'js/main.js'];
for (const file of files) new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file });
const context = { Math, Date, console, window: {}, document: { dispatchEvent() {} }, CustomEvent: class {}, structuredClone, localStorage: { getItem() { return null; }, setItem() {} }, setInterval, clearInterval };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, files[0]), 'utf8'), context);
context.ArtGames = context.window.ArtGames;
for (const file of files.slice(1, -1)) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
const app = context.ArtGames;
for (const pool of Object.values(app.data.wordPools)) assert.ok(pool.length >= 50 && new Set(pool).size === pool.length);
for (let i = 0; i < 100; i++) app.generators.words().words.forEach((word, index) => assert.ok(Object.values(app.data.wordPools)[index].includes(word)));
for (const mode of ['easy', 'normal', 'chaos']) for (let i = 0; i < 35; i++) {
  const task = app.generators.roulette(mode), pool = app.data.rouletteModes[mode] || app.data;
  assert.equal(task.mode, mode); assert.ok(pool.constraints.includes(task.rows[3][1])); assert.ok(pool.styles.includes(task.rows[2][1]));
}
assert.equal(app.storage.completeDrawing('one'), true);
assert.equal(app.storage.completeDrawing('one'), false);
assert.equal(app.storage.get().completedDrawings.length, 1);
app.storage.completeDrawing('two'); app.storage.clear();
assert.equal(app.storage.get().completedDrawings.length, 2);
for (const file of ['js/doodles.js','js/drawing.js','js/result-card.js']) new vm.Script(fs.readFileSync(path.join(root,file),'utf8'));
const counts = { objects: app.data.objects.length, moods: app.data.moods.length, styles: app.data.styles.length, constraints: app.data.constraints.length, fill: Object.values(app.data.fill).flat().length, modifiers: app.data.ruined.modifiers.length, daily: app.data.daily.length, monster: Object.fromEntries(Object.entries(app.data.monster).map(([key, items]) => [key, items.length])) };
for (const [key, minimum] of Object.entries({ objects: 100, moods: 20, styles: 15, constraints: 30, fill: 50, modifiers: 40, daily: 50 })) assert.ok(counts[key] >= minimum, key);
for (const count of Object.values(counts.monster)) assert.ok(count >= 20);
for (let i = 0; i < 100; i++) {
  assert.equal(new Set(app.generators.words().words).size, 3);
  assert.equal(app.generators.roulette().rows.length, 4);
  assert.equal(app.generators.monster().rows.length, 5);
  assert.equal(app.sequences.fill().length, 7);
  const ruined = app.sequences.ruined(); assert.ok(ruined.length >= 5 && ruined.length <= 7); assert.equal(new Set(ruined).size, ruined.length);
}
for (let i = 0; i < 365; i++) {
  const date = new Date(2026, 0, i + 1, 1);
  const end = new Date(2026, 0, i + 1, 23, 59);
  const next = new Date(2026, 0, i + 2);
  assert.equal(app.generators.daily(date).text, app.generators.daily(end).text);
  assert.notEqual(app.generators.daily(date).text, app.generators.daily(next).text);
}
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const match of html.matchAll(/(?:src|href)="((?:js|css|assets|data)\/[^"#]+)"/g)) assert.ok(fs.existsSync(path.join(root, match[1])), match[1]);
console.log('PASS: JavaScript syntax, local assets, 100 generator runs, 365 daily date checks.');
console.log(JSON.stringify(counts));
