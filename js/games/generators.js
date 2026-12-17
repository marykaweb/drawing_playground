(() => {
  'use strict';
  const pick = (items, random = Math.random) => items[Math.floor(random() * items.length)];
  function sample(items, count, random = Math.random) {
    const pool = [...items];
    const chosen = [];
    while (chosen.length < count && pool.length) chosen.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
    return chosen;
  }
  function localDate(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  ArtGames.random = { pick, sample };
  ArtGames.generators = {
    roulette(mode = 'normal') {
      const d = ArtGames.data;
      if (!['easy', 'normal', 'chaos'].includes(mode)) mode = 'normal';
      const pool = d.rouletteModes[mode] || d;
      const rows = [['Нарисуй', pick(pool.objects || d.objects)], ['Настроение', pick(d.moods)], ['Стиль', pick(pool.styles)], ['Ограничение', pick(pool.constraints)]];
      return { title: 'Арт-рулетка', mode, rows, text: rows.map(([label, value]) => `${label}: ${value}`).join('\n') };
    },
    words() {
      const words = Object.values(ArtGames.data.wordPools).map(pool => pick(pool));
      return { title: 'Три слова', words, text: `${words.join(' + ')}\nПридумай один рисунок, в котором всё это каким-то образом связано.` };
    },
    monster() {
      const chosen = new Set();
      const rows = Object.entries(ArtGames.data.monster).map(([label, items]) => { const value = pick(items.filter(item => !chosen.has(item))); chosen.add(value); return [label, value]; });
      return { title: 'Создай монстра', rows, text: rows.map(([label, value]) => `${label}: ${value}`).join('\n') + '\nТеперь попробуй собрать это в одно существо.' };
    },
    daily(date = new Date()) {
      // Local calendar day, independent of DST and the time the page was opened.
      const ordinal = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
      const prompts = ArtGames.data.daily;
      return { title: 'Челлендж дня', date: localDate(date), text: prompts[((ordinal % prompts.length) + prompts.length) % prompts.length] };
    }
  };
})();
