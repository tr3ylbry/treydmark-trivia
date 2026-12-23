(() => {
  'use strict';
  const box = document.querySelector('#stage');
  const { esc } = Guide;
  const { icon } = Art;
  // Viewing a receipt must never take ownership of a paused match.
  let paused = null;
  const get = (id) => document.getElementById(id);
  const packs = { ...Catalog.packs };
  const progressStore = Progress.open(packs);
  let { state, history } = progressStore;
  let difficulty = state?.pack ?? 'standard-v2',
    mode = Game.view(state);
  let length = state?.order.length ?? Trivia.count;
  let indexMode = state?.indexMode ?? 'quick';
  const indexLabel = (game) => IndexSearch.modes[game.indexMode ?? 'full'].label + ' Index';
  let missed = false,
    committed = null;
  let lookup = null,
    found = [],
    chosen = null,
    topic = '',
    level = 'Medium',
    topicError = '',
    canConfirm = false,
    showChoices = false;
  get('privacy').onclick = (event) => {
    if (!get('note-credits').childElementCount) {
      get('note-credits').innerHTML = Object.values(Library).flat().map(([page, revision, title]) =>
        '<li><a target="_blank" rel="noopener noreferrer" href="' + Wiki.revisionUrl(revision) + '">' +
        esc(title) + '</a> · <a target="_blank" rel="noopener noreferrer" href="' +
        Wiki.authorsUrl(page) + '">History</a></li>').join('');
    }
    event.currentTarget.focus({ preventScroll: true });
    get('about').showModal();
  };
  get('erase').onclick = (event) => {
    event.currentTarget.focus({ preventScroll: true });
    get('clear-error').textContent = '';
    get('confirm-clear').showModal();
  };
  get('confirm-erase').onclick = () => {
    if (!progressStore.clear()) {
      get('clear-error').textContent = 'Could not clear storage. Close this tab and check your browser’s site data settings.';
      return;
    }
    lookup?.abort();
    // Discard in-memory quizzes too, without requiring another page request.
    for (const key of Object.keys(packs)) if (packs[key].custom) delete packs[key];
    state = paused = committed = chosen = lookup = null;
    found = [];
    history = [];
    topic = topicError = '';
    showChoices = canConfirm = missed = false;
    difficulty = 'standard-v2';
    level = 'Medium';
    indexMode = 'quick';
    length = Trivia.count;
    mode = 'lobby';
    get('confirm-clear').close();
    get('about').close();
    render(true);
  };
  function save() {
    progressStore.save(paused ?? state, history);
  }
  const clueAt = (i) => packs[state.pack].clues[state.order[i]];
  const clue = () => clueAt(state.index);
  const pack = () => packs[state?.pack];
  const gameLabel = (entry) => packs[entry.pack].label + (entry.date ? ' · ' + entry.date : '');
  const scope = (i) => Catalog.scope(pack(), state.order[i], state.indexVersion);
  const btn = (label, id, second = false) =>
    '<button type="button" id="' +
    id +
    '"' +
    (second ? ' class="alt"' : '') +
    '>' +
    label +
    '</button>';
  const heading = (str) => '<h1 id="view-title" tabindex="-1">' + str + '</h1>';
  const scores = () =>
    Guide.scores(
      state.rounds,
      pack().custom ? 'Possible' : indexLabel(state),
      pack().custom ? state.order.length * Trivia.points : null,
    );
  function progress() {
    const extra = pack().corpus || pack().custom ? '' : ' · ' + scope(state.index).label;
    return Guide.progress(state, gameLabel(state) + extra);
  }
  const notes = () =>
    progressStore.available
      ? 'Progress and up to ten finished games stay on this device where browser storage is available.'
      : 'Browser storage is unavailable here. Keep this tab open to retain your game.';
  function goHome() {
    lookup?.abort();
    lookup = null;
    if (mode === 'question' || mode === 'result') paused = state;
    state = null;
    mode = 'lobby';
    save();
    render(true);
  }
  function mount(inner, forward) {
    const home = mode === 'lobby';
    const screens = {
      lobby: 'wrap home',
      question: 'play',
      result: 'play reveal',
      summary: 'results',
    };
    const warning = progressStore.available
      ? ''
      : '<p class="notice" role="status">' + notes() + '</p>';
    const mast = get('mast');
    mast.innerHTML = Guide.header(mode);
    get('help').onclick = (event) => {
      // Touch and pointer activation don't always focus the button in WebKit.
      event.currentTarget.focus({ preventScroll: true });
      get('guide').showModal();
    };
    if (!home) get('home').onclick = goHome;
    const theme = state ? Guide.theme(state.pack) : '';
    box.dataset.theme = theme;
    box.innerHTML =
      (theme === 'wildlife' ? Art.jungle() : '') +
      '<section class="' +
      (screens[mode] ?? 'panel') +
      '" aria-labelledby="view-title">' +
      warning +
      inner +
      '</section>';
    if (mode === 'result') get('scored').querySelector('.output').id = 'outcome';
    if (forward) {
      window.scrollTo(0, 0);
      get('view-title').focus({ preventScroll: true });
    }
  }
  function doc(id, label, source) {
    if (pack()?.custom) {
      const d = pack().evidence.find((d) => d[0] === id),
        link = Wiki.safeLink(d?.[3]);
      return d && link
        ? '<details class="evidence"><summary>Wikipedia source passage</summary><blockquote>' +
            esc(d[2]) +
            '</blockquote><p class="note">Excerpt from <a href="' +
            esc(link) +
            '" target="_blank" rel="noopener noreferrer">' +
            esc(pack().source.title) +
            '</a> by <a href="' +
            esc(Wiki.authorsUrl(pack().source.id)) +
            '" target="_blank" rel="noopener noreferrer">Wikipedia contributors</a> under <a href="' +
            esc(Wiki.licenseUrl) +
            '" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Adapted by blanking a term, shared under the same license.</p></details>'
        : '';
    }
    const d = source.corpus.find((d) => d[0] === id);
    if (d?.[4]) return '<details class="evidence"><summary>' + label + ': ' + esc(d[1]) +
      '</summary><p>' + esc(d[2]) + '</p>' + Guide.wikiCredit(d) + '</details>';
    return d
      ? '<details class="evidence"><summary>' +
          label +
          ': ' +
          esc(d[1]) +
          '</summary><p>' +
          esc(d[2]) +
          '</p><a href="' +
          esc(d[3]) +
          '" target="_blank" rel="noopener noreferrer">' +
          esc(source.credit) +
          ' reference for ' +
          esc(d[1]) +
          ' (opens in new tab)</a></details>'
      : '';
  }
  function context(q) {
    return pack()?.custom && q[7]
      ? '<p class="note source-section">Article section: ' + esc(q[7]) + '</p>'
      : '';
  }
  function feedback(q, round, i) {
    const source = scope(i);
    if (pack()?.custom)
      return (
        '<div class="output"><p><b>Your answer:</b> ' +
        esc(round.guess) +
        ' · ' +
        round.player +
        ' pts</p><p><b>Accepted answer:</b> ' +
        esc(q[3]) +
        '</p></div>' +
        doc(q[5], 'Answer support')
      );
    return (
      '<div class="output"><p><b>Your answer:</b> ' +
      esc(round.guess) +
      ' · ' +
      round.player +
      ' pts</p><p><b>The Index:</b> ' +
      esc(
        round.opponent.answer ||
          (round.opponent.reason === 'weak'
            ? 'Abstained: too little evidence'
            : round.opponent.reason === 'close'
              ? 'Abstained: top passages too close'
              : 'Abstained'),
      ) +
      ' · ' +
      round.computer +
      ' pts</p><p><b>Accepted answer:</b> ' +
      esc(q[3]) +
      '</p></div>' +
      Guide.insideIndex(IndexSearch.explain(q[1], q[2], source.corpus,
        state.indexMode ?? 'full', state.indexVersion ?? 1, round.opponent), q[1], q[2]) +
      doc(round.opponent.evidence, 'Opponent retrieved', source) +
      doc(q[5], 'Answer support', source)
    );
  }
  function start(game) {
    function enter() {
      paused = null;
      state = game;
      mode = 'question';
      missed = false;
      save();
      render(true);
    }
    if (!paused) return enter();
    const dialog = get('replace');
    dialog.returnValue = '';
    dialog.onclose = () => {
      if (dialog.returnValue === 'replace') enter();
      else if (mode === 'topic') render(true);
      else get(mode === 'summary' ? 'again' : 'start').focus({ preventScroll: true });
    };
    dialog.showModal();
  }
  function renderTopic(forward) {
    const loading = !!lookup;
    const picked = chosen && found.some((e) => e.id === chosen.id) ? chosen : found[0];
    const list =
      showChoices && found.length
        ? '<fieldset id="article-list"><legend>Pick the Wikipedia article</legend>' +
          found
            .map(
              (e) =>
                '<div class="topic-choice"><label><input type="radio" name="article" value="' +
                e.id +
                '"' +
                (picked?.id === e.id ? ' checked' : '') +
                '> ' +
                esc(e.title) +
                '</label><a href="' +
                esc(Wiki.pageUrl(e.id)) +
                '" target="_blank" rel="noopener noreferrer">Open article</a></div>',
            )
            .join('') +
          '</fieldset><div class="actions">' +
          btn(loading ? 'Loading article…' : 'Use selected article', 'choose') +
          '</div>'
        : '';
    mount(
      '<div class="banner t' + Guide.topicIndex('wiki') + '">' +
        Art.topic(Guide.topicIndex('wiki')) +
        '<p class="micro">Wikipedia · Solo</p>' +
        heading('Custom Topic') +
        '</div>' +
        '<p class="muted">Turn five passages from one English Wikipedia article into a solo quiz. Choose the article if there’s more than one match.</p><form id="topic-form" novalidate><label for="topic-query">Your topic</label><input id="topic-query" value="' +
        esc(topic) +
        '" maxlength="100" placeholder="e.g., Apollo 11" autocomplete="off" required aria-describedby="topic-privacy"><p class="note" id="topic-privacy">Your search text is sent to Wikipedia. Don’t enter sensitive information. Generated clues can be ambiguous; use the article’s wording.</p>' +
        Guide.choices(
          'wiki-level',
          'Difficulty',
          Wiki.difficulties.map((d) => [d, d]),
          level,
          'wiki-help',
        ) +
        '<p class="note" role="status" id="wiki-help"></p><label><input type="checkbox" id="wiki-confirm"' +
        (canConfirm ? ' checked' : '') +
        '> Let me choose the article first</label><div class="actions"><button id="search-button" class="primary" type="submit"' +
        (loading ? ' disabled' : '') +
        '>' +
        (loading ? 'Looking up…' : 'Find a source') +
        '</button>' +
        btn(loading ? 'Cancel and return home' : 'All topics', 'topic-back', true) +
        '</div></form><p class="error" id="topic-error" tabindex="-1" role="alert">' +
        esc(topicError) +
        '</p><p class="note" role="status">' +
        (loading
          ? 'Contacting Wikipedia…'
          : found.length && showChoices
            ? 'Wikipedia matches are ready.'
            : '') +
        '</p>' +
        list +
        '<p class="note storage">New quizzes skip passages from your last ten games. To repeat a quiz, choose Play again in History.</p>',
      forward,
    );
    get('topic-query').oninput = (e) => {
      topic = e.target.value;
    };
    for (const id of ['topic-query', 'wiki-level', 'wiki-confirm']) get(id).disabled = loading;
    const describeLevel = () => {
      get('wiki-help').textContent = {
        Easy: 'Earlier facts, with the first character as a hint.',
        Medium: 'Names and dates, with a hint about the answer format.',
        Hard: 'Specific events and measurements. Look for the section above each clue.',
      }[level];
    };
    describeLevel();
    get('wiki-level').onchange = (e) => {
      level = e.target.value;
      describeLevel();
    };
    get('wiki-confirm').onchange = (e) => (canConfirm = e.target.checked);
    get('topic-back').onclick = () => {
      lookup?.abort();
      lookup = null;
      mode = 'lobby';
      difficulty = 'standard-v2';
      render(true);
    };
    if (get('choose')) {
      get('choose').disabled = loading;
      get('article-list').disabled = loading;
      get('choose').onclick = () => {
        const id = Number(document.querySelector('input[name=article]:checked')?.value);
        const entry = found.find((e) => e.id === id);
        if (entry) runLookup((signal) => openArticle(entry, signal));
      };
    }
    get('topic-form').onsubmit = (e) => {
      e.preventDefault();
      if (lookup) return;
      topic = Wiki.safeTopic(get('topic-query').value);
      level = document.querySelector('input[name="wiki-level"]:checked').value;
      found = [];
      chosen = null;
      showChoices = false;
      runLookup(async (signal) => {
        const results = await Wiki.search(topic, { signal });
        if (signal.aborted || mode !== 'topic') return;
        found = results;
        if (!found.length) {
          topicError =
            'No matching articles. Try a more specific topic, or return to the offline game.';
          return;
        }
        const match = canConfirm ? null : Wiki.pick(topic, found);
        if (match) await openArticle(match, signal);
        else showChoices = true;
      });
    };
  }
  async function openArticle(entry, signal) {
    const data = await Wiki.article(entry.id, { signal });
    if (signal.aborted || mode !== 'topic') return;
    chosen = entry;
    const recent = history
      .map((entry) => packs[entry.pack])
      .filter((pack) => pack?.custom && pack.source.id === data?.id);
    const game = Questions.generate(data, level, recent);
    if (!Questions.validPack(game)) {
      showChoices = true;
      topicError = data?.disambig
        ? 'That page lists multiple meanings. Choose a specific article or refine the query.'
        : recent.length
          ? 'Not enough distinct clues beyond your recent games. Choose another article or replay from History on the home screen.'
          : 'That article didn’t have five usable clues with distinct answers at this difficulty. Try another article, difficulty, or the offline game.';
      return;
    }
    difficulty = 'wiki-' + game.source.id + '-' + level.toLowerCase();
    // The same article and difficulty may be requested again after its revision
    // changes. Preserve any active or archived copies under distinct keys.
    if (packs[difficulty]) difficulty += '-' + Date.now();
    packs[difficulty] = game;
    lookup = null;
    start(Game.create(difficulty));
  }
  async function runLookup(fn) {
    if (lookup) return;
    const task = new AbortController();
    lookup = task;
    topicError = '';
    render();
    try {
      await fn(task.signal);
    } catch (err) {
      if (lookup !== task) return;
      showChoices = showChoices || found.length > 0;
      topicError =
        {
          invalid: 'Enter a topic up to 100 characters.',
          busy: 'Wikipedia is busy. Try again later, or play the offline game.',
          timeout: 'Wikipedia didn’t answer in time. Retry, or play the offline game.',
          network:
            'Couldn’t reach Wikipedia. Check your connection, retry, or play the offline game.',
        }[err?.kind] ?? 'The lookup failed. Retry, or play the offline game.';
    } finally {
      if (lookup === task) {
        lookup = null;
        if (mode === 'topic' && !get('replace').open) {
          render();
          if (topicError) get('topic-error').focus();
          else if (found.length) document.querySelector('input[name=article]')?.focus();
        }
      }
    }
  }
  function renderLobby(forward) {
    const resume = paused
      ? gameLabel(paused) + ' · Clue ' + (paused.index + 1) + ' of ' + paused.order.length
      : '';
    mount(
      Guide.home(Game.dailyStreak(history), resume, history) +
        (progressStore.available ? '<p class="note storage">' + notes() + '</p>' : ''),
      forward,
    );
    if (paused)
      get('resume').onclick = () => {
        state = paused;
        paused = null;
        mode = Game.view(state);
        render(true);
      };
    const filters = box.querySelectorAll('[data-group]');
    for (const button of filters) {
      button.onclick = () => {
        const group = button.dataset.group;
        for (const option of filters) option.setAttribute('aria-pressed', String(option === button));
        let shown = 0;
        for (const tile of box.querySelectorAll('[data-subject]')) {
          tile.hidden = group !== 'All' && tile.dataset.subject !== group;
          if (!tile.hidden) shown++;
        }
        get('filter-count').textContent = shown + ' choices shown';
      };
    }
    for (const tile of box.querySelectorAll('[data-pack]')) {
      tile.onclick = () => {
        const key = tile.dataset.pack;
        if (!Guide.solar(key) || difficulty !== 'warmup') difficulty = key;
        mode = 'setup';
        render(true);
      };
    }
    get('topic').onclick = () => {
      mode = 'topic';
      topicError = '';
      chosen = null;
      found = [];
      showChoices = false;
      render(true);
    };
    get('history').onclick = () => {
      mode = 'history';
      render(true);
    };
  }
  function bindOpponent(key) {
    const info = MatchGuide.profile(key, history);
    function explain() {
      const choice = box.querySelector('[name="opponent"]:checked').value;
      const solved = info.correct[choice] === info.size;
      get('index-help').textContent = IndexSearch.modes[choice].description +
        (solved ? ' Solved this entire pool in testing. A perfect score ties.'
          : ' A perfect score can still tie on some draws.');
      if (mode === 'setup') indexMode = choice;
    }
    get('opponent').onchange = explain;
    explain();
  }
  function renderSetup(forward) {
    if (!Trivia.lengths(packs[difficulty]).includes(length)) length = Trivia.count;
    mount(Guide.setup(difficulty, length, indexMode, MatchGuide.profile(difficulty, history)), forward);
    bindOpponent(difficulty);
    if (get('difficulty'))
      get('difficulty').onchange = (e) => {
        difficulty = e.target.value;
        renderSetup(false);
        box.querySelector('[name="difficulty"]:checked').focus({ preventScroll: true });
      };
    get('length').onchange = (e) => {
      length = Number(e.target.value);
    };

    get('start').onclick = () => start(Game.match(difficulty, indexMode, length, history));
    get('topics').onclick = goHome;
  }
  function render(forward = false) {
    document.body.dataset.view = mode;
    if (mode === 'lobby') return renderLobby(forward);
    if (mode === 'setup') return renderSetup(forward);
    if (mode === 'topic') {
      renderTopic(forward);
      return;
    }
    if (mode === 'history') {
      const stats = Game.stats(history, packs);
      const streak = Game.dailyStreak(history);
      const earned = Game.milestones(history, packs, stats);
      mount(
        '<p class="micro">On this device</p>' +
          heading('History') +
          (!history.length
            ? '<p class="empty">Finish a match to see your results here.</p>'
            : Guide.record(stats, streak, earned, history.length) +
              '<ul class="review">' +
              history
                .map(
                  (entry, n) =>
                    '<li><button class="saved" type="button" id="history-' +
                    n +
                    '">' +
                    '<strong>' +
                    esc(gameLabel(entry)) +
                    ' · ' +
                    entry.order.length +
                    ' clues</strong>' +
                    '<span>You ' +
                    Trivia.totals(entry.rounds).player +
                    (packs[entry.pack].custom
                      ? ' / 500'
                      : ' : ' + Trivia.totals(entry.rounds).computer + ' ' + indexLabel(entry)) +
                    '</span>' +
                    icon('arrow', 18) +
                    '</button></li>',
                )
                .join('') +
              '</ul>') +
          '<div class="actions">' +
          btn('All topics', 'setup', true) +
          '</div>',
        forward,
      );
      get('setup').onclick = () => {
        mode = 'lobby';
        render(true);
      };
      history.forEach(
        (entry, n) =>
          (get('history-' + n).onclick = () => {
            state = entry;
            mode = 'summary';
            missed = false;
            render(true);
          }),
      );
      return;
    }
    if (mode === 'question') {
      const q = clue();
      // Compute once before accepting input. No player answer is passed to retrieval.
      committed = Game.commit(
        pack().custom,
        q[1],
        q[2],
        scope(state.index).corpus,
        state.indexMode,
        state.indexVersion,
      );
      mount(
        progress() +
          scores() +
          '<div class="question"><h1 class="micro category" id="view-title" tabindex="-1" aria-describedby="round prompt">' +
          esc(q[0]) +
          '</h1>' +
          (pack().custom
            ? '<p class="note">Fill in the blank. For full dates use a month name or YYYY-MM-DD. Source: ' +
              esc(pack().source.title) +
              '</p>'
            : '') +
          context(q) +
          Guide.question(q, pack().custom) +
          (pack().custom && state.index === 0 ? btn('Change article', 'change-source', true) : '') +
          '</div>',
        forward,
      );
      const hint = box.querySelector('.hint');
      hint.ontoggle = () => {
        hint.querySelector('summary span').textContent = hint.open ? 'Hide hint' : 'Show hint';
      };
      if (get('change-source'))
        get('change-source').onclick = () => {
          const source = pack().source;
          topic = topic || source.title;
          level = pack().level;
          state = null;
          difficulty = 'standard-v2';
          mode = 'topic';
          showChoices = found.length > 0;
          save();
          render(true);
        };
      get('guess-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (mode !== 'question') return;
        const input = get('guess');
        try {
          mode = Game.submit(state, input.value, q, committed);
        } catch (err) {
          get('guess-error').textContent = err.message;
          input.setAttribute('aria-invalid', 'true');
          input.focus();
          return;
        }
        if (mode === 'summary') history = [state, ...history].slice(0, 10);
        save();
        render(true);
      });
      get('guess').addEventListener('input', (e) => {
        if (get('guess-error').textContent) {
          get('guess-error').textContent = '';
          e.target.removeAttribute('aria-invalid');
        }
      });
      return;
    }
    if (mode === 'result') {
      const r = state.rounds[state.index];
      mount(
        progress() +
          scores() +
          '<h1 id="view-title" tabindex="-1" aria-describedby="outcome">' +
          (r.player ? 'You got it.' : 'Not this time.') +
          '</h1>' +
          context(clue()) +
          '<div id="scored">' +
          feedback(clue(), r, state.index) +
          '</div>' +
          '<button class="primary" id="next">Next clue ' +
          icon('arrow', 18) +
          '</button>',
        forward,
      );
      get('next').onclick = () => {
        if (mode !== 'result') return;
        mode = Game.advance(state);
        save();
        render(true);
      };
      return;
    }
    const review = () =>
      '<ul class="review">' +
      state.rounds
        .map((r, i) =>
          missed && r.player
            ? ''
            : Guide.reviewRow(r, i, clueAt(i), context(clueAt(i)) + feedback(clueAt(i), r, i)),
        )
        .join('') +
      '</ul>' +
      (missed && state.rounds.every((r) => r.player)
        ? '<p role="status" class="note">No missed clues.</p>'
        : '');
    const next = paused ? null : MatchGuide.next(state, history);
    const info = next?.length ? MatchGuide.profile(state.pack, history) : null;
    mount(
      Guide.summary(state, pack().custom, gameLabel(state), scores(), missed, review(), next, info) +
        (progressStore.available ? '<p class="note storage">' + notes() + '</p>' : ''),
      forward,
    );
    get('missed').onchange = (e) => {
      missed = e.target.checked;
      get('review').innerHTML = review();
    };
    if (info) bindOpponent(state.pack);
    if (next?.length) get('fresh').onclick = () => {
      difficulty = state.pack;
      indexMode = box.querySelector('[name="opponent"]:checked')?.value ?? state.indexMode ?? 'full';
      length = next.length;
      start(Game.match(difficulty, indexMode, length, history));
    };
    get('again').onclick = () => {
      difficulty = state.pack;
      if (!pack().custom) indexMode = state.indexMode ?? 'full';
      start(Game.replay(state));
    };
    get('change').onclick = () => {
      const wasCustom = pack().custom;
      if (!wasCustom) {
        indexMode = state.indexMode ?? 'full';
        length = state.order.length;
        difficulty = state.pack;
      }
      state = null;
      mode = wasCustom ? 'topic' : 'lobby';
      found = [];
      chosen = null;
      showChoices = false;
      topicError = '';
      if (wasCustom) difficulty = 'standard-v2';
      save();
      render(true);
    };
    get('download').onclick = () => {
      const snapshot = Game.results(state, pack());
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot, null, 2) + '\n'], { type: 'application/json' }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = 'treydmark-trivia-browser-results.json';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
  }
  render();
})();
