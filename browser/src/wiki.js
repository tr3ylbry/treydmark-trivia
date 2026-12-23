const Wiki = (() => {
  'use strict';
  const host = 'https://en.wikipedia.org';
  const idOk = (id) => Number.isSafeInteger(id) && id > 0;
  const titleOk = (t) => typeof t === 'string' && t.trim() && t.length <= 220;
  const difficulties = ['Easy', 'Medium', 'Hard'];
  const safeTopic = (t) =>
    String(t ?? '')
      .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  const words = (t) =>
    String(t)
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || [];
  const matching = (t) => words(t).join(' ');
  const pageUrl = (id) => host + '/?curid=' + id;
  const authorsUrl = (id) => host + '/w/index.php?curid=' + id + '&action=history';
  const licenseUrl = 'https://creativecommons.org/licenses/by-sa/4.0/';
  class LookupError extends Error {
    constructor(kind) {
      super(kind);
      this.kind = kind;
    }
  }
  async function query(params, { fetcher = fetch, signal, timeout = 8500 } = {}) {
    const ctrl = new AbortController();
    const abort = () => ctrl.abort();
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
    const clock = setTimeout(abort, timeout);
    const url = new URL('/w/api.php', host);
    url.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      origin: '*',
      ...params,
    });
    try {
      const resp = await fetcher(url.href, {
        signal: ctrl.signal,
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        headers: {
          'Api-User-Agent': 'TreydmarkTrivia/1.0.0-rc.10 (https://github.com/tr3ylbry/treydmark-trivia)',
        },
      });
      if (!resp.ok) throw new LookupError(resp.status === 429 ? 'busy' : 'network');
      const data = await resp.json();
      if (!data?.query || data.error) throw new LookupError('network');
      return data.query;
    } catch (err) {
      if (signal?.aborted) throw new LookupError('cancelled');
      if (ctrl.signal.aborted) throw new LookupError('timeout');
      if (err instanceof LookupError) throw err;
      throw new LookupError('network');
    } finally {
      clearTimeout(clock);
      signal?.removeEventListener('abort', abort);
    }
  }
  async function search(topic, options) {
    topic = safeTopic(topic);
    if (!topic || topic.length > 100 || !words(topic).length) throw new LookupError('invalid');
    // Tokenize outside punctuation and avoid exposing advanced search operators.
    const q = await query(
      {
        list: 'search',
        srnamespace: '0',
        srlimit: '6',
        srprop: '',
        srsearch: words(topic).join(' '),
      },
      options,
    );
    const entries = Array.isArray(q.search) ? q.search : [];
    return entries
      .filter((e) => idOk(e.pageid) && titleOk(e.title) && e.ns === 0)
      .slice(0, 6)
      .map((e) => ({ id: e.pageid, title: e.title }));
  }
  function pick(topic, results) {
    const exact = matching(topic);
    const first = results[0];
    // Require a unique exact first result; never auto-pick a qualified title.
    // The article response independently rejects disambiguation pages.
    if (
      !first ||
      matching(first.title) !== exact ||
      results.filter((r) => matching(r.title) === exact).length !== 1 ||
      /\bdisambiguation\)$/i.test(first.title)
    )
      return null;
    return first;
  }
  async function article(id, options) {
    if (!idOk(id)) throw new LookupError('invalid');
    const q = await query(
      {
        pageids: String(id),
        prop: 'extracts|pageprops|revisions',
        explaintext: '1',
        exsectionformat: 'wiki',
        exlimit: '1',
        ppprop: 'disambiguation',
        rvprop: 'ids',
      },
      options,
    );
    const p = q.pages?.find((v) => v.pageid === id);
    if (!p || p.missing) return null;
    return {
      id: p.pageid,
      title: titleOk(p.title) ? p.title : 'Wikipedia article',
      revision: idOk(p.revisions?.[0]?.revid) ? p.revisions[0].revid : null,
      extract: typeof p.extract === 'string' ? p.extract.slice(0, 90000) : '',
      disambig: Object.hasOwn(p.pageprops ?? {}, 'disambiguation'),
    };
  }
  function safeLink(raw) {
    try {
      const u = new URL(raw);
      return u.origin === host &&
        !u.hash &&
        !u.username &&
        !u.password &&
        ((u.pathname === '/' && /^\?curid=[1-9]\d*$/.test(u.search)) ||
          (u.pathname === '/w/index.php' &&
            /^\?(?:oldid=[1-9]\d*|curid=[1-9]\d*&action=history)$/.test(u.search)))
        ? u.href
        : '';
    } catch {
      return '';
    }
  }
  const revisionUrl = (id) => host + '/w/index.php?oldid=' + id;
  return {
    search,
    pick,
    article,
    revisionUrl,
    idOk,
    titleOk,
    words,
    matching,
    safeLink,
    pageUrl,
    authorsUrl,
    licenseUrl,
    difficulties,
    safeTopic,
  };
})();
