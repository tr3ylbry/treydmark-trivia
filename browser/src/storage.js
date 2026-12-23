// Keep the preview's key and payload. Storage can fail on file URLs and in private browsing.
const Progress = (() => {
  'use strict';
  const key = 'treydmark-trivia-player-led-preview-v1';
  function open(packs, storage = () => localStorage) {
    let available = true,
      state = null,
      history = [];
    // Older Solar saves predate mode selection and always used full search.
    function valid(game) {
      if (!Trivia.validGame(game, packs)) return false;
      const pack = packs[game.pack];
      if (game.indexVersion !== undefined &&
          (pack.custom || ![2, IndexSearch.version].includes(game.indexVersion) || !game.indexMode)) return false;
      if (game.indexMode !== undefined && (pack.custom || !IndexSearch.validMode(game.indexMode)))
        return false;
      if (!pack.daily) return game.date === undefined;
      if (typeof game.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(game.date)) return false;
      try {
        const expected = Catalog.dailyOrder(game.date, pack);
        return expected.every((id, i) => game.order[i] === id);
      } catch {
        return false;
      }
    }
    try {
      const saved = JSON.parse(storage().getItem(key));
      for (const [k, p] of Object.entries(saved?.custom ?? {}).slice(0, 11)) {
        if (
          /^wiki-[0-9]+-(?:easy|medium|hard)(?:-[0-9]{10,15})?$/.test(k) &&
          Questions.validPack(p) &&
          k.split('-').slice(1, 3).join('-') === p.source.id + '-' + p.level.toLowerCase()
        )
          packs[k] = p;
      }
      if (valid(saved?.state)) state = saved.state;
      if (Array.isArray(saved?.history))
        history = saved.history
          .filter((g) => valid(g) && g.rounds.length === g.order.length)
          .slice(0, 10);
    } catch {
      available = false;
    }
    function save(state, history) {
      if (!available) return;
      try {
        const keys = [...new Set([state?.pack, ...history.map((g) => g.pack)])];
        const custom = Object.fromEntries(
          keys.filter((k) => packs[k]?.custom).map((k) => [k, packs[k]]),
        );
        storage().setItem(key, JSON.stringify({ state, history, custom }));
      } catch {
        available = false;
      }
    }
    return {
      state,
      history,
      save,
      clear() {
        try {
          storage().removeItem(key);
          return true;
        } catch {
          return false;
        }
      },
      get available() {
        return available;
      },
    };
  }
  return { open };
})();
