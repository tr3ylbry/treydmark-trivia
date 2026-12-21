const IndexSearch = (() => {
  'use strict';
  const stop = new Set(
    'an a and any are as at be by can does for from had has have how i in is it its lies name of on one or so that the their there this to was were what where which with who whose you world nasa planet planets'.split(
      ' ',
    ),
  );
  const fold = (str) => String(str).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const tokens = (str) => [
    ...new Set(
      (fold(str).match(/[a-z0-9]+/g) || [])
        .filter((t) => t.length > 2 && !stop.has(t))
        .map((t) => t.replace(/(?:s\b)/, '')),
    ),
  ];
  const modes = Object.freeze({
    quick: { label: 'Quick', limit: 2, description: 'First two distinct keywords. No hint.' },
    focused: { label: 'Focused', limit: 4, description: 'First four distinct keywords. No hint.' },
    full: { label: 'Full', limit: Infinity, description: 'All keywords and the hint, even when closed.' },
  });
  function validMode(mode) {
    return typeof mode === 'string' && Object.hasOwn(modes, mode);
  }

  // Opponent receives the public question/hint and an independent passage index.
  // Document headings supply candidate answers; grading keys are not searched.
  function search(prompt, hint, corpus, mode = 'full') {
    if (!validMode(mode)) throw Error('Unknown Index mode.');
    const query = tokens(prompt).slice(0, modes[mode].limit);
    const cue = mode === 'full' ? tokens(hint) : [];
    const docs = corpus.map((d) => ({ d, terms: tokens(d[2]) }));
    const weight = (term) =>
      1 + Math.log((docs.length + 1) / (1 + docs.filter((x) => x.terms.includes(term)).length));
    const ranked = docs
      .map(({ d, terms }) => ({
        d,
        score:
          query.reduce((s, t) => s + (terms.includes(t) ? weight(t) : 0), 0) +
          cue.reduce((s, t) => s + (terms.includes(t) ? 0.35 * weight(t) : 0), 0),
      }))
      .sort((a, b) => b.score - a.score || a.d[0].localeCompare(b.d[0]));
    const [top, runner] = ranked;
    const reason = !top || top.score < 3 ? 'weak' :
      runner && top.score - runner.score < 0.6 ? 'close' : 'picked';
    const pick = reason === 'picked'
      ? { answer: top.d[1], evidence: top.d[0] }
      : { answer: null, evidence: null };
    return { ranked, reason, pick };
  }

  function retrieve(prompt, hint, corpus, mode) {
    const { pick, reason } = search(prompt, hint, corpus, mode);
    return { ...pick, reason };
  }

  return { modes, validMode, retrieve, search };
})();
