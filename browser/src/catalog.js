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
    'elements-v1': Elements,
    'missions-v1': Missions,
    'history-v1': USHistory,
    'geography-v1': Geography,
    'pop-v1': PopCulture,
    'music-v1': MusicArtists,
    'television-v1': Television,
    'world-v1': WorldHistory,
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
  // Five distinct topics a day, all sixty clues in twelve days.
  const expanded = [...pools, Elements.clues, Missions.clues];
  const interleave = groups => groups[0].flatMap((_, i) => groups.map(pool => replaceEuropa(pool[i])));
  const six = interleave(expanded);
  const previous = [...expanded, USHistory.clues, Geography.clues, PopCulture.clues];
  const nine = interleave(previous);
  const current = interleave([...previous, MusicArtists.clues, Television.clues, WorldHistory.clues]);
  // Reuse the original clue objects and the same search corpus. Never append
  // in place: old receipts must keep their original position limits.
  const extended = {};
  for (const [key, extra] of Object.entries(MoreClues)) {
    const original = sets[key.replace(/-v2$/, '-v1')];
    extended[key] = { ...original, clues: [...original.clues, ...extra] };
  }
  const latest = [...current, ...interleave(Object.values(MoreClues))];
  const packs = {
    ...extended,
    'mix-v6': { label: 'Mixed Topics', clues: latest },
    'daily-v6': { label: 'Daily Five', clues: latest, daily: true },
    'mix-v5': { label: 'Mixed Topics', clues: current },
    'daily-v5': { label: 'Daily Five', clues: current, daily: true },
    'mix-v4': { label: 'Mixed Topics', clues: nine },
    'daily-v4': { label: 'Daily Five', clues: nine, daily: true },
    'mix-v3': { label: 'Mixed Topics', clues: six },
    'daily-v3': { label: 'Daily Five', clues: six, daily: true },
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

  for (const [key, extra] of Object.entries(MoreClues))
    for (const clue of extra) owners.set(clue, extended[key]);
  owners.set(updated, standard);

  // Keep the original subject and corpus objects for saved v1/v2 matches.
  const expandedSources = new Map();
  const byCorpus = new Map();
  for (const [key, set] of Object.entries(sets)) {
    if (byCorpus.has(set.corpus)) continue;
    const topic = set.corpus === Content.corpus ? 'solar' : key.split('-')[0];
    const additions = Library[topic].map(([page, revision, title, note]) => [
      'wiki-' + page, title.replace(/ \([^()]+\)$/, ''), note,
      'https://en.wikipedia.org/w/index.php?oldid=' + revision, page, title,
    ]);
    byCorpus.set(set.corpus, [...set.corpus, ...additions]);
  }
  for (const source of new Set(owners.values()))
    expandedSources.set(source, { ...source, corpus: byCorpus.get(source.corpus) });

  function scope(pack, position, version = 1) {
    if (pack.custom) return pack;
    const original = owners.get(pack.clues[position]);
    return version === 3 ? expandedSources.get(original) : original;
  }
  function dailyOrder(date, pack = packs['daily-v2']) {
    const day = Date.parse(date + 'T00:00:00Z') / 86400000;
    if (!Number.isInteger(day) || new Date(day * 86400000).toISOString().slice(0, 10) !== date)
      throw Error('Invalid challenge date.');
    const days = pack.clues.length / Trivia.count;
    const offset = ((day % days + days) % days) * Trivia.count;
    return Array.from({ length: Trivia.count }, (_, i) => offset + i);
  }
  // Rank by last use, preserving the shuffle within a recency tier.
  // Mixed and daily draws share the same clue objects with single topics.
  function recency(history) {
    const last = new Map();
    for (const [age, entry] of history.entries()) {
      const previous = packs[entry.pack];
      if (!previous) continue;
      for (const i of entry.order) {
        const clue = previous.clues[i] === updated ? europa : previous.clues[i];
        if (!last.has(clue)) last.set(clue, age);
      }
    }
    return clue => last.get(clue === updated ? europa : clue) ?? history.length;
  }
  function freshCount(pack, history) {
    const age = recency(history);
    return pack.clues.filter(q => age(q) === history.length).length;
  }
  function draw(pack, length, history, rng = Math.random) {
    if (!Trivia.lengths(pack).includes(length) || pack.daily || pack.custom)
      throw Error('Unavailable match length.');
    const recent = recency(history);
    const age = i => recent(pack.clues[i]);
    return Trivia.order(rng, pack.clues.length).sort((a, b) => age(b) - age(a)).slice(0, length);
  }
  return { packs, sets, scope, draw, freshCount, dailyOrder };
})();
