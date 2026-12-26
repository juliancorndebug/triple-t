/* Checks the leaderboard's rules against Google's own test copy of the database (it never touches the real one).
   Start that first:  java -jar firebase-database-emulator.jar --port 9000      then:  node test/leaderboard.js */
const fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..');
const rules = fs.readFileSync(path.join(root, 'leaderboard/rules.json'), 'utf8'), code = fs.readFileSync(path.join(root, 'js/online.js'), 'utf8');
const lists = ['RUDE', 'RUDE_ALONE'].map((k) => code.match(new RegExp('const ' + k + ' = (/.*?/);'))[1]); lists.forEach((l) => assert(rules.includes(l), 'the rude word lists in online.js and rules.json differ')); const [A, B] = lists.map((l) => new RegExp(l.slice(1, -1)));
const HOST = process.env.EMULATOR || 'http://127.0.0.1:9000', ns = 'test' + Date.now(), at = { '.sv': 'timestamp' }, own = { Authorization: 'Bearer owner' };
const req = (method, p, body, headers, q) => fetch(`${HOST}${p}.json?ns=${ns}${q || ''}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
(async () => {
  await fetch(`${HOST}/.settings/rules.json?ns=${ns}`, { method: 'PUT', headers: own, body: rules }).then((r) => assert(r.ok, 'rules not accepted'));
  const yes = async (l, r) => { r = await r; assert(r.ok, 'should be allowed: ' + l + ' ' + r.status); return r.json(); }, no = async (l, r) => { r = await r; assert(!r.ok, 'should be refused: ' + l); };
  const row = (o) => Object.assign({ n: 'JULIAN', s: 1200, t: 60, at }, o), post = (o) => req('POST', '/scores', row(o));
  const { name: id } = await yes('a normal score', post()); await yes('a score with its own key, as the game sends it', req('PUT', '/scores/-mjk3x2abc123', row({ n: 'TWICE' }))); await no('the same score again', req('PUT', '/scores/-mjk3x2abc123', row({ n: 'TWICE' }))); await yes('a great run', post({ s: 9000, t: 300 }));
  for (const n of ['CASSIE', 'JANUS', 'GRAPE', 'MIKE', 'BOB', 'FUKUDA', 'DICKENS', 'HANCOCK', 'TITUS', 'RACCOON', 'TORPEDO', 'ESSEX', 'NIGEL', 'SPICY', 'A']) { assert(!A.test(n) && !B.test(n), n + ' should be fine'); await yes(n, post({ n })); }
  for (const n of ['FUCK', 'FUUUCCKK', 'OHSHIT', 'NIGGA', 'DICK', 'ASS', 'ASSSS', 'KKK', 'NAZIS', 'BOOBS']) { assert(A.test(n) || B.test(n), n + ' should be blocked'); await no(n, post({ n })); }
  await no('small letters', post({ n: 'julian' })); await no('code in the name', post({ n: '<B>HI' })); await no('no name', post({ n: '' })); await no('ten letters', post({ n: 'ABCDEFGHIJ' })); await no('a number as name', post({ n: 5 }));
  await no('impossible score', post({ s: 999999, t: 30 })); await no('score of zero', post({ s: 0 })); await no('score as text', post({ s: '99' })); await no('half points', post({ s: 10.5 })); await no('a day long run', post({ s: 500000, t: 86400 })); await no('no time', post({ t: 1, s: 5 }));
  await no('made up date', post({ at: 5 })); await no('extra stuff', post({ junk: 'x'.repeat(5000) })); await no('missing score', req('POST', '/scores', { n: 'A', t: 9, at }));
  await no("changing someone's score", req('PUT', '/scores/' + id, row({ s: 1 }))); await no("changing a name", req('PATCH', '/scores/' + id, { n: 'HACKED' })); await no('deleting a score', req('DELETE', '/scores/' + id)); await no('wiping the list', req('DELETE', '/scores')); await no('wiping everything', req('PUT', '/', null)); await no('writing elsewhere', req('POST', '/other', { a: 1 })); await no('a key of their own', req('PUT', '/scores/zzz', row()));
  await no('reading everything', req('GET', '/')); await no('downloading the whole list', req('GET', '/scores')); const top = await yes('reading the top ten', req('GET', '/scores', undefined, {}, '&orderBy="s"&limitToLast=10')); assert.equal(Object.keys(top).length, 10); assert(Object.values(top).some((r) => r.s === 9000));
  console.log('leaderboard rules: ok');
})().catch((e) => { console.log('FAILED', e.message); process.exit(1); });
