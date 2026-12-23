const IndexSearch = (() => {
  'use strict';
  const stop = new Set(
    'an a and any are as at be by can does for from had has have how i in is it its lies name of on one or so that the their there this to was were what where which with who whose you world nasa planet planets'.split(
      ' ',
    ),
  );
  const fold = (str) => String(str).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const legacyTokens = (str) => [
    ...new Set(
      (fold(str).match(/[a-z0-9]+/g) || [])
        .filter((t) => t.length > 2 && !stop.has(t))
        .map((t) => t.replace(/(?:s\b)/, '')),
    ),
  ];
  // Global vocabulary only. These are search equivalents, not grading aliases.
  const variants = new Map([
    ['centre', 'center'], ['theatre', 'theater'], ['colour', 'color'],
    ['aluminium', 'aluminum'], ['sulphur', 'sulfur'], ['kilometre', 'kilometer'],
    ['movie', 'film'], ['movies', 'film'], ['tv', 'television'],
    ['authored', 'wrote'], ['written', 'wrote'], ['orbiting', 'orbit'], ['orbited', 'orbit'],
  ]);
  function sequence(str) {
    return (fold(str).match(/[a-z0-9]+/g) || [])
      .filter(t => (t.length > 2 || variants.has(t)) && !stop.has(t))
      .map(t => {
        const root = t.length > 3 && !/(ss|us|is)$/.test(t) ? t.replace(/s$/, '') : t;
        return variants.get(root) ?? root;
      });
  }
  const tokens = (str, policy = 1) =>
    policy === 3 ? [...new Set(sequence(str))] : legacyTokens(str);
  const version = 3;
  const pairBonus = 1;
  const pairs = terms => new Set(terms.slice(1).map((t, i) => terms[i] + ' ' + t));
  const minimum = 3, margin = 0.6, hintWeight = 0.35;
  const modes = Object.freeze({
    quick: { label: 'Quick', description: 'First two matches among the first three keywords. No hint.' },
    focused: { label: 'Focused', description: 'Two rarest matching keywords from the whole clue. No hint.' },
    full: { label: 'Full', description: 'All keywords and the hint, even when closed.' },
  });
  function validMode(mode) {
    return typeof mode === 'string' && Object.hasOwn(modes, mode);
  }

  // Opponent receives the public question/hint and an independent passage index.
  // Document headings supply candidate answers; grading keys are not searched.
  function search(prompt, hint, corpus, mode = 'full', policy = 1) {
    if (!validMode(mode)) throw Error('Unknown Index mode.');
    if (policy !== 1 && policy !== 2 && policy !== version) throw Error('Unknown Index policy.');
    const modern = policy === 3;
    const words = tokens(prompt, policy);
    const cue = mode === 'full' ? tokens(hint, policy) : [];
    const docs = corpus.map(d => {
      const terms = modern ? sequence(d[2]) : legacyTokens(d[2]);
      return { d, terms: new Set(terms), pairs: modern ? pairs(terms) : null };
    });
    const frequency = new Map();
    for (const { terms } of docs)
      for (const term of terms) frequency.set(term, (frequency.get(term) ?? 0) + 1);
    // Normalize IDF so a unique term in a larger collection carries no
    // more weight than it did in a 16-note collection.
    const scale = modern && docs.length > 16 ? Math.log(17 / 2) / Math.log((docs.length + 1) / 2) : 1;
    const weight = term => 1 + scale * Math.log((docs.length + 1) / (1 + (frequency.get(term) ?? 0)));
    let query = words;
    if (mode !== 'full') {
      if (policy === 1) query = words.slice(0, mode === 'quick' ? 2 : 4);
      else if (mode === 'quick')
        query = words.slice(0, 3).filter(word => frequency.has(word)).slice(0, 2);
      else {
        const rare = words.filter(word => frequency.has(word))
          .sort((a, b) => frequency.get(a) - frequency.get(b));
        query = rare.slice(0, 2);
        if (modern) {
          // Prefer two terms occurring together over unrelated rare hits.
          let best = 0;
          for (const doc of docs) {
            const pair = rare.filter(t => doc.terms.has(t)).slice(0, 2);
            if (pair.length !== 2) continue;
            const strength = weight(pair[0]) + weight(pair[1]);
            const earlier = rare.indexOf(pair[0]) - rare.indexOf(query[0]) ||
              rare.indexOf(pair[1]) - rare.indexOf(query[1]);
            if (strength > best || (strength === best && earlier < 0)) {
              best = strength;
              query = pair;
            }
          }
        }
      }
    }
    const phraseTerms = mode === 'quick' ? words.slice(0, 3) : sequence(prompt);
    const ordered = modern ? [...pairs(phraseTerms)].filter(pair =>
      pair.split(' ').every(t => query.includes(t))) : [];
    const ranked = docs
      .map(({ d, terms, pairs }) => {
        const matches = query.filter(t => terms.has(t));
        const hints = cue.filter(t => terms.has(t));
        const adjacent = ordered.filter(pair => pairs.has(pair));
        const score = adjacent.length * pairBonus + matches.reduce((s, t) => s + weight(t), 0) +
          hints.reduce((s, t) => s + hintWeight * weight(t), 0);
        return { d, matches, hints, score, adjacent };
      })
      .sort((a, b) => b.score - a.score || a.d[0].localeCompare(b.d[0]));
    const [top, runner] = ranked;
    const reason = !top || top.score < minimum ? 'weak' :
      runner && top.score - runner.score < margin ? 'close' : 'picked';
    const pick = reason === 'picked'
      ? { answer: top.d[1], evidence: top.d[0] }
      : { answer: null, evidence: null };
    return { ranked, reason, pick, query, cue };
  }

  function retrieve(prompt, hint, corpus, mode, policy) {
    const { pick, reason } = search(prompt, hint, corpus, mode, policy);
    return { ...pick, reason };
  }

  // Reconstruct only from the public inputs. Never explain a different decision as the saved one.
  function explain(prompt, hint, corpus, mode, policy, recorded) {
    const result = search(prompt, hint, corpus, mode, policy);
    if (recorded.answer !== result.pick.answer || recorded.evidence !== result.pick.evidence ||
        (recorded.reason !== undefined && recorded.reason !== result.reason)) return null;
    const alternatives = Object.keys(modes).filter(key => key !== mode).map(key => ({
      mode: key, ...retrieve(prompt, hint, corpus, key, policy),
    }));
    return { ...result, mode, policy, alternatives, count: corpus.length };
  }

  return { version, pairBonus, minimum, margin, hintWeight, modes, validMode, retrieve, search, tokens, explain };
})();
