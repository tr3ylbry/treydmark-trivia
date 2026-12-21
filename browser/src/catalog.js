// Stable keys and clue positions are part of local saves. Append new packs;
// use a new ID for changes that would reinterpret an existing order.
const Catalog = (() => {
  'use strict';
  const solar = (pack) => ({
    ...pack, label: 'Solar System · ' + pack.label, corpus: Content.corpus, credit: 'NASA',
  });
  const sets = {
    warmup: solar(Content.packs.warmup),
    standard: solar(Content.packs.standard),
    'landmarks-v1': Landmarks,
    'wildlife-v1': Wildlife,
    'orchestra-v1': Orchestra,
  };
  // Interleave four ten-clue pools. Every block of five spans all four topics.
  const pools = [
    [...sets.warmup.clues, ...sets.standard.clues],
    Landmarks.clues, Wildlife.clues, Orchestra.clues,
  ];
  const mixed = pools[0].flatMap((_, i) => pools.map(pool => pool[i]));
  // Only new draws use the disambiguated Europa prompt. Keep the original
  // objects for old saves, including mixed receipts and their exact replays.
  const europa = sets.standard.clues[0];
  const updated = [...europa];
  updated[1] = 'Which icy moon of Jupiter, the smallest of its four Galilean moons, likely has a salty ocean beneath its frozen crust?';
  const replaceEuropa = clue => clue === europa ? updated : clue;
  const standard = { ...sets.standard, clues: sets.standard.clues.map(replaceEuropa) };
  const revised = mixed.map(replaceEuropa);
  const packs = {
    'standard-v2': standard,
    'mix-v2': { label: 'Mixed Topics', clues: revised },
    'daily-v2': { label: 'Daily Five', clues: revised, daily: true },
    ...sets,
    'mix-v1': { label: 'Mixed Topics', clues: mixed },
    'daily-v1': { label: 'Daily Five', clues: mixed, daily: true },
  };
  const owners = new Map();
  for (const set of Object.values(sets))
    for (const clue of set.clues) owners.set(clue, set);

  owners.set(updated, standard);

  function scope(pack, position) {
    return pack.custom ? pack : owners.get(pack.clues[position]);
  }
  function dailyOrder(date) {
    const day = Date.parse(date + 'T00:00:00Z') / 86400000;
    if (!Number.isInteger(day) || new Date(day * 86400000).toISOString().slice(0, 10) !== date)
      throw Error('Invalid challenge date.');
    const offset = ((day % 8 + 8) % 8) * 5;
    return Array.from({ length: 5 }, (_, i) => offset + i);
  }
  // Rank by last use, preserving the shuffle within a recency tier.
  // Mixed and daily draws share the same clue objects with single topics.
  function draw(pack, length, history, rng = Math.random) {
    if (!Trivia.lengths(pack).includes(length) || pack.daily || pack.custom)
      throw Error('Unavailable match length.');
    const last = new Map();
    for (const [age, entry] of history.entries()) {
      const previous = packs[entry.pack];
      if (!previous) continue;
      for (const i of entry.order) {
        const clue = previous.clues[i] === updated ? europa : previous.clues[i];
        if (!last.has(clue)) last.set(clue, age);
      }
    }
    const age = i => last.get(pack.clues[i] === updated ? europa : pack.clues[i]) ?? history.length;
    return Trivia.order(rng, pack.clues.length).sort((a, b) => age(b) - age(a)).slice(0, length);
  }
  return { packs, sets, scope, draw, dailyOrder };
})();
