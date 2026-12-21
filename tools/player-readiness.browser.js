// Run with the browser tool against the owned C4 TLS fixture and disposable saves.
// Emulated viewports/text resize are not physical-device or spoken screen-reader tests.
async (page) => {
  const context = await page.context().browser().newContext({ ignoreHTTPSErrors: true, viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true });
  const p = await context.newPage(), base = 'https://127.0.0.1:8845';
  const check = (ok, message) => { if (!ok) throw Error(message); };
  const focus = () => p.evaluate(() => document.activeElement.id);
  const session = () => p.evaluate(async () => await (await fetch('/api/session')).json());
  const ready = () => p.waitForFunction(() => !document.getElementById('answer-form').hidden && !document.getElementById('submit').disabled);
  const next = () => p.waitForFunction(() => !document.getElementById('next-clue').hidden && !document.getElementById('next-clue').disabled);
  const lose = async path => {
    const holder = {};
    await p.route(path, async route => { const result = await route.fetch(); holder.committed = await result.json(); await route.abort(); }, { times: 1 });
    return holder;
  };
  const recover = async () => {
    await p.locator('#error-box').waitFor({ state: 'visible' });
    check(await focus() === 'retry', 'Reconnect focus'); await p.keyboard.press('Enter');
    await p.waitForFunction(() => document.getElementById('error-box').hidden && document.getElementById('round').getAttribute('aria-busy') !== 'true');
  };
  const noOverflow = async label => check(!await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), label + ' horizontal overflow');
  try {
    await p.goto(base); await p.waitForFunction(() => !document.getElementById('topic').disabled);
    await p.evaluate(() => {
      const rows = [...document.querySelectorAll('body *')].map(el => { const s = getComputedStyle(el); return [el, parseFloat(s.fontSize), parseFloat(s.lineHeight)]; });
      for (const [el, size, line] of rows) { el.style.fontSize = `${size * 2}px`; if (Number.isFinite(line)) el.style.lineHeight = `${line * 2}px`; }
    });
    await noOverflow('320px at 200% text');
    await p.locator('.skip').focus(); await p.keyboard.press('Enter'); check(await focus() === 'round', 'Skip link target');
    await p.keyboard.press('Tab'); check(await focus() === 'topic', 'First game control keyboard order');
    await p.keyboard.press('Enter'); check(await p.locator('#topic').getAttribute('aria-expanded') === 'true', 'Picker expanded state');
    await p.keyboard.press('End'); await p.keyboard.press('Home'); await p.keyboard.press('Escape');
    check(await focus() === 'topic' && await p.locator('#topic').getAttribute('aria-expanded') === 'false', 'Picker escape focus');
    await p.locator('#difficulty').focus(); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
    check(await p.locator('#topic-options [role=option]').count() === 1 && await p.locator('#difficulty-options [role=option]').count() === 1, 'Only Solar Standard is offered');
    check(await p.locator('#topic-requests').isHidden(), 'Request UI enabled');
    await p.locator('.player-notice summary').focus(); await p.keyboard.press('Enter');
    check(await p.locator('.player-notice').getAttribute('open') !== null, 'Privacy notice keyboard disclosure');
    const start = await lose('**/api/games'); await p.locator('#start').focus(); await p.keyboard.press('Enter'); await recover(); await ready();
    let s = await session(); check(s.game.id === start.committed.id, 'Lost start replaced game');
    check(!/acceptedAnswers|computerAnswer|curatedEvidence|answerSourceId|candidate/.test(JSON.stringify(s.game)), 'Private pre-reveal data');
    const firstRound = s.game.round.id, gameId = s.game.id;
    const answers = category => ({ 'Planetary Landscapes': 'The Red Planet', 'Giant Planets': 'Saturn', 'Predicted Before Discovery': 'Neptune', 'Lunar Milestones': 'Apollo11', 'Beyond the Heliosphere': 'Voyager1' })[category];
    const rounds = [];
    for (let n = 1; n <= 5; n++) {
      await ready();
      if (n === 1) {
        check(!await p.locator('#clue-hint').getAttribute('open'), 'Hint is initially disclosed');
        await p.locator('#clue-hint summary').focus(); await p.keyboard.press('Enter');
        check(await p.locator('#clue-hint-text').isVisible(), 'Keyboard hint opening');
        await p.locator('#answer').fill(''); await p.locator('#submit').click();
        check(!await p.locator('#answer').evaluate(el => el.checkValidity()), 'Required answer validation');
      }
      const category = await p.locator('#category').innerText();
      const guess = n === 3 ? 'Deliberately incorrect QA answer' : answers(category);
      check(guess, 'Unexpected clue category: ' + category);
      const lost = n === 1 || n === 5 ? await lose('**/api/games/*/answer') : null;
      await p.locator('#answer').fill(guess); await p.locator('#answer').press('Enter');
      if (lost) await recover();
      if (n < 5) await next(); else await p.locator('#game-summary').waitFor({ state: 'visible' });
      s = await session();
      const receipt = n < 5 ? s.game.round : s.game.rounds[4];
      rounds.push({ category, guess, playerPoints: receipt.playerPoints, computer: receipt.computerAnswer });
      if (lost) check(JSON.stringify(s.game) === JSON.stringify(lost.committed), 'Lost answer changed result');
      check(await focus() === (n < 5 ? 'outcome' : 'game-outcome'), 'Scoring recovery focus');
      await noOverflow('Scored round at 200% text');
      if (n < 5) check(await p.locator('#result .source-links a:visible').count() === 8, 'Actual and curated evidence navigation');
      if (n < 5) {
        const advanced = n === 1 ? await lose('**/api/games/*/advance') : null;
        await p.locator('#next-clue').focus(); await p.keyboard.press('Enter'); if (advanced) await recover(); await ready();
        if (advanced) {
          s = await session(); check(s.game.round.id === advanced.committed.round.id && s.game.clueNumber === 2, 'Lost advancement skipped clue');
          const duplicate = await p.evaluate(async x => await (await fetch('/api/games/' + x.id + '/advance', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ClueLab-Request': '1' }, body: JSON.stringify({ roundId: x.round }) })).json(), { id: gameId, round: firstRound });
          check(duplicate.clueNumber === 2, 'Duplicate advancement skipped clue');
        }
      }
    }
    const completed = (await session()).game;
    check(completed.playerScore === 400, 'Aliases or incorrect-answer scoring');
    check(await p.locator('#game-review > li').count() === 5, 'Five summary rows');
    check(await p.locator('#game-review .source-links a').count() === 40, 'Summary evidence links');
    await p.locator('#missed-only').check(); check(await p.locator('#game-review > li:visible').count() === 1, 'Missed clue filter');
    await p.reload(); await p.locator('#game-summary').waitFor({ state: 'visible' });
    check(JSON.stringify((await session()).game) === JSON.stringify(completed), 'Reload changed completed receipt');
    const replay = await lose('**/api/games'); await p.locator('#start').click(); await recover(); await ready();
    s = await session(); check(s.game.id === replay.committed.id && s.game.id !== completed.id, 'Replay identity');
    const old = await (await p.request.get(base + '/api/games/' + completed.id)).json(); check(JSON.stringify(old) === JSON.stringify(completed), 'Replay changed receipt');
    for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 900 }]) { await p.setViewportSize(size); await noOverflow('Viewport ' + size.width); }
    return { passed: true, gameId, replayId: s.game.id, scores: [completed.playerScore, completed.computerScore], rounds, keyboard: true, textResizePercent: 200, reflowWidth: 320, evidenceLinks: 40, lostResponses: ['start', 'answer', 'advance', 'completion', 'replay'], physicalPhone: false, spokenScreenReader: false, nativeBrowserZoom: false };
  } finally { await context.close(); }
}
