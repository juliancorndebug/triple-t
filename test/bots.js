/* Plays the game with simple bots, without a browser: node test/bots.js for the park, node test/bots.js pack for the pack fights
   Checks the rules hold and shows how long different kinds of player last. */
const { World, TUNE, GROUND, ZOOM } = require('../js/world.js');
const assert = require('assert'), { TITLES, titleFor } = require('../js/titles.js');
TITLES.forEach((q, i) => { assert(q.name.length < 17 && q.line, q.name); if (i && q.from <= 10000) assert([500, 1000].includes(q.from - TITLES[i - 1].from), 'uneven step at ' + q.name); assert.equal(titleFor(q.from), q); if (i) assert.equal(titleFor(q.from - 1), TITLES[i - 1]); });
function rng(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DT = 1 / 120;

const bots = {
  still: () => ({}),
  masher: (w, r, m) => { if (w.t > (m.n || 0)) { m.n = w.t + 0.3; m.i = { left: r() < 0.5 }; m.i.right = !m.i.left; } return Object.assign({ jump: r() < 0.02, swing: r() < 0.03 }, m.i); },
  // reacts late, only looks at the biggest danger
  player: (react, fight) => (w, r, m) => {
    const p = w.p, s = w.s, i = {}; m.log = m.log || []; m.log.push({ st: s.st, tx: s.tx, x: s.x, locked: s.locked, cookie: w.cookie && w.cookie.st, peanut: w.peanut && w.peanut.st, g: w.balls[0] && { x: w.balls[0].x, y: w.balls[0].y, vx: w.balls[0].vx, vy: w.balls[0].vy }, b: !!w.barks[0], toys: w.toys.map((q) => ({ k: q.k, x: q.x, vx: q.vx, wait: q.wait, gone: q.gone })), mv: w.pack && w.pack.mv, waves: w.waves.map((v) => ({ x: v.x, vx: v.vx, wait: v.wait })), pile: w.pack && w.pack.pile && w.pack.ph && w.pack.ph < 3 && w.pack.pile });
    const o = m.log[Math.max(0, m.log.length - 1 - Math.round(react / DT))]; if (m.log.length > 200) m.log.shift();
    const go = (x) => { if (Math.abs(x - p.x) > 14) i[x < p.x ? 'left' : 'right'] = true; };
    const tired = fight && w.pack && ['cookie', 'peanut'].map((d) => w[d]).filter((g) => g && g.st === 'tired' && w.pack.hp[g === w.cookie ? 'cookie' : 'peanut'] > 0 && g.k > react).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (o.pile) go(w.L + (w.R - w.L) * (o.pile.gap + 0.5) / o.pile.m); // the gap in a dogpile
    else if (o.st === 'windup' || o.st === 'lunge') { const away = p.x < o.tx ? -1 : 1, room = away < 0 ? p.x - w.L : w.R - p.x; const d = room < 150 ? -away : away; if (Math.abs(p.x - o.tx) < 170) { i[d < 0 ? 'left' : 'right'] = true; } }
    else if (o.b || (['inhale', 'in'].includes(o.peanut) && (!w.pack || o.mv === 'bite'))) { const c = w.props.filter((q) => q.cover && q.h > 105).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (c) go(c.x - c.cover / 2 - 40); }
    else if (o.g && Math.abs(p.x - o.g.x) < 230 && (o.g.x - p.x) * o.g.vx < 0) { const T = Math.abs(p.x - o.g.x) / Math.abs(o.g.vx), fy = o.g.y + o.g.vy * T + 750 * T * T; if (fight && Math.abs(p.x - o.g.x) < 170) { i.swing = r() < 0.15; } if (fy > p.y - 210) { if (T < 0.32 && p.on) i.jump = true; else i[o.g.vx > 0 ? 'right' : 'left'] = true; } else i[o.g.vx > 0 ? 'left' : 'right'] = true; }
    else if (tired) { const d = tired.x < p.x ? -1 : 1; if (Math.abs(tired.x - p.x) > 130 || p.dir !== d) i[d < 0 ? 'left' : 'right'] = true; if (Math.abs(tired.x - p.x) < 190) { if (p.on && tired.y < 350) i.jump = true; if (p.dir === d) i.swing = r() < 0.1; } }
    else if (fight && (!w.pack || w.pack.hp.sebastian > 0) && s.helmet <= 0 && ['smug', 'stuck', 'rise'].includes(o.st)) { go(s.x); if (Math.abs(s.x - p.x) < 110) { if (p.on && w.headY() < 420) i.jump = true; if (Math.abs(p.y - 104 - w.headY()) < 190) i.swing = r() < 0.2; } }
    else if (fight && o.cookie === 'in' && p.x < w.W * 0.3) { go(w.L); if (w.cookie && w.cookie.y < p.y - 200 && p.on) i.jump = true; if (p.x < w.L + 160) i.swing = r() < 0.1; }
    else go(w.W * 0.5 + Math.sin(w.t * 0.7) * 260);
    for (const v of o.waves) { const x = v.x + (v.wait > 0 ? 0 : v.vx * w.hurry() * react), far = (p.x - x) * Math.sign(v.vx); if (far > -40 && far < 420) i.left = i.right = false; if (far > -20 && far < 120 * w.hurry() + Math.abs(p.vx) * 0.12 && v.wait <= 0 && p.on) i.jump = true; } // the howl: stand still and hop over
    for (const q of o.toys) { // jump the tennis ball when it is nearly here, keep your feet down for the frisbee, step off the sprinkler
      if (q.gone) continue; const x = q.x + (q.wait <= 0 ? (q.vx || 0) * react : 0), rel = (q.vx || 0) - p.vx, T = (p.x - x) / (rel || 1);
      if (q.k === 'tennis' && q.wait <= 0 && T > -0.05 && T < 0.24 && p.on) i.jump = true; if (q.k === 'frisbee' && q.wait <= 0 && T > -0.1 && T < 0.75) i.stay = true; if (q.k === 'sprinkler' && Math.abs(q.x - p.x) < 85) { const e = p.x < q.x ? 'left' : 'right', n = e === 'left' ? 'right' : 'left'; if (!i[n] || Math.abs(q.x - p.x) > 40) { i[e] = true; i[n] = false; } } }
    const d = (i.right ? 1 : 0) - (i.left ? 1 : 0); if (d && p.on) for (const q of w.props) { const a = (q.x - p.x) * d; if ((q.solid || (q.k === 'mess' && !q.flat)) && q.up <= 0 && a > 0 && a < 120 && !i.stay && p.y > GROUND - q.h + 2) i.jump = true; }
    return i;
  },
};
function play(bot, seed, W, check) {
  const r = rng(seed), w = new World({ W, rand: rng(seed + 999) }), m = {}, cookies = [], peanuts = []; let hurt = 0, trips = 0;
  while (!w.over && w.t < 900) {
    w.step(DT, bot(w, r, m));
    for (const e of w.drain()) { if (e.type === 'cookie') cookies.push(w.t); if (e.type === 'peanut') peanuts.push(w.t); if (e.type === 'hurt') hurt++; if (e.type === 'trip') trips++; }
    if (check) { assert(w.p.x >= w.L - 40 && w.p.x <= w.R + 1, 'x out of bounds ' + w.p.x); assert(w.p.y <= GROUND + 0.01); assert(w.p.hearts <= 3 && w.p.hearts >= 0); assert(w.meter >= 0 && w.meter < 100); assert(Number.isFinite(w.s.x + w.p.vx)); }
  }
  return { w, cookies, peanuts, hurt, trips };
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const kinds = [['stands still', bots.still], ['button masher', bots.masher], ['slow (350ms)', bots.player(0.35, false)], ['decent (250ms)', bots.player(0.25, false)], ['decent + bat', bots.player(0.25, true)], ['sharp + bat (180ms)', bots.player(0.18, true)]];
function park() {
for (const wide of (process.env.WIDTHS || '1100,1280,1560').split(',')) { const W = wide / ZOOM; // the park is wider than the screen
  console.log('\nscreen width', wide);
  for (const [name, b] of kinds) { const g = []; for (let k = 0; k < 60; k++) g.push(play(b, k + 1, W, true)); const t = g.map((x) => x.w.t), by = {}; g.forEach((x) => (by[x.w.killer] = (by[x.w.killer] || 0) + 1)); console.log(name.padEnd(22), 'median', med(t).toFixed(0).padStart(4) + 's', ' best', Math.max(...t).toFixed(0).padStart(4) + 's', ' score', String(med(g.map((x) => x.w.score))).padStart(5), ' bonks', (g.reduce((a, x) => a + x.w.bonks.sebastian + x.w.bonks.cookie + x.w.bonks.peanut, 0) / g.length).toFixed(1), ' trips', (g.reduce((a, x) => a + x.trips, 0) / g.length).toFixed(1), JSON.stringify(by)); }
}
// the timetable the design asks for: Cookie every 15 s, Peanut half as often
{ const w = new World({ W: 1280, rand: rng(5) }), c = [], p = []; w.p.inv = 1e9; while (w.t < 200) { w.p.inv = 1e9; w.step(DT, {}); for (const e of w.drain()) { if (e.type === 'cookie') c.push(w.t); if (e.type === 'peanut') p.push(w.t); } } const gap = (a) => a.slice(1).map((x, i) => x - a[i]); gap(c).forEach((g) => assert(Math.abs(g - 15) < 0.05)); gap(p).forEach((g) => assert(Math.abs(g - 30) < 0.05)); console.log('\nCookie every 15s, Peanut every 30s: ok'); }
// a hit from Cookie's breath poisons for 10 s; a bark throws him to the left wall and costs exactly one heart
{ const w = new World({ W: 1280, rand: rng(9) }); w.s.st = 'dizzy'; w.s.k = -99; w.props = []; w.balls.push({ x: w.p.x - 120, y: w.p.y - 90, vx: 500, vy: 0, r: 44, left: 5, sq: 0, a: 0, k: 0, safe: 0 }); for (let i = 0; i < 90; i++) w.step(DT, {}); assert.equal(w.p.hearts, 2); assert(w.p.sick > 9); console.log('poison: ok'); }
{ const w = new World({ W: 1280, rand: rng(9) }); w.s.st = 'dizzy'; w.s.k = -99; w.props = []; w.p.x = 900; w.fire('peanut', { x: 1200, y: 400 }); let wall = false; for (let i = 0; i < 260; i++) { w.step(DT, {}); w.drain().forEach((e) => (wall = wall || e.type === 'wall')); } assert(wall); assert.equal(w.p.hearts, 2); assert(!w.p.knocked); console.log('bark knockback: ok'); }
// hiding: tall props stop a bark, the hydrant does not
for (const [k, safe] of [['doghouse', true], ['tower', true], ['tunnel', true], ['hydrant', false], ['bench', false]]) { const w = new World({ W: 1280, rand: rng(9) }); w.s.st = 'dizzy'; w.s.k = -99; w.t = 200; w.nextCookie = w.nextPeanut = w.nextToy = 999; w.props = w.props.concat(w.make(0, true), w.make(1, true), w.make(2, true)).filter((q) => q.k === k).slice(0, 1); w.props[0].x = 700; w.p.x = 700 - w.props[0].w / 2 - 40; w.fire('peanut', { x: 1200, y: 400 }); for (let i = 0; i < 200; i++) w.step(DT, {}); assert.equal(w.p.hearts === 3, safe, k); }
console.log('cover: ok');
// Cookie's breath is a ball: it keeps bouncing to a steady height, comes back off a wall, and finally pops
{ const w = new World({ W: 1280, rand: rng(3) }); w.props = []; w.s.st = 'dizzy'; w.s.k = -99; w.p.x = w.R; w.p.inv = 99; w.fire('cookie', { x: 90, y: 300 }); let n = 0, pop = false, turned = false; for (let i = 0; i < 1500 && !pop; i++) { w.step(DT, {}); if (w.balls[0]) { assert(w.balls[0].y <= GROUND - w.balls[0].r + 0.01); turned = turned || w.balls[0].vx < 0; } w.drain().forEach((e) => { if (e.type === 'bounce') n++; if (e.type === 'ball-pop') pop = true; }); } assert(pop && turned && n === TUNE.ballBounces[0], n + ' bounces'); console.log('bouncing breath: ok'); }
// batting it back at a dog counts as a bonk
{ const w = new World({ W: 1280, rand: rng(3) }); w.props = []; w.s.st = 'dizzy'; w.s.k = -99; w.p.x = 500; w.p.dir = -1; w.cookie = { st: 'blow', k: -9, show: 1, y: 420, side: -1, x: 96 }; w.balls.push({ x: 420, y: 520, vx: 300, vy: 0, r: 44, left: 5, sq: 0, a: 0, k: 0, safe: 0 }); w.step(DT, { swing: true }); for (let i = 0; i < 120; i++) w.step(DT, {}); assert.equal(w.bonks.cookie, 1); assert.equal(w.p.hearts, 3); assert.equal(w.bonus, TUNE.batted + TUNE.points.cookie); console.log('home run: ok'); }
// solid things block him until he jumps; every layout has some, and nothing in a layout overlaps
{ for (let n = 0; n < 6; n++) for (const W of [1100, 1280, 1800].map((v) => v / ZOOM)) { const w = new World({ W, rand: rng(3) }); assert(w.make(n, true).every((x) => !x.solid && x.k !== 'mess') && w.make(n, true).some((x) => x.cover && x.h > 105), 'the park should start with only big things, and somewhere to hide'); w.t = 200; const q = w.make(n, true); assert(q.some((x) => x.solid) && q.some((x) => x.k === 'mess')); for (let i = 1; i < q.length; i++) assert(q[i].x - q[i].w / 2 > q[i - 1].x + q[i - 1].w / 2 - 14, 'layout ' + n + ' too tight at ' + W); assert(q[0].x - q[0].w / 2 > w.L - 30 && q[q.length - 1].x + q[q.length - 1].w / 2 < w.R + 30, 'layout ' + n + ' off the edge at ' + W); } }
for (const k of ['hydrant', 'hurdle']) { const w = new World({ W: 1280, rand: rng(3) }); w.s.st = 'dizzy'; w.s.k = -99; w.t = 200; w.nextCookie = w.nextPeanut = 999; w.props = [0, 1, 2].flatMap((n) => w.make(n, true)).filter((q) => q.k === k).slice(0, 1); w.props[0].x = 700; w.p.x = 500; w.nextToy = 999; for (let i = 0; i < 200; i++) w.step(DT, { right: true }); assert(w.p.x < 700, 'ran through the ' + k); let j = 0; for (let i = 0; i < 200; i++) w.step(DT, { right: true, jump: !j++ }); assert(w.p.x > 760, 'could not jump the ' + k); } console.log('things to jump: ok');
// a tennis ball, a frisbee, a sprinkler and a mess all trip him, and none of them costs a heart
{ const mk = () => { const w = new World({ W: 1280, rand: rng(3) }); w.s.st = 'dizzy'; w.s.k = -99; w.props = []; w.p.x = 600; w.nextToy = 999; return w; }, run = (w, inp) => { let n = 0; for (let i = 0; i < 260; i++) { w.step(DT, inp ? inp(w, i) : {}); w.drain().forEach((e) => { if (e.type === 'trip') n++; }); } assert.equal(w.p.hearts, 3); return n; };
  const ball = (w) => w.toys.push({ k: 'tennis', side: 1, x: 900, y: 600, vx: -400, vy: 0, r: 30, a: 0, t: 0, wait: 0 }), fr = (w) => w.toys.push({ k: 'frisbee', side: 1, x: 800, y: 398, y0: 398, vx: -500, vy: 0, r: 46, a: 0, t: 0, wait: 0 });
  let w = mk(); ball(w); assert.equal(run(w), 1); w = mk(); ball(w); assert.equal(run(w, (q) => ({ jump: q.p.on && q.toys[0] && q.toys[0].x < 730 && q.toys[0].x > 600 })), 0); w = mk(); ball(w); run(w, (q, i) => ({ right: i < 3, swing: q.toys[0] && !q.toys[0].gone && q.toys[0].x < 720 })); assert.equal(w.bonus, TUNE.swat);
  w = mk(); fr(w); assert.equal(run(w), 0); w = mk(); fr(w); assert.equal(run(w, (q, i) => ({ jump: i === 10 })), 1); w = mk(); w.toys.push({ k: 'sprinkler', side: 0, x: 600, y: GROUND, h: 0, t: 0, wait: 0.1 }); assert.equal(run(w), 1); w = mk(); w.t = 200; w.nextCookie = w.nextPeanut = 999; w.props = w.make(0, true).filter((q) => q.k === 'mess'); w.props[0].x = 700; assert.equal(run(w, () => ({ right: true })), 1); console.log('tennis ball, frisbee, sprinkler, mess: ok'); }
// how long you have to get out from under a bite, against how long it takes him to run clear
for (const d of [0, 1]) { const w = new World({ W: 1280, rand: rng(3) }); w.t = d * TUNE.ramp; const warn = (w.T('windup') * (1 - TUNE.lockOn) + TUNE.lunge) / w.T('speed'), half = w.T('biteHalf') + 16, v = TUNE.run, esc = (v / 9000 / 2 + half / v) / w.T('speed'); console.log(d ? 'bite at full difficulty:' : 'bite at the start:', 'warning', warn.toFixed(2) + 's, needs', esc.toFixed(2) + 's, so', (warn - esc).toFixed(2) + 's to react'); assert(warn - esc > 0.4); }
// the extra obstacles turn up one at a time as the round goes on, each announced once
{ for (let seed = 1; seed <= 12; seed++) { const w = new World({ W: 1560 / ZOOM, rand: rng(seed) }), at = {}; while (w.t < 200) { w.p.inv = 1e9; w.p.hearts = 3; w.step(DT, {}); for (const e of w.drain()) if (e.type === 'new') { assert(!(e.k in at), e.k + ' announced twice'); at[e.k] = w.t; } }
  for (const k of ['tennis', 'frisbee', 'sprinkler']) assert(at[k] >= TUNE.arrive[k] && at[k] < TUNE.arrive[k] + 32, k + ' at ' + at[k]); assert(at.mess >= TUNE.arrive.mess && at.mess < 65, 'mess at ' + at.mess); const T = Object.values(at).sort((a, b) => a - b); assert(T[0] > 20, 'something turned up too soon'); if (seed === 1) console.log('new things arrive:', Object.entries(at).map(([k, t]) => k + ' ' + t.toFixed(0) + 's').join(', ')); } }
}

/* ---------------- the boss fights */
// which fight comes when: three dogs at every 10,000 and two mini fights in between. The bonus grows about as fast as it does for a very good player
{ const { soloAt } = require('../js/world.js'), order = [[5000, 'cookie'], [7500, 'peanut'], [10000, null], [15000, 'sebastian'], [17500, 'cookie'], [20000, null], [25000, 'peanut'], [27500, 'sebastian'], [30000, null], [35000, 'cookie']];
  for (const [m, who] of order) assert.equal(soloAt(m), who);
  const w = new World({ W: 1560 / ZOOM, rand: rng(4) }), seen = []; w.t = 100; w.bonus = 3900; w.p.x = w.R; for (let i = 0; i < 120 * 1500 && seen.length < order.length; i++) { w.p.inv = 9; w.p.hearts = 2; w.step(DT, {}); for (const e of w.drain()) { if (e.type === 'pack-gear') seen.push([w.mark, e.solo]); if (e.type === 'pack-won') assert.equal(w.p.hearts, e.solo && w.packs >= 3 ? 2 : 3); } if (w.pack && w.pack.st === 'fight' && w.pack.k > 1) for (const d of ['sebastian', 'cookie', 'peanut']) while (w.pack && w.pack.hp[d] > 0) w.packHit(d); if (!w.pack && !w.calling && i % 3 === 0) w.bonus += 1; }
  assert.deepEqual(seen, order, 'the fights came in the wrong order'); if (process.argv[2] !== 'pack') console.log('fights turn up in order:', seen.map(([m, q]) => m + ' ' + (q || 'ALL')).join(', ')); }

// start a moment before the fight at a score
function dropIn(w, at) { w.t = Math.min(TUNE.ramp, at / 40); w.mark = at; w.packs = Math.ceil(at / 10000) - 1; w.bonus = at - w.t * TUNE.perSecond - 25; w.met = new Set(Object.keys(TUNE.arrive)); w.nextCookie = w.nextPeanut = w.nextToy = 1e9; w.s.gap = 9; }

// the same players, dropped in just before the fight at score n: how often they win, how long it takes and what it costs them
function packs() { for (const n of (process.argv[3] || '5000,7500,10000,15000,20000,30000,40000,45000,70000,100000').split(',').map(Number)) for (const [name, b] of [kinds[4], kinds[5], ['clumsy + bat (350ms)', bots.player(0.35, true)]]) {
  let wins = 0, hurt = 0, time = 0, by = {}; const N = 80; for (let seed = 1; seed <= N; seed++) {
    const r = rng(seed), w = new World({ W: 1560 / ZOOM, rand: rng(seed + 50) }), m = {}; dropIn(w, n); let at = 0, won = false; while (!w.over && !won && w.t < 700) { w.step(DT, b(w, r, m)); for (const e of w.drain()) { if (e.type === 'pack-fight') at = w.t; if (e.type === 'hurt') { hurt++; by[e.by] = (by[e.by] || 0) + 1; } if (e.type === 'pack-won') won = true; } assert(Number.isFinite(w.s.x + w.p.x + w.p.vx)); assert(w.t < 690, 'fight ' + n + ' never ended: ' + (w.pack && w.pack.mv + w.pack.ph)); }
    if (won) { wins++; time += w.t - at; }
  }
  console.log('fight', n, name.padEnd(20), 'wins', String(Math.round(wins / N * 100)).padStart(3) + '%', ' lasts', wins ? (time / wins).toFixed(0) + 's' : '-', ' hearts lost', (hurt / N).toFixed(1), JSON.stringify(by));
} }
if (process.argv[2] === 'pack') packs(); else park();
