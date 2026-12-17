(() => {
  'use strict';
  // A deadline avoids drift when the browser throttles a background tab.
  ArtGames.createTimer = function (seconds, onChange) {
    let remaining = seconds * 1000;
    let deadline = 0;
    let interval = null;
    let status = 'ready';
    const snapshot = () => ({ seconds: Math.ceil(remaining / 1000), status });
    const emit = () => onChange(snapshot());
    function stopInterval() { clearInterval(interval); interval = null; }
    function tick() {
      remaining = Math.max(0, deadline - Date.now());
      if (remaining === 0) { status = 'finished'; stopInterval(); }
      emit();
    }
    return {
      start() {
        if (status === 'running' || status === 'finished') return;
        deadline = Date.now() + remaining;
        status = 'running';
        interval = setInterval(tick, 200);
        tick();
      },
      pause() { if (status !== 'running') return; tick(); if (status === 'finished') return; stopInterval(); status = 'paused'; emit(); },
      reset(nextSeconds = seconds) { stopInterval(); seconds = nextSeconds; remaining = seconds * 1000; status = 'ready'; emit(); },
      snapshot,
      dispose: stopInterval
    };
  };
})();
