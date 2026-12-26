/* online.js: the top ten that everyone shares. It lives in a Firebase Realtime Database and is read and written with plain web requests.
   If there is no address in config.js, or no internet, the game carries on with the scores on this device. */
(function () {
  const T3 = window.T3, URL0 = (T3.LEADERBOARD || '').trim().replace(/\/+$/, ''), KEY = 'triplet.unsent', SIZE = 10;
  // The same two lists are in leaderboard/rules.json, where the database enforces them. test/leaderboard.js checks that they match.
  const RUDE = /(F+U+C+K+|F+C+K+|S+H+I+T+|C+U+N+T+|B+I+T+C+H+|N+I+G+G+|F+A+G+G+|P+U+S+S+Y+|P+E+N+I+S+|V+A+G+I+N+A+|W+H+O+R+E+|S+L+U+T+|R+A+P+I+S+T+|H+I+T+L+E+R+|N+A+Z+I+|R+E+T+A+R+D+|P+O+R+N+|D+I+L+D+O+|J+I+Z+Z+|W+A+N+K+|T+W+A+T+|B+O+O+B+|K+I+K+E+|T+R+A+N+N+Y+|D+I+C+K+H+E+A+D+)/;
  const RUDE_ALONE = /^(A+S+S+|A+S+S+E+S+|A+R+S+E+|T+I+T+S*|C+O+C+K+S*|D+I+C+K+S*|C+U+M+|S+E+X+Y*|F+A+G+S*|K+K+K+|F+U+K+U*|H+O+E+S*|R+A+P+E+R*|C+O+O+N+S*|S+P+I+C+S*|A+N+U+S+|P+E+D+O+S*)$/;
  let top = null;

  const saved = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const keep = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-5))); } catch (e) {} };
  const newKey = () => '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); // made here, not by the database: sending the same score twice then can't put it on the list twice
  async function call(what, body) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
    try { const r = await fetch(URL0 + '/scores' + what, { method: body ? 'PUT' : 'GET', body: body && JSON.stringify(body), signal: stop.signal, cache: 'no-store' }); if (!r.ok) throw Object.assign(new Error('refused'), { refused: r.status === 400 || r.status === 401 || r.status === 403 }); return await r.json(); } finally { clearTimeout(timer); }
  }
  const good = (r) => r && typeof r.n === 'string' && /^[A-Z]{1,9}$/.test(r.n) && Number.isFinite(r.s) && Number.isFinite(r.t);
  const order = (list) => list.sort((a, b) => b.s - a.s || (a.at || 0) - (b.at || 0)).filter((r, i, all) => all.findIndex((q) => q.n === r.n) === i).slice(0, SIZE); // one row per name: their best
  async function fetchTop() { // 20 scores at a time, from the best down, until there are ten different names
    const seen = new Map(); let end = null;
    for (let page = 0; page < 8; page++) {
      const d = (await call(`.json?orderBy="s"&limitToLast=20${end == null ? '' : '&endAt=' + end}`)) || {}, keys = Object.keys(d); for (const k of keys) if (good(d[k])) seen.set(k, { key: k, n: d[k].n, s: d[k].s, t: d[k].t, at: d[k].at || 0 });
      const list = order([...seen.values()]); if (list.length >= SIZE || keys.length < 20) return list; const low = Math.min(...keys.map((k) => d[k].s)); end = low === end ? low - 1 : low;
    }
    return order([...seen.values()]);
  }

  const api = {
    on: !!URL0, get top() { return top; },
    rude: (n) => RUDE.test(n) || RUDE_ALONE.test(n),
    async load() { // resolves to the list, or null when it can't be reached
      if (!URL0) return null;
      try { top = await fetchTop(); } catch (e) { return null; }
      const late = saved(); if (late.length) { keep([]); for (const r of late) if (api.beats(r.s, r.n)) await api.send(r); } // scores from when there was no internet
      return top;
    },
    order, best: (n) => (top || []).find((r) => r.n === n), // that name's row on the list, if it has one
    beats: (s, n) => { const had = n && api.best(n); return api.on && s > 0 && !!top && (had ? s > had.s : top.length < SIZE || s > top[SIZE - 1].s); },
    async send(r) { // 'ok', 'later' (no internet, kept for next time) or 'refused'
      const row = { n: r.n, s: Math.round(r.s), t: Math.round(r.t) }, key = r.key || newKey();
      try { await call(`/${key}.json`, Object.assign({ at: { '.sv': 'timestamp' } }, row)); row.key = key; row.at = Date.now(); top = order([...(top || []), row]); return { is: 'ok', key }; } catch (e) { if (e.refused) return { is: 'refused' }; keep([...saved(), Object.assign({ key }, row)]); return { is: 'later' }; }
    },
  };
  T3.Online = api;
})();
