const Trivia = (() => {
  'use strict';
  const points = 100,
    count = 5;
  const fold = (str) => String(str).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const normalize = (str) =>
    fold(str)
      .trim()
      .replace(/^(?:who|what)\s+(?:is|was|are|were)\s+/, '')
      .replace(/^the\s+/, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  function correct(guess, aliases) {
    // Punctuation carries meaning in numeric keys: -12 is not 12 and
    // 1.25 is not 1,25. ISO dates must be explicit, not guessed slash dates.
    const input = fold(guess)
      .trim()
      .replace(/^(?:who|what)\s+(?:is|was|are|were)\s+/, '')
      .replace(/\?$/, '')
      .trim();
    const normalized = normalize(guess);
    return aliases.some((alias) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(alias)) return input === alias;
      if (/^\d[\d,.]*$/.test(alias)) return input === alias;
      if (/\d/.test(alias) && /[+−-]\s*\d/.test(input)) return false;
      return normalized === normalize(alias);
    });
  }
  function shuffle(items, rng) {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  function lengths(pack) {
    return pack.custom || pack.daily ? [count] : [3, count, 10].filter(n => n <= pack.clues.length);
  }
  function order(rng = Math.random, size = count) {
    return shuffle(
      Array.from({ length: size }, (_, i) => i),
      rng,
    );
  }
  function finalize(guess, clue, opponent) {
    if (!String(guess).trim()) throw Error('Enter an answer first.');
    if (guess.length > 120) throw Error('Use no more than 120 characters.');
    return {
      guess: guess.trim(),
      player: correct(guess, clue[4]) ? points : 0,
      computer: opponent.answer && correct(opponent.answer, clue[4]) ? points : 0,
      opponent,
    };
  }
  function totals(rounds) {
    return rounds.reduce(
      (acc, r) => ({ player: acc.player + r.player, computer: acc.computer + r.computer }),
      { player: 0, computer: 0 },
    );
  }
  function archive(state) {
    if (state.rounds.length !== (state.size ?? count)) throw Error('Finish the game before saving its results.');
    return {
      format: 'treydmark-trivia-browser-results@1',
      difficulty: state.pack,
      rounds: state.rounds,
      totals: totals(state.rounds),
    };
  }
  const validGame = (game, packs) =>
    !!game &&
    typeof game.pack === 'string' &&
    Object.hasOwn(packs, game.pack) &&
    Array.isArray(game.order) &&
    game.order.length === (game.size === undefined ? count : game.size) &&
    lengths(packs[game.pack]).includes(game.order.length) &&
    new Set(game.order).size === game.order.length &&
    game.order.every((i) => Number.isInteger(i) && i >= 0 && i < packs[game.pack].clues.length) &&
    Array.isArray(game.rounds) &&
    Number.isInteger(game.index) &&
    game.index >= 0 &&
    game.index < game.order.length &&
    game.rounds.length >= game.index &&
    game.rounds.length <= game.index + 1 &&
    game.rounds.every(
      (r) =>
        r &&
        typeof r.guess === 'string' &&
        r.guess.length <= 120 &&
        [0, points].includes(r.player) &&
        [0, points].includes(r.computer) &&
        r.opponent &&
        (r.opponent.answer === null || typeof r.opponent.answer === 'string') &&
        (r.opponent.evidence === null || typeof r.opponent.evidence === 'string'),
    );
  return { points, count, normalize, correct, lengths, order, finalize, totals, archive, validGame };
})();
