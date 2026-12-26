/* Plays the game with simple bots, without a browser: node test/bots.js
   Checks the rules hold and shows how long different kinds of player last. */
const { World, TUNE, GROUND } = require('../js/world.js');
const assert = require('assert');
function rng(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DT = 1 / 120;

const bots = {
  still: () => ({}),
  masher: (w, r, m) => { if (w.t > (m.n || 0)) { m.n = w.t + 0.3; m.i = { left: r() < 0.5 }; m.i.right = !m.i.left; } return Object.assign({ jump: r() < 0.02, swing: r() < 0.03 }, m.i); },
  // reacts late, only looks at the biggest danger
  player: (react, fight) => (w, r, m) => {
    const p = w.p, s = w.s, i = {}; m.log = m.log || []; m.log.push({ st: s.st, tx: s.tx, x: s.x, locked: s.locked, cookie: w.cookie && w.cookie.st, peanut: w.peanut && w.peanut.st, g: w.balls[0] && { x: w.balls[0].x, y: w.balls[0].y, vx: w.balls[0].vx, vy: w.balls[0].vy }, b: !!w.barks[0] });
    const o = m.log[Math.max(0, m.log.length - 1 - Math.round(react / DT))]; if (m.log.length > 200) m.log.shift();
    const go = (x) => { if (Math.abs(x - p.x) > 14) i[x < p.x ? 'left' : 'right'] = true; };
    if (o.st === 'windup' || o.st === 'lunge') { const away = p.x < o.tx ? -1 : 1, room = away < 0 ? p.x - w.L : w.R - p.x; const d = room < 150 ? -away : away; if (Math.abs(p.x - o.tx) < 170) { i[d < 0 ? 'left' : 'right'] = true; } }
    else if (o.peanut === 'inhale' || o.peanut === 'in' || o.b) { const c = w.props.filter((q) => q.cover && q.h > 105).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (c) go(c.x - c.cover / 2 - 40); }
    else if (o.g && Math.abs(p.x - o.g.x) < 230 && (o.g.x - p.x) * o.g.vx < 0) { const T = Math.abs(p.x - o.g.x) / Math.abs(o.g.vx), fy = o.g.y + o.g.vy * T + 750 * T * T; if (fight && Math.abs(p.x - o.g.x) < 170) { i.swing = r() < 0.15; } if (fy > p.y - 210) { if (T < 0.32 && p.on) i.jump = true; else i[o.g.vx > 0 ? 'right' : 'left'] = true; } else i[o.g.vx > 0 ? 'left' : 'right'] = true; }
    else if (fight && s.helmet <= 0 && ['smug', 'stuck', 'rise'].includes(o.st)) { go(s.x); if (Math.abs(s.x - p.x) < 110) { if (p.on && w.headY() < 420) i.jump = true; if (Math.abs(p.y - 104 - w.headY()) < 190) i.swing = r() < 0.2; } }
    else if (fight && o.cookie === 'in' && p.x < w.W * 0.3) { go(w.L); if (w.cookie && w.cookie.y < p.y - 200 && p.on) i.jump = true; if (p.x < w.L + 160) i.swing = r() < 0.1; }
    else go(w.W * 0.5 + Math.sin(w.t * 0.7) * 260);
    return i;
  },
};
function play(bot, seed, W, check) {
  const r = rng(seed), w = new World({ W, rand: rng(seed + 999) }), m = {}, cookies = [], peanuts = []; let hurt = 0;
  while (!w.over && w.t < 900) {
    w.step(DT, bot(w, r, m));
    for (const e of w.drain()) { if (e.type === 'cookie') cookies.push(w.t); if (e.type === 'peanut') peanuts.push(w.t); if (e.type === 'hurt') hurt++; }
    if (check) { assert(w.p.x >= w.L - 40 && w.p.x <= w.R + 1, 'x out of bounds ' + w.p.x); assert(w.p.y <= GROUND + 0.01); assert(w.p.hearts <= 3 && w.p.hearts >= 0); assert(w.meter >= 0 && w.meter < 100); assert(Number.isFinite(w.s.x + w.p.vx)); }
  }
  return { w, cookies, peanuts, hurt };
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const kinds = [['stands still', bots.still], ['button masher', bots.masher], ['slow (350ms)', bots.player(0.35, false)], ['decent (250ms)', bots.player(0.25, false)], ['decent + bat', bots.player(0.25, true)], ['sharp + bat (180ms)', bots.player(0.18, true)]];
for (const W of [1080, 1280, 1560]) {
  console.log('\nscreen width', W);
  for (const [name, b] of kinds) { const g = []; for (let k = 0; k < 60; k++) g.push(play(b, k + 1, W, true)); const t = g.map((x) => x.w.t), by = {}; g.forEach((x) => (by[x.w.killer] = (by[x.w.killer] || 0) + 1)); console.log(name.padEnd(22), 'median', med(t).toFixed(0).padStart(4) + 's', ' best', Math.max(...t).toFixed(0).padStart(4) + 's', ' score', String(med(g.map((x) => x.w.score))).padStart(5), ' bonks', (g.reduce((a, x) => a + x.w.bonks.sebastian + x.w.bonks.cookie + x.w.bonks.peanut, 0) / g.length).toFixed(1), JSON.stringify(by)); }
}
// the timetable the design asks for: Cookie every 15 s, Peanut half as often
{ const w = new World({ W: 1280, rand: rng(5) }), c = [], p = []; w.p.inv = 1e9; while (w.t < 200) { w.p.inv = 1e9; w.step(DT, {}); for (const e of w.drain()) { if (e.type === 'cookie') c.push(w.t); if (e.type === 'peanut') p.push(w.t); } } const gap = (a) => a.slice(1).map((x, i) => x - a[i]); gap(c).forEach((g) => assert(Math.abs(g - 15) < 0.05)); gap(p).forEach((g) => assert(Math.abs(g - 30) < 0.05)); console.log('\nCookie every 15s, Peanut every 30s: ok'); }
// a hit from Cookie's breath poisons for 10 s; a bark throws him to the left wall and costs exactly one heart
{ const w = new World({ W: 1280, rand: rng(9) }); w.s.st = 'dizzy'; w.s.k = -99; w.props = []; w.balls.push({ x: w.p.x - 120, y: w.p.y - 90, vx: 500, vy: 0, r: 44, left: 5, sq: 0, a: 0, k: 0, safe: 0 }); for (let i = 0; i < 90; i++) w.step(DT, {}); assert.equal(w.p.hearts, 2); assert(w.p.sick > 9); console.log('poison: ok'); }
{ const w = new World({ W: 1280, rand: rng(9) }); w.s.st = 'dizzy'; w.s.k = -99; w.props = []; w.p.x = 900; w.fire('peanut', { x: 1200, y: 400 }); let wall = false; for (let i = 0; i < 260; i++) { w.step(DT, {}); w.drain().forEach((e) => (wall = wall || e.type === 'wall')); } assert(wall); assert.equal(w.p.hearts, 2); assert(!w.p.knocked); console.log('bark knockback: ok'); }
// hiding: tall props stop a bark, the hydrant does not
for (const [k, safe] of [['doghouse', true], ['tower', true], ['tunnel', true], ['hydrant', false], ['bench', false]]) { const w = new World({ W: 1280, rand: rng(9) }); w.s.st = 'dizzy'; w.s.k = -99; w.props = w.props.concat(w.make(0, true), w.make(1, true), w.make(2, true)).filter((q) => q.k === k).slice(0, 1); w.props[0].x = 700; w.p.x = 700 - w.props[0].w / 2 - 40; w.fire('peanut', { x: 1200, y: 400 }); for (let i = 0; i < 200; i++) w.step(DT, {}); assert.equal(w.p.hearts === 3, safe, k); }
console.log('cover: ok');
// Cookie's breath is a ball: it keeps bouncing to a steady height, comes back off a wall, and finally pops
{ const w = new World({ W: 1280, rand: rng(3) }); w.props = []; w.s.st = 'dizzy'; w.s.k = -99; w.p.x = w.R; w.p.inv = 99; w.fire('cookie', { x: 90, y: 300 }); let n = 0, pop = false, turned = false; for (let i = 0; i < 1500 && !pop; i++) { w.step(DT, {}); if (w.balls[0]) { assert(w.balls[0].y <= GROUND - w.balls[0].r + 0.01); turned = turned || w.balls[0].vx < 0; } w.drain().forEach((e) => { if (e.type === 'bounce') n++; if (e.type === 'ball-pop') pop = true; }); } assert(pop && turned && n === 6, n + ' bounces'); console.log('bouncing breath: ok'); }
// batting it back at a dog counts as a bonk
{ const w = new World({ W: 1280, rand: rng(3) }); w.props = []; w.s.st = 'dizzy'; w.s.k = -99; w.p.x = 500; w.p.dir = -1; w.cookie = { st: 'blow', k: -9, show: 1, y: 420, side: -1, x: 96 }; w.balls.push({ x: 420, y: 520, vx: 300, vy: 0, r: 44, left: 5, sq: 0, a: 0, k: 0, safe: 0 }); w.step(DT, { swing: true }); for (let i = 0; i < 120; i++) w.step(DT, {}); assert.equal(w.bonks.cookie, 1); assert.equal(w.p.hearts, 3); assert.equal(w.bonus, TUNE.batted + TUNE.points.cookie); console.log('home run: ok'); }
