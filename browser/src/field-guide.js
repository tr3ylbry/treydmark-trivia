// Field Guide templates take display data only. Game transitions stay in player.js.
const Guide = (() => {
  'use strict';
  const { icon } = Art;
  const esc = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  // Keep the portable file and independent site free of host-specific links.
  function labsReturn(url) {
    if (!url?.pathname.startsWith('/labs/trivia/')) return '';
    if (['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) &&
        ['http:', 'https:'].includes(url.protocol)) return '/labs#trivia-title';
    return url.protocol === 'https:' ? 'https://www.treydmarktech.com/labs#trivia-title' : '';
  }
  const labs = labsReturn(globalThis.location);
  const wordmark = '<span class="word">Treydmark <em>Trivia.</em></span>';
  const signature = `<span class="signature">
<svg viewBox="0 0 36 32" width="35" height="32" aria-hidden="true" fill="currentColor"><path d="M1 3h34l-4 7H5ZM7 13h9v16h-2ZM19 13h10l-10 17Z"/></svg><span>Treydmark <b>/</b> Labs</span></span>`;

  const topics = [
    { key: 'standard-v2', group: 'Science', label: 'Solar System', symbol: 'shards' },
    { key: 'wildlife-v1', group: 'Science', symbol: 'paw' },
    { key: 'landmarks-v1', group: 'Places & history', symbol: 'shards' },
    { key: 'orchestra-v1', group: 'Arts & culture', symbol: 'shards' },
    { key: 'elements-v2', group: 'Science', symbol: 'shards' },
    { key: 'missions-v2', group: 'Science', symbol: 'shards' },
    { key: 'history-v2', group: 'Places & history', symbol: 'shards', detail: 'Documents' },
    { key: 'geography-v2', group: 'Places & history', symbol: 'shards', detail: 'Countries' },
    { key: 'pop-v2', group: 'Arts & culture', symbol: 'shards', detail: 'Movies' },
    { key: 'music-v2', group: 'Arts & culture', symbol: 'shards', detail: 'Artists' },
    { key: 'television-v2', group: 'Arts & culture', symbol: 'shards', detail: 'Series' },
    { key: 'world-v2', group: 'Places & history', symbol: 'shards', detail: 'Leaders' },
    { key: 'mix-v6', symbol: 'index' },
    { key: 'wiki', label: 'Custom Topic', symbol: 'link' },
  ];
  const solar = (key) => key === 'standard' || key === 'standard-v2' || key === 'warmup';
  function topicIndex(key) {
    if (solar(key)) return 0;
    if (key.startsWith('daily-') || key.startsWith('mix-')) key = 'mix-v6';
    if (key.startsWith('wiki-')) key = 'wiki';
    return topics.findIndex((t) => theme(t.key) === theme(key));
  }
  function theme(key) {
    if (solar(key)) return 'solar';
    return key.startsWith('wiki-') ? 'wiki' : key.split('-')[0];
  }
  function record(stats, streak, earned, count) {
    const tally = (n, label) => n + ' ' + label + (n === 1 ? '' : 's');
    return `<p class="note">${count === 1 ? 'One completed game.' : `Last ${count} games, including replays.`}</p>
      <div class="record">
        <div><span>Correct</span><strong>${stats.correct} / ${stats.played}</strong></div>
        <div><span>Perfect games</span><strong>${stats.perfect}</strong></div>
        <div><span>Wins vs. Index</span><strong>${stats.wins}</strong></div>
      </div>
      <p class="note">Against the Index: ${tally(stats.wins, 'win')} · ${tally(stats.ties, 'tie')} · ${stats.losses} ${stats.losses === 1 ? 'loss' : 'losses'}</p>
      <p class="days">${icon('flame', 17)} Daily Five streak in this history: ${tally(streak, 'day')} (UTC)</p>
      ${earned.length ? `<div class="badges" role="group" aria-label="Milestones in this history">${earned.map((b) => `<span>${icon('shards', 15)} ${esc(b)}</span>`).join('')}</div>` : ''}
      <h2 class="recent">Recent games</h2>`;
  }
  function header(mode) {
    const home = mode === 'lobby';
    const back = mode === 'question' || mode === 'result' ? 'Exit match' : 'Home';
    return `<div class="wrap">
      ${
        home
          ? (labs ? `<a class="labs-link" href="${labs}" aria-label="Back to Treydmark Labs">${signature}</a>` : signature)
          : `<button class="exit" id="home" aria-label="${back}">${icon('back', 18)}<span>${back}</span></button>
        <div class="small-word">${wordmark}</div>`
      }
      <nav aria-label="Game">
      ${home ? `<button id="history" aria-label="History">${icon('clock', 19)}<span>History</span></button>` : ''}
      <button id="help" aria-label="How to play" aria-haspopup="dialog">${icon('info', 19)}<span>How to play</span></button>
      </nav></div>`;
  }
  function home(streak, resume, history) {
    const packs = Catalog.packs;
    const count = packs['mix-v6'].clues.length;
    return `<div class="intro"><h1 id="view-title" tabindex="-1">${wordmark}</h1><p>You vs. <strong>the Index.</strong></p></div>
    ${resume ? `<button id="resume" class="resume">${icon('replay')} Resume ${esc(resume)} ${icon('arrow')}</button>` : ''}
    <section class="feature">
      ${Art.landscape()}
      <div class="feature-copy">
        <div class="micro">${icon('calendar', 16)} Daily challenge</div>
        <h2>Daily Five</h2>
        <p>Five clues from five different topics.</p>
        <button class="primary" data-pack="daily-v6">Play Daily Five ${icon('arrow', 19)}</button>
      </div>
      ${streak ? `<div class="streak">${icon('flame', 17)} ${streak}-day streak</div>` : ''}
    </section>
    <div class="topics-title"><h2>Choose a topic</h2><span class="pool">${count} curated clues</span></div>
    <div class="filters" role="group" aria-label="Filter curated topics">
      ${['All', ...new Set(topics.map(t => t.group).filter(Boolean))]
        .map(group => `<button data-group="${esc(group)}" aria-pressed="${group === 'All'}">${esc(group)}</button>`).join('')}
    </div>
    <span class="sr" role="status" id="filter-count"></span>
    ${history.length ? '<p class="note availability">Fresh clues are outside your last ten finishes.</p>' : ''}
    <div class="topics">${topics
      .map(({ key, label, detail, group }, i) => {
        const custom = key === 'wiki';
        const size = solar(key)
          ? packs['standard-v2'].clues.length + packs.warmup.clues.length
          : packs[key]?.clues.length;
        const fresh = custom ? 0 : Catalog.freshCount(packs[key], history) +
          (solar(key) ? Catalog.freshCount(packs.warmup, history) : 0);
        const countLabel = history.length ? fresh + '/' + size + ' fresh' : size + ' clues';
        return `<button class="topic t${i}" data-subject="${esc(group)}" ${custom ? 'id="topic"' : 'data-pack="' + key + '"'}>
        ${Art.topic(i)}
        <span class="topic-text"><strong>${esc(label ?? packs[key].label)}</strong><small>${custom ? 'Wikipedia · Solo' : (detail ? detail + ' · ' : '') + countLabel}</small></span>
        <span class="turn">${icon(custom ? 'link' : 'arrow', 18)}</span>
      </button>`;
      })
      .join('')}</div>`;
  }
  function choices(name, label, choices, value, description = '', disabled = false) {
    return `<fieldset class="picker" id="${name}" ${disabled ? 'disabled' : ''}>
      <legend>${label}</legend><div class="options">${choices
        .map(
          ([key, title, stat]) =>
            `<label><input type="radio" name="${name}" value="${esc(key)}" ${key === value ? 'checked' : ''}
          ${description ? 'aria-describedby="' + description + '"' : ''}><span>${esc(title)}${stat ? '<small>' + esc(stat) + '</small>' : ''}</span></label>`,
        )
        .join('')}</div></fieldset>`;
  }
  function opponents(info, mode, next = false) {
    const modes = Object.entries(IndexSearch.modes).map(([id, policy]) =>
      [id, policy.label, info.correct[id] + '/' + info.size + ' right']);
    const basis = info.played >= Trivia.count
      ? 'Closest non-perfect score to yours: ' + info.right + '/' + info.played + ' across recent distinct clues.'
      : 'Lowest Index score in this pool.';
    return `${choices('opponent', next ? 'Fresh match opponent' : 'Opponent', modes, mode, 'index-help matchup')}
      <p class="note" id="matchup"><strong>Try ${IndexSearch.modes[info.suggested].label}.</strong>
        ${basis} Index scores cover the whole pool, not your draw.</p>
      <p class="note" id="index-help" role="status"></p>`;
  }
  function setup(key, length, indexMode, info) {
    const pack = Catalog.packs[key];
    const i = topicIndex(key);
    const sizes = Trivia.lengths(pack);
    const title = solar(key) ? topics[0].label : pack.label;
    return `<div class="banner t${i}">${pack.daily ? Art.landscape() : Art.topic(i)}
      <div class="micro">Match setup</div><h1 id="view-title" tabindex="-1">${esc(title)}</h1></div>
      ${
        solar(key)
          ? choices(
              'difficulty',
              'Clue pack',
              [
                ['warmup', 'Warm-up'],
                ['standard-v2', 'Standard'],
              ],
              key,
            )
          : ''
      }
      ${choices(
        'length',
        'Match length',
        sizes.map((n) => [n, n + ' clues']),
        length,
        'pack-help',
        pack.daily,
      )}
      <p class="note" id="pack-help">${
        pack.daily
          ? 'Same five clues for everyone, changing at midnight UTC. Repeats every ' + pack.clues.length / Trivia.count + ' days.'
          : pack.clues.length + ' clues in this pool. Less recently played clues come first.'
      }</p>
      ${opponents(info, indexMode)}
      <div class="actions"><button class="primary" id="start">Start match ${icon('arrow')}</button>
      <button class="secondary" id="topics">All topics</button></div>
      <p class="note">100 points per correct answer. No time limit. Free hints.</p>`;
  }
  function scores(rounds, opponent, possible) {
    const { player, computer } = Trivia.totals(rounds);
    return `<div class="scores" role="group" aria-label="Game scores">
      <div class="score"><span class="micro score-label">${icon('user', 18)}You</span><b>${player}</b></div>
      <em>${possible ? 'of' : 'vs.'}</em>
      <div class="score"><span class="micro score-label">${icon(possible ? 'shards' : 'index', 18)}${esc(opponent)}</span><b>${possible || computer}</b></div>
    </div>`;
  }
  function matchLabel(key, label) {
    const symbol = Catalog.packs[key]?.daily ? 'calendar' : topics[topicIndex(key)].symbol;
    return `<span class="match-label">${icon(symbol, 18)}<span>${esc(label)}</span></span>`;
  }
  function progress(state, label) {
    return `<div id="round" class="round kicker"><span>Clue ${state.index + 1} of ${state.order.length}</span> ${matchLabel(state.pack, label)}</div>
      <div class="progress" aria-hidden="true">${state.order
        .map(
          (_, i) =>
            `<i class="${state.rounds[i] ? (state.rounds[i].player ? 'hit' : 'miss') : i === state.index ? 'current' : ''}"></i>`,
        )
        .join('')}</div>`;
  }
  function question(q, solo) {
    return `<p class="quiz" id="prompt">${esc(q[1])}</p>
      <details class="hint"><summary>${icon('bulb', 17)}<span>Show hint</span>${icon('down', 15)}</summary><p>${esc(q[2])}</p></details>
      <form id="guess-form" novalidate><label for="guess">Your answer</label>
      <div class="answer-row"><input id="guess" placeholder="Type your answer…" maxlength="120" autocomplete="off" spellcheck="false" required aria-describedby="prompt guess-error">
      <button class="primary" type="submit">Lock in answer ${icon('arrow', 18)}</button></div>
      <p id="guess-error" role="alert" class="error"></p></form>
      ${solo ? '' : `<p class="commit">${icon('lock', 15)} The Index has locked in its answer.</p>`}`;
  }
  function highlight(text, terms, policy) {
    return text.split(/([\p{L}\p{M}0-9]+)/u).map(part =>
      IndexSearch.tokens(part, policy).some(word => terms.includes(word))
        ? '<mark><span class="sr">Keyword: </span>' + esc(part) + '</mark>' : esc(part)).join('');
  }

  function wikiCredit(d) {
    return `<p class="note"><a href="${esc(d[3])}" target="_blank" rel="noopener noreferrer">${esc(d[5])}</a> ·
      <a href="${esc(Wiki.authorsUrl(d[4]))}" target="_blank" rel="noopener noreferrer">Wikipedia contributors</a> ·
      shortened, parentheticals removed · <a href="${Wiki.licenseUrl}" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></p>`;
  }

  function insideIndex(trace, prompt, hint) {
    const heading = '<details class="inside-index"><summary>Inside the Index</summary>';
    if (!trace) return heading + '<p>Search details unavailable for this saved answer.</p></details>';
    const { mode, policy, ranked, query, cue, reason, alternatives, count } = trace;
    const { minimum, margin, modes, hintWeight } = IndexSearch;
    const top = ranked[0];
    const lead = top && ranked[1] ? top.score - ranked[1].score : null;
    const num = n => n.toFixed(2);
    const decision = reason === 'weak'
      ? `Passed. The best score was ${num(top?.score ?? 0)}, below ${num(minimum)}.`
      : reason === 'close'
        ? `Passed. The two best notes were only ${num(lead)} apart. A lead of ${num(margin)} is required.`
        : `Picked ${esc(top.d[1])} with ${num(top.score)}${lead === null ? '' : ', ahead by ' + num(lead)}.`;
    const rule = policy === 1 && mode !== 'full'
      ? 'Original rules: first ' + (mode === 'quick' ? 'two' : 'four') + ' keywords. No hint.'
      : modes[mode].description;
    const phrases = policy === 3 && mode === 'full';
    const tokenizer = phrases ? 3 : 1;
    const candidates = ranked.filter(row => row.score > 0).slice(0, 3);
    const rows = candidates.map(({ d, score, matches, hints, adjacent }, i) =>
      `<div class="index-rank">
        <b>${i + 1}. ${esc(d[1])}</b><span>${num(score)}</span>
        <p>${highlight(d[2], [...matches, ...hints], tokenizer)}</p>
        ${adjacent?.length ? '<p>Ordered pairs: ' + esc(adjacent.join(', ')) + '</p>' : ''}
        ${d[4] ? wikiCredit(d) : ''}
      </div>`).join('');
    const compare = alternatives.map(other =>
      `<div><b>${modes[other.mode].label}</b> ${esc(other.answer ??
        (other.reason === 'weak' ? 'Pass: weak evidence' : 'Pass: close scores'))}</div>`).join('');
    return heading + `<div class="index-card">
      <div class="micro">${modes[mode].label} Index · ${count} notes</div>
      <p class="index-call">${decision}</p>
      <p>${rule} ${query.length ? 'Underlined words show the search.' : 'No clue words matched within this budget.'}</p>
      <blockquote>${highlight(prompt, query, tokenizer)}</blockquote>
      ${mode === 'full' ? '<p>Hint: ' + highlight(hint, cue, tokenizer) + '</p>' : ''}
      <div class="micro">Top matches</div>
      ${rows || '<p>No note matched any search word.</p>'}
      <p>Rarer words weigh more. Scores are search weights, not probabilities or points.
        ${mode === 'full' ? 'Hint matches count at ' + hintWeight * 100 + '% weight.' : ''}
        ${phrases ? 'Full matches word variants and adds ' + IndexSearch.pairBonus + ' per distinct adjacent keyword pair in clue order.' : ''}
        Minimum ${num(minimum)} · Required lead ${num(margin)}.</p>
      <div class="micro">Other modes · Not scored</div>
      <div class="index-compare">${compare}</div>
    </div></details>`;
  }

  function reviewRow(round, i, q, detail) {
    return `<li class="row ${round.player ? 'correct' : 'incorrect'}"><details>
      <summary>
        <span class="outcome">${icon(round.player ? 'check' : 'x', 16)}<span class="sr">Clue ${i + 1}: ${round.player ? 'Correct' : 'Missed'}</span></span>
        <strong>${esc(q[0])}</strong><span class="reply">${esc(round.guess)}</span>
        <span class="points">${round.player ? '+' + round.player : '0'}</span>${icon('down', 16)}
      </summary>
      <div class="expanded"><p>${esc(q[1])}</p>${detail}</div>
      </details></li>`;
  }
  function summary(state, solo, label, scoreboard, missed, review, next, info) {
    const fresh = next?.length;
    const total = Trivia.totals(state.rounds);
    const win = !solo && total.player > total.computer;
    const title = solo
      ? 'Topic quiz <em>complete.</em>'
      : win
        ? 'You beat <em>the Index.</em>'
        : total.player === total.computer
          ? 'It’s a <em>tie.</em>'
          : 'The Index <em>wins.</em>';
    const correct = state.rounds.filter((r) => r.player).length;
    return `<div class="result-hero">
      ${win || (solo && correct === state.order.length) ? Art.cup : Art.topic(topicIndex(state.pack))}
      <div class="micro">Match complete</div>
      <h1 id="view-title" tabindex="-1" aria-describedby="totals">${title}</h1>
      <div class="kicker">${matchLabel(state.pack, label)}</div>
      <div id="totals">${scoreboard}</div>
    </div>
    ${next ? `<div class="next-match">
      ${fresh && info ? opponents(info, state.indexMode ?? 'full', true) : ''}
      <p class="note">${next.remaining} fresh ${next.remaining === 1 ? 'clue' : 'clues'} left in this pool.
        ${fresh ? 'Replay keeps the original opponent.' : 'Not enough for a fresh match.'}</p>
    </div>` : ''}
    <div class="result-actions">
      ${fresh ? '<button class="primary" id="fresh">Fresh match · ' + fresh + ' clues ' + icon('arrow', 17) + '</button>' : ''}
      <button class="${fresh ? 'secondary' : 'primary'}" id="again">${icon('replay', 18)} ${fresh ? 'Replay set' : 'Play again'}</button>
      <button class="secondary" id="change">${solo ? 'Change topic' : 'New topic'} ${icon('arrow', 17)}</button>
    </div>
    <section class="review-panel">
      <div class="review-title"><h2>Match review <small>${correct}/${state.order.length} correct</small></h2>
      <label><input type="checkbox" id="missed" ${missed ? 'checked' : ''}><span class="switch"></span> Missed only</label></div>
      <div id="review">${review}</div>
    </section>
    <button class="download" id="download">${icon('save', 17)} Download results</button>
    ${labs ? `<a class="labs-link" href="${labs}">Back to Labs</a>` : ''}`;
  }
  return {
    esc,
    theme,
    record,
    header,
    home,
    setup,
    choices,
    progress,
    scores,
    question,
    reviewRow,
    wikiCredit,
    insideIndex,
    summary,
    solar,
    topicIndex,
  };
})();
