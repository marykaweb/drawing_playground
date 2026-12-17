(() => {
  const paths = {
    roulette: '<path d="m25 19 43 5 8 43-45 7-6-55Z M30 22l-9 12 5 43 5-3 M21 34l9 7 43-6"/><circle cx="42" cy="48" r="3"/><circle cx="62" cy="59" r="3"/><path d="M77 13q16 10 9 23m-4-7 4 8 7-5"/>',
    words: '<path d="m8 28 29-8 12 47-29 8Z M34 13l31 3-3 52-29-3Z M65 31l28 7-12 44-29-8Z"/><path d="m19 41 13-3m-10 12 12-3 M42 32h13m-13 9h12m13 8 13 4m-16 8 12 3"/>',
    fill: '<path d="m21 14 57 3-3 66-59-5Z M36 18l-2 60m23-59-3 61M20 38l56 3M19 57l57 4"/><path d="m24 27 4-5 3 7m10 22q7-13 10 0m10 21 7-7m-5 0 4 8"/>',
    monster: '<path d="m33 33-7-17 20 10 16-17 2 23q17 13 9 32l-44 3q-12-18 4-34Z M30 67l-7 17h17m21-19 8 17 12-2M73 52q26-5 16-18M28 47 13 42"/><circle cx="42" cy="38" r="6"/><circle cx="60" cy="40" r="3"/><path d="m40 55 22-4-8 10Z"/>',
    timer: '<circle cx="49" cy="54" r="29"/><path d="M40 12h19m-10 0v12m24 6 8-9 5 6-8 7M49 34v22l14 8M25 53h5m40 0h5M49 77v-5"/>',
    ruined: '<path d="m20 68 5-30 28-19 23 28-6 29-50-8Z M25 38l47 6M40 71l1-20 14 1-2 22M10 23l77 54M13 32l67 33M20 83l62-58M8 48l82-5"/>'
  };
  ArtGames.doodle = id => `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id] || paths.monster}</svg>`;
})();
