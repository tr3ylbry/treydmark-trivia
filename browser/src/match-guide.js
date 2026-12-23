// Whole-pool correct counts (Index v3), checked against every curated prompt
// in tests. Match setup never searches the upcoming draw or reads its answers.
const MatchGuide = (() => {
  'use strict';
  const profiles = {
    warmup: [2, 3, 5],
    'standard-v2': [2, 4, 5],
    'landmarks-v1': [10, 8, 10],
    'wildlife-v1': [4, 6, 10],
    'orchestra-v1': [6, 8, 10],
    'elements-v2': [8, 12, 15],
    'missions-v2': [3, 9, 15],
    'history-v2': [6, 9, 15],
    'geography-v2': [6, 13, 15],
    'pop-v2': [7, 9, 15],
    'music-v2': [7, 8, 15],
    'television-v2': [5, 12, 15],
    'world-v2': [9, 12, 15],
    'mix-v6': [75, 113, 160],
    'daily-v6': [75, 113, 160],
  };

  function profile(key, history) {
    if (!Object.hasOwn(profiles, key)) return null;
    const [quick, focused, full] = profiles[key];
    const correct = { quick, focused, full };
    const size = Catalog.packs[key].clues.length;
    // Most recent result per distinct position, same pack only. A rematch
    // updates that result without inflating the number of questions played.
    const latest = new Map();
    for (const game of history) {
      if (game.pack !== key) continue;
      game.rounds.forEach((round, i) => {
        const id = game.order[i];
        if (!latest.has(id)) latest.set(id, round.player === Trivia.points);
      });
    }
    const played = latest.size;
    const right = [...latest.values()].filter(Boolean).length;
    // Compare fractions by cross multiplication so exact ties stay ties.
    const options = Object.keys(correct).filter(mode => correct[mode] < size);
    const distance = mode => played < Trivia.count ? correct[mode]
      : Math.abs(correct[mode] * played - right * size);
    options.sort((a, b) => distance(a) - distance(b) || correct[a] - correct[b]);
    return { correct, size, played, right, suggested: options[0] };
  }

  function next(entry, history) {
    const pack = Catalog.packs[entry.pack];
    if (!pack || pack.daily || pack.custom) return null;
    const remaining = Catalog.freshCount(pack, history);
    const length = Math.max(0, ...Trivia.lengths(pack)
      .filter(n => n <= remaining && n <= entry.order.length));
    return { remaining, length };
  }
  return { profile, next };
})();
