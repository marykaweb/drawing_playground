(() => {
  'use strict';
  const { pick } = ArtGames.random;
  ArtGames.sequences = {
    fill() {
      const d = ArtGames.data.fill;
      return [pick(d.start), pick(d.object), pick(d.connect), pick(d.repeat), pick(d.fill), pick(d.contrast), pick(d.finish)];
    },
    ruined() {
      const d = ArtGames.data.ruined;
      return [pick(d.start), ...Object.values(d.stages).map(pool => pick(pool))];
    }
  };
})();
