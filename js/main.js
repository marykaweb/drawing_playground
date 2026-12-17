(() => {
  'use strict';
  const app = ArtGames;
  const $ = selector => document.querySelector(selector);
  const dialog = $('#game-dialog');
  const content = $('#dialog-content');
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const games = [
    { id: 'roulette', name: 'Арт-рулетка', icon: '⚄', tag: 'Доверься случаю', color: 'green', description: 'Объект, настроение, стиль и одно ограничение. Что выпадет тебе?', intro: 'Четыре случайных условия. Один рисунок. Доверься сочетанию.', start: 'Крутить рулетку', again: 'Ещё раз' },
    { id: 'words', name: 'Три слова', icon: 'Aa', tag: 'Соедини несоединимое', color: 'purple', description: 'Три случайных слова. Придумай историю, которая поместится на одном листе.', intro: 'Придумай один рисунок, в котором всё это каким-то образом связано.', start: 'Получить слова', again: 'Ещё три' },
    { id: 'fill', name: 'Заполни лист', icon: '▦', tag: 'Шаг за шагом', color: 'orange', description: 'Один лист, семь шагов. Ты узнаешь, что рисовать, только в следующий момент.', intro: 'Возьми чистый лист. Следующее задание ты узнаешь только после выполнения предыдущего.', start: 'Начать' },
    { id: 'monster', name: 'Создай монстра', icon: '☄', tag: 'Странно — это хорошо', color: 'blue', description: 'Немного совы, немного чайника. Собери существо, которого ещё никто не видел.', intro: 'Пять случайных деталей. Теперь попробуй собрать это в одно существо.', start: 'Собрать монстра', again: 'Другой монстр' },
    { id: 'timer', name: 'Арт-челлендж', icon: '◴', tag: 'Наперегонки со временем', color: 'yellow', description: 'Один объект и тикающий таймер. Отключи перфекционизм и просто рисуй.', intro: 'Выбери время, возьми карандаш и начни. Таймер запускается только по нажатию.', start: 'Начать' },
    { id: 'ruined', name: 'Испорченный рисунок', icon: '〰', tag: 'Отпусти контроль', color: 'pink', description: 'Начни с простого. Каждый новый шаг сделает рисунок всё более неожиданным.', intro: 'Рисуй по одному условию. Что случится дальше — пока секрет.', start: 'Начать' }
  ];
  let active = null;
  let task = null;
  let steps = [];
  let step = 0;
  let timer = null;
  let timerMinutes = 3;
  let timerCounted = false;
  let dailyTask = app.generators.daily();
  let toastTimeout;
  let returnFocus;
  let mode = 'normal', spinTimeout, spinning = false, taskId = '';
  function newDrawing() { taskId = `${Date.now()}-${Math.random().toString(36).slice(2)}`; app.drawing.reset(task, taskId); }
  function modes() { return active.id === 'roulette' ? `<fieldset class="mode-options"><legend>Режим игры</legend>${[['easy','Легко'],['normal','Нормально'],['chaos','ХАОС ✳']].map(([id,label]) => `<button data-action="mode" data-mode="${id}" aria-pressed="${mode === id}">${label}</button>`).join('')}</fieldset>` : ''; }

  function toast(message) {
    (dialog.open ? dialog : document.body).append($('#toast'));
    clearTimeout(toastTimeout);
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    toastTimeout = setTimeout(() => $('#toast').classList.remove('visible'), 4200);
  }
  function updateStats() {
    const state = app.storage.get();
    $('#favorite-count').textContent = state.favorites.length;
    $('#stat-games').textContent = state.games;
    $('#stat-saved').textContent = state.favorites.length;
    $('#stat-daily').textContent = state.completedDays.length;
    $('#stat-drawings').textContent = state.completedDrawings.length;
    const complete = state.completedDays.includes(dailyTask.date);
    const button = $('[data-action="daily-complete"]');
    button.textContent = complete ? 'Сегодня выполнено ✓' : 'Я нарисовал(а) ✓';
    button.disabled = complete;
    const saved = app.storage.has(dailyTask);
    $('[data-action="daily-save"]').textContent = saved ? '♥' : '♡';
    $('[data-action="daily-save"]').setAttribute('aria-label', saved ? 'Челлендж дня сохранён' : 'Сохранить челлендж дня');
  }
  function updateDaily() {
    dailyTask = app.generators.daily();
    $('#daily-prompt').textContent = dailyTask.text;
    $('#daily-date').textContent = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + ' / НОВЫЙ ДЕНЬ — НОВАЯ ИДЕЯ';
    updateStats();
  }
  function showDialog() {
    if (!dialog.open) { returnFocus = document.activeElement; dialog.showModal(); }
  }
  function focusAction() { dialog.scrollTop = 0; (content.querySelector('.button.dark') || content.querySelector('button'))?.focus({ preventScroll: true }); }
  function heading() { return `<h2 id="dialog-title" class="dialog-title">${active.name}</h2><p class="game-intro">${active.intro}</p>`; }
  function actionButton(action, label, dark = false) { return `<button class="button ${dark ? 'dark' : ''}" data-action="${action}">${label}</button>`; }
  function saveButton() { return actionButton('save', app.storage.has(task) ? '♥ Сохранено' : '♡ Сохранить'); }
  function shareButton() { return '<button class="share-button" data-action="share">Поделиться заданием ↗</button>' + app.drawing.markup(); }
  function resultCard(inner) { return `<div class="result-card result-${active.id}" style="--accent:var(--${active.color});--chaos:${Math.min(step, 6) / 6}" aria-live="polite">${inner}</div>`; }
  function openGame(id) {
    clearTimeout(spinTimeout); spinning = false; app.drawing.reset(null);
    timer?.dispose(); timer = null;
    active = games.find(game => game.id === id);
    if (!active) return;
    task = null; steps = []; step = 0;
    $('#dialog-label').textContent = active.tag;
    if (id === 'timer') renderTimer();
    else content.innerHTML = heading() + modes() + resultCard('<div class="eyebrow">ЧИСТЫЙ ЛИСТ. НОВОЕ НАЧАЛО.</div><p class="step-text">Посмотрим, куда<br>заведёт фантазия?</p>') + actionButton('generate', active.id === 'roulette' ? 'Крутить' : active.start, true);
    showDialog();
    focusAction();
  }
  function generate() {
    if (spinning) return;
    if (active.id === 'roulette' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      spinning = true;
      content.querySelectorAll('button').forEach(button => { button.disabled = true; });
      const card = content.querySelector('.result-card');
      card.classList.add('spinning'); card.setAttribute('aria-busy', 'true');
      card.innerHTML = '<div class="eyebrow">СЛУЧАЙ УЖЕ В ДЕЛЕ</div><div class="spin-values"><span>Объект ↗</span><span>Настроение ✳</span><span>Стиль ↝</span><span>Ограничение ⚄</span></div>';
      spinTimeout = setTimeout(() => { spinning = false; finishGenerate(); }, 700); return;
    }
    finishGenerate();
  }
  function finishGenerate() {
    if (active.id === 'fill' || active.id === 'ruined') { startSequence(); return; }
    let next;
    for (let attempt = 0; attempt < 5; attempt++) { next = app.generators[active.id](mode); if (next.text !== task?.text) break; }
    task = next;
    newDrawing();
    app.storage.played();
    const result = task.words
      ? `<div class="word-result">${task.words.map((word, index) => `<span><small>${['ГЕРОЙ / ОБЪЕКТ','МЕСТО','СТРАННАЯ ДЕТАЛЬ'][index]}</small>${escape(word)}</span>`).join('')}</div>`
      : `<dl>${task.rows.map(([label, value]) => `<div class="result-row"><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
    content.innerHTML = heading() + modes() + resultCard('<div class="eyebrow">ТВОЁ ЗАДАНИЕ</div>' + result) + `<div class="dialog-actions">${actionButton('generate', active.id === 'roulette' ? 'Крутить' : active.again, true)}${saveButton()}</div>` + shareButton();
    focusAction();
  }
  function startSequence() {
    steps = app.sequences[active.id](); step = 0;
    newDrawing();
    app.storage.played();
    renderStep();
  }
  function renderStep() {
    const finished = step >= steps.length;
    task = { title: active.name, text: steps.slice(0, Math.min(step + 1, steps.length)).map((text, index) => `${index + 1}. ${text}`).join('\n') };
    let body;
    if (finished) {
      app.drawing.reset(task, taskId);
      const ending = active.id === 'ruined' ? 'Поздравляем. Ты успешно испортил рисунок.' : 'Лист заполнен. А ведь всё началось с одной линии.';
      body = `<div class="ending-doodle">${app.doodle(active.id)}</div><div class="eyebrow">${active.id === 'ruined' ? 'ПОЗДРАВЛЯЕМ' : 'ВСЕ ШАГИ ПРОЙДЕНЫ'}</div><p class="step-text">${ending}</p>`;
    } else {
      body = `<div class="step-number">${String(step + 1).padStart(2,'0')} <small>/ ${String(steps.length).padStart(2,'0')}</small></div><div class="eyebrow">Шаг ${step + 1}</div><div class="progress" role="progressbar" aria-label="Пройдено шагов" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="${step}"><span style="width:${step / steps.length * 100}%"></span></div><p class="step-text">${escape(steps[step])}</p>`;
    }
    content.innerHTML = heading() + resultCard(body) + `<div class="dialog-actions">${actionButton(finished ? 'generate' : 'next-step', finished ? 'Сыграть ещё' : 'Готово →', true)}${finished ? saveButton() : ''}</div>` + (finished ? shareButton() : '');
    focusAction();
  }
  function timerTask() {
    task = { title: 'Арт-челлендж', text: `Нарисуй: ${app.random.pick(app.data.objects)}. Время: ${timerMinutes} мин.` };
    timerCounted = false;
    newDrawing();
  }
  function renderTimer() {
    timer?.dispose(); timerTask();
    content.innerHTML = heading() + '<div class="duration-options" role="group" aria-label="Время на рисунок">' + [1, 3, 5, 10].map(minutes => `<button data-action="duration" data-minutes="${minutes}" aria-pressed="${minutes === timerMinutes}">${minutes} мин</button>`).join('') + '</div>' + resultCard(`<div class="eyebrow">ТВОЁ ЗАДАНИЕ</div><div class="eyebrow">Нарисуй</div><p id="timer-task">${escape(task.text.split(". Время:")[0].replace("Нарисуй: ", ""))}</p><output class="timer-display" aria-label="Осталось времени">00:00</output><p class="timer-status" role="status"></p>`) + `<div class="dialog-actions">${actionButton('timer-toggle', 'Начать', true)}${actionButton('timer-reset', 'Сбросить')}</div><div class="dialog-actions" style="margin-top:10px">${actionButton('timer-next', 'Следующий челлендж')}${saveButton()}</div>` + shareButton();
    timer = app.createTimer(timerMinutes * 60, renderClock);
    renderClock(timer.snapshot());
  }
  function renderClock({ seconds, status }) {
    if (!content.querySelector('.timer-display')) return;
    $('.timer-display').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    const toggle = $('[data-action="timer-toggle"]');
    toggle.textContent = { ready: 'Начать', running: 'Пауза', paused: 'Продолжить', finished: 'Время вышло' }[status];
    toggle.disabled = status === 'finished';
    content.querySelector('.result-timer').classList.toggle('time-finished', status === 'finished');
    content.querySelector('[data-action="timer-next"]').classList.toggle('dark', status === 'finished');
    const statusText = { ready: 'Начни, когда будешь готов(а)', running: 'Рисуй. Всё остальное подождёт.', paused: 'Пауза — можно выдохнуть.', finished: 'Время вышло! Карандаш на стол 😈' }[status];
    if ($('.timer-status').textContent !== statusText) $('.timer-status').textContent = statusText;
    content.querySelectorAll('[data-action="duration"]').forEach(button => { button.disabled = status !== 'ready'; });
  }
  function saveTask(value, button) {
    if (!value) return;
    const result = app.storage.save(value);
    if (button && button.dataset.action === 'save') button.textContent = '♥ Сохранено';
    toast(!result.persistent ? 'Сохранено на время сеанса. Хранилище браузера недоступно.' : result.duplicate ? 'Это задание уже в избранном ♥' : 'Сохранено ♥');
  }
  async function shareTask(value) {
    if (!value) return;
    const text = `Моё задание в ${app.config.name}:\n${value.text}`;
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title: app.config.name, text }); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
      toast('Задание скопировано'); return;
    } catch {
      const field = document.createElement('textarea');
      field.value = text; field.setAttribute('aria-label', 'Текст задания для копирования');
      field.style.position = 'fixed'; field.style.opacity = '0';
      (dialog.open ? content : document.body).append(field); field.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* Manual copy remains available. */ }
      field.remove();
      if (copied) { toast('Задание скопировано'); return; }
    }
    if (!dialog.open) { content.innerHTML = '<h2 id="dialog-title" class="dialog-title">Поделиться заданием</h2>'; $('#dialog-label').textContent = 'ТВОЯ ИДЕЯ'; showDialog(); }
    content.querySelector('.manual-copy')?.remove();
    const box = document.createElement('div'); box.className = 'manual-copy';
    box.innerHTML = '<p class="game-intro">Браузер не разрешил копирование. Выдели текст и скопируй вручную.</p><textarea class="copy-field" readonly aria-label="Текст задания для копирования"></textarea>';
    box.querySelector('textarea').value = text; content.append(box); box.querySelector('textarea').select();
    toast('Не удалось скопировать автоматически. Текст готов для ручного копирования.');
  }
  function showFavorites() {
    timer?.dispose(); timer = null; active = null; task = null;
    $('#dialog-label').textContent = 'ИДЕИ, К КОТОРЫМ ХОЧЕТСЯ ВЕРНУТЬСЯ';
    const favorites = app.storage.get().favorites;
    content.innerHTML = '<h2 id="dialog-title" class="dialog-title">Твоё избранное</h2>' + (favorites.length
      ? favorites.map(item => `<article class="favorite-item"><h3>${escape(item.title)}</h3><p>${escape(item.text)}</p><button data-action="delete-favorite" data-id="${escape(item.id)}" aria-label="Удалить задание: ${escape(item.title)}">Удалить</button></article>`).join('') + `<div class="favorite-footer">${actionButton('clear-favorites', 'Очистить избранное')}</div>`
      : '<div class="empty-state"><span aria-hidden="true">♡</span><p>Здесь пока подозрительно пусто.<br>Сохрани задание, которое хочется нарисовать позже.</p></div>' + actionButton('close', 'Выбрать игру', true));
    showDialog(); focusAction();
  }
  $('#game-grid').innerHTML = games.map((game, index) => `<article class="game-card card-${game.id}" style="--accent:var(--${game.color})"><div class="card-top"><span class="game-icon" aria-hidden="true">${app.doodle(game.id)}</span><span class="game-tag"><small>0${index + 1} /</small>${game.tag}</span></div><h3>${game.name}</h3><p>${game.description}</p><button class="card-play" data-action="open-game" data-game="${game.id}" aria-label="Играть: ${game.name}">Играть <span aria-hidden="true">↗</span></button></article>`).join('');
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    switch (button.dataset.action) {
      case 'open-game': openGame(button.dataset.game); break;
      case 'close': dialog.close(); break;
      case 'generate': generate(); break;
      case 'mode': mode = button.dataset.mode; content.querySelectorAll('[data-action="mode"]').forEach(item => item.setAttribute('aria-pressed', String(item === button))); break;
      case 'next-step': if (step < steps.length) { step += 1; renderStep(); } break;
      case 'save': saveTask(task, button); break;
      case 'share': void shareTask(task); break;
      case 'favorites': showFavorites(); break;
      case 'delete-favorite': app.storage.remove(button.dataset.id); showFavorites(); toast('Задание удалено'); break;
      case 'clear-favorites': app.storage.clear(); showFavorites(); toast('Избранное очищено'); break;
      case 'duration': timerMinutes = Number(button.dataset.minutes); renderTimer(); content.querySelector(`[data-minutes="${timerMinutes}"]`).focus(); break;
      case 'timer-toggle':
        if (timer.snapshot().status === 'running') timer.pause();
        else { if (!timerCounted) { app.storage.played(); timerCounted = true; } timer.start(); } break;
      case 'timer-reset': timer.reset(); break;
      case 'timer-next': renderTimer(); focusAction(); break;
      case 'daily-save': updateDaily(); saveTask(dailyTask, button); break;
      case 'daily-share': updateDaily(); void shareTask(dailyTask); break;
      case 'daily-complete': updateDaily(); app.storage.completeDrawing(`daily-${dailyTask.date}`); toast(app.storage.completeDay(dailyTask.date) ? 'Ещё один рисунок в твоей истории ✨' : 'Отметка сохранена только на время сеанса.'); openDailyDrawing(button); break;
      case 'daily-photo': updateDaily(); openDailyDrawing(button); break;
    }
  });
  function openDailyDrawing(trigger) {
    timer?.dispose(); clearTimeout(spinTimeout); spinning = false;
    active = { id: 'daily', name: 'Челлендж дня', color: 'purple', intro: 'Одна идея. Твой взгляд.' };
    task = dailyTask; app.drawing.reset(task, `daily-${task.date}`);
    $('#dialog-label').textContent = 'ЧЕЛЛЕНДЖ ДНЯ';
    content.innerHTML = heading() + resultCard(`<p class="step-text">${escape(task.text)}</p>`) + shareButton();
    showDialog(); returnFocus = trigger?.disabled ? $('[data-action="daily-photo"]') : trigger; focusAction();
  }
  dialog.addEventListener('close', () => { clearTimeout(spinTimeout); spinning = false; app.drawing.reset(null); timer?.dispose(); timer = null; returnFocus?.focus({ preventScroll: true }); });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button:not(:disabled), a[href], input, textarea, [tabindex="0"]')].filter(element => element.getClientRects().length);
    const first = controls[0]; const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
  const menu = $('.menu-toggle');
  function closeMenu() { $('#navigation').classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Открыть меню'); }
  menu.addEventListener('click', () => { const open = $('#navigation').classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню'); });
  $('#navigation').addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); } });
  document.addEventListener('artgames:storage', updateStats);
  document.addEventListener('artgames:toast', event => toast(event.detail));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateDaily(); });
  setInterval(updateDaily, 30000);
  $('#year').textContent = new Date().getFullYear();
  $('#author-name').textContent = app.config.authorName;
  if (app.config.authorAvatar) { const avatar = document.createElement('img'); avatar.src = app.config.authorAvatar; avatar.alt = app.config.authorName; $('#author-avatar').replaceChildren(avatar); }
  $('#club-placeholder').hidden = true;
  $('#footer-club').hidden = true;
  if (/^https?:\/\//i.test(app.config.clubUrl)) { $('#footer-club').hidden = false; $('#footer-club').href = app.config.clubUrl; $('#footer-club').textContent = 'Mari4try Club ↗'; }
  if (/^https?:\/\//i.test(app.config.clubUrl)) { $('#club-link').href = app.config.clubUrl; $('#club-link').hidden = false; $('#club-placeholder').hidden = true; }
  updateDaily();
  if (!app.storage.isPersistent()) toast('Хранилище недоступно. Прогресс останется только до закрытия страницы.');
})();
