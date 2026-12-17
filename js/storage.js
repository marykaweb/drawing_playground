(() => {
  'use strict';
  const key = 'mari4rty-art-games-v1';
  let persistent = true;
  let state = { games: 0, favorites: [], completedDays: [], completedDrawings: [] };
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        state.games = Number.isSafeInteger(saved.games) && saved.games >= 0 ? saved.games : 0;
        state.completedDrawings = Array.isArray(saved.completedDrawings) ? [...new Set(saved.completedDrawings.filter(id => typeof id === 'string'))] : [];
        state.favorites = Array.isArray(saved.favorites) ? saved.favorites.filter(item => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.text === 'string') : [];
        state.completedDays = Array.isArray(saved.completedDays) ? [...new Set(saved.completedDays.filter(day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)))] : [];
      }
    }
  } catch { persistent = false; }
  function commit() {
    try { localStorage.setItem(key, JSON.stringify(state)); persistent = true; }
    catch { persistent = false; }
    document.dispatchEvent(new CustomEvent('artgames:storage'));
    return persistent;
  }
  ArtGames.storage = {
    get: () => structuredClone(state),
    isPersistent: () => persistent,
    played() { state.games += 1; commit(); },
    completeDrawing(id) { if (!id || state.completedDrawings.includes(id)) return false; state.completedDrawings.push(id); commit(); return true; },
    save(task) {
      const existing = state.favorites.find(item => item.text === task.text && item.title === task.title);
      if (existing) return { duplicate: true, persistent };
      state.favorites.unshift({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, title: task.title, text: task.text });
      return { duplicate: false, persistent: commit() };
    },
    has: task => state.favorites.some(item => item.title === task.title && item.text === task.text),
    remove(id) { state.favorites = state.favorites.filter(item => item.id !== id); return commit(); },
    clear() { state.favorites = []; return commit(); },
    completeDay(day) { if (!state.completedDays.includes(day)) state.completedDays.push(day); return commit(); }
  };
})();
