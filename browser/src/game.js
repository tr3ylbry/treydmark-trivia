// Persisted state is plain preview-compatible data. Recompute the deterministic
// commitment when reopening a question; scored rounds retain the recorded pick.
const Game = (() => {
  'use strict';
  function create(pack, indexMode, order = Trivia.order()) {
    if (indexMode !== undefined && !IndexSearch.validMode(indexMode))
      throw Error('Unknown Index mode.');
    const state = { pack, order: [...order], index: 0, rounds: [] };
    if (order.length !== Trivia.count) state.size = order.length;
    if (indexMode !== undefined) state.indexMode = indexMode;
    return state;
  }
  function match(key, indexMode, length, history, date = new Date().toISOString().slice(0, 10)) {
    if (!Object.hasOwn(Catalog.packs, key)) throw Error('Unknown match.');
    if (!IndexSearch.validMode(indexMode)) throw Error('Unknown Index mode.');
    const pack = Catalog.packs[key];
    if (!Trivia.lengths(pack).includes(length)) throw Error('Unavailable match length.');
    const order = pack.daily ? Catalog.dailyOrder(date, pack) : Catalog.draw(pack, length, history);
    const match = create(key, indexMode, order);
    match.indexVersion = IndexSearch.version;
    if (pack.daily) match.date = date;
    return match;
  }
  function replay(entry) {
    const order = entry.date ? entry.order : Trivia.order(Math.random, entry.order.length)
      .map(i => entry.order[i]);
    const next = create(entry.pack, entry.indexMode, order);
    if (entry.indexVersion !== undefined) next.indexVersion = entry.indexVersion;
    if (entry.date) next.date = entry.date;
    return next;
  }
  // A replay counts as a match, never as another calendar day.
  function dailyStreak(history, now = new Date()) {
    const dates = new Set(history.map(game => game.date).filter(Boolean));
    const cursor = new Date(now);
    const day = () => cursor.toISOString().slice(0, 10);
    const back = () => cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!dates.has(day())) back();
    let streak = 0;
    while (dates.has(day())) {
      streak++;
      back();
    }
    return streak;
  }
  function milestones(history, packs, totals) {
    const topics = new Set();
    for (const game of history) {
      const pack = packs[game.pack];
      if (!pack.custom)
        for (const position of game.order) topics.add(Catalog.scope(pack, position).corpus);
    }
    const earned = [];
    if (totals.wins) earned.push('Beat the Index');
    if (totals.perfect) earned.push('Perfect score');
    if (topics.size >= 12) earned.push('Played all twelve topics');
    else if (topics.size >= 9) earned.push('Played nine topics');
    else if (topics.size >= 6) earned.push('Played six topics');
    else if (topics.size >= 4) earned.push('Played four topics');
    return earned;
  }
  function stats(history, packs) {
    const totals = { correct: 0, played: 0, wins: 0, ties: 0, losses: 0, perfect: 0 };
    for (const game of history) {
      const { player, computer } = Trivia.totals(game.rounds);
      totals.played += game.rounds.length;
      totals.correct += player / Trivia.points;
      if (player === game.rounds.length * Trivia.points) totals.perfect++;
      if (!packs[game.pack].custom)
        totals[player > computer ? 'wins' : player < computer ? 'losses' : 'ties']++;
    }
    return totals;
  }
  function view(state) {
    if (!state) return 'lobby';
    if (state.rounds.length === state.order.length) return 'summary';
    return state.rounds.length > state.index ? 'result' : 'question';
  }
  function commit(custom, question, hint, corpus, indexMode, version) {
    if (custom) return { answer: null, evidence: null };
    return IndexSearch.retrieve(question, hint, corpus, indexMode, version);
  }
  function submit(state, guess, clue, opponent) {
    if (view(state) !== 'question') throw Error('This clue is already scored.');
    state.rounds.push(Trivia.finalize(guess, clue, opponent));
    return view(state);
  }
  function advance(state) {
    if (view(state) !== 'result') throw Error('No next clue.');
    state.index++;
    return view(state);
  }
  function results(state, pack) {
    const snapshot = Trivia.archive(state);
    if (!pack.custom) {
      snapshot.indexMode = state.indexMode ?? 'full';
      if (state.indexVersion !== undefined) snapshot.indexVersion = state.indexVersion;
      snapshot.clueCount = state.order.length;
      snapshot.pack = state.pack;
      if (state.date) snapshot.date = state.date;
    }
    if (pack.custom) {
      const { title, revision, id } = pack.source;
      snapshot.source = {
        article: title,
        url: revision ? Wiki.revisionUrl(revision) : Wiki.pageUrl(id),
        contributors: Wiki.authorsUrl(id),
        attribution: 'Wikipedia contributors; adapted by blanking terms, CC BY-SA 4.0',
        license: Wiki.licenseUrl,
      };
      snapshot.difficulty = pack.level;
      delete snapshot.totals.computer;
    }
    snapshot.rounds = snapshot.rounds.map((r, i) => {
      const clue = pack.clues[state.order[i]];
      const { guess, player, computer, opponent: { answer, evidence, reason } } = r;
      const opponent = { answer, evidence };
      if (['close', 'weak', 'picked'].includes(reason)) opponent.reason = reason;
      const result = { guess, player, computer, opponent, clue: clue[1], correctAnswer: clue[3] };
      if (!pack.custom) {
        const set = Catalog.scope(pack, state.order[i], state.indexVersion);
        const citation = id => {
          const doc = set.corpus.find(d => d[0] === id);
          if (!doc) return null;
          const source = doc[4] ? {
            credit: 'Wikipedia contributors; shortened introduction, parentheticals removed',
            article: doc[5], contributors: Wiki.authorsUrl(doc[4]), license: Wiki.licenseUrl,
          } : { credit: set.credit };
          return { title: doc[1], note: doc[2], url: doc[3], ...source };
        };
        result.topic = set.label;
        result.retrieved = citation(r.opponent.evidence);
        result.support = citation(clue[5]);
      }
      if (pack.custom && clue[7]) result.section = clue[7];
      return result;
    });
    return snapshot;
  }
  return { create, match, replay, stats, dailyStreak, milestones, view, commit, submit, advance, results };
})();
