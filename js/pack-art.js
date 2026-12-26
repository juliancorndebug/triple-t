/* pack-art.js: what the pack fight looks like. The rules are in pack.js. */
(function () {
  const { INK, lerp, clamp, ease, rng, line, blob, oval, Fx, GROUND, H, TUNE, ZOOM, Cel } = T3, PACK = TUNE.pack, RED = '#e2503a', CREAM = '#fff6d8';
  const NAMES = { sebastian: 'SEBASTIAN', cookie: 'COOKIE', peanut: 'PEANUT' };
  // the little bluebirds that circle a dizzy head
  const bird = ['up', 'down'].map((wing) => new Cel('fxBird' + wing, [-44, -46, 44, 34], (c, r) => {
    blob(c, r, [[-20, 0], [-40, -10], [-38, 4], [-24, 9]], { fill: '#3f86c4', lw: 4.4 }); blob(c, r, [[-24, 0], [-8, -14], [12, -14], [22, 0], [10, 15], [-10, 15]], { fill: '#6cc0ee', lw: 5 }); oval(c, r, 3, 8, 12, 7, { fill: '#fff2d2', lw: 0 });
    oval(c, r, 18, -12, 14, 13, { fill: '#6cc0ee', lw: 5 }); blob(c, r, [[29, -14], [42, -9], [29, -5]], { fill: '#ffb52e', lw: 4 }); oval(c, r, 21, -14, 3.2, 4.4, { fill: INK, lw: 0, w: 0.4 });
    blob(c, r, wing === 'up' ? [[-10, -8], [-20, -38], [-2, -30], [8, -10]] : [[-12, -4], [-18, 24], [0, 18], [6, -2]], { fill: '#3f86c4', lw: 4.6 });
  }));
  // a rolling howl: a wave of pure noise
  const wave = new Cel('fxWave', [-104, -104, 84, 26], (c, r) => {
    blob(c, r, [[-96, 16], [-66, -8], [-40, -50], [2, -82], [44, -70], [54, -44], [30, -52], [14, -34], [30, -6], [62, 16]], { fill: '#8a6fe0', lw: 7 }); blob(c, r, [[-60, 8], [-32, -34], [2, -62], [26, -60], [2, -34], [12, 0], [24, 10]], { fill: '#c3b2ff', lw: 0 });
    for (const [x, y, q] of [[-34, -8, 34], [-14, -22, 30], [-52, 4, 22]]) line(c, r, [[x, y + 14], [x + 8, y - q * 0.4], [x + 30, y - q]], { lw: 5, ink: '#ffffff' }); for (const [x, y] of [[-88, -26], [-64, -52], [60, -86], [18, -98]]) oval(c, r, x, y, 7, 6, { fill: '#c3b2ff', lw: 4 });
  });
  const V = T3.View.prototype;

  V.packReact = function (e, w) {
    const mid = this.WW / 2, big = (text, x, y, size, fill, edge, life) => this.say(text, clamp(x, 200, this.WW - 200), y, size, fill || CREAM, { edge: edge || RED, life: life || 1 });
    switch (e.type) {
      case 'pack-gear': this.banner = null; this.shake = Math.max(this.shake, e.solo ? 4 : 8); break;
      case 'cue':
        if (e.what === 'growl') { this.shake = Math.max(this.shake, 9); big('GRRRRR!', e.x, 120, 76, '#ffd27a'); } else if (e.what === 'woof') { this.shake = Math.max(this.shake, 6); big('WOOF!', e.x - 90, 130 - Math.random() * 40, 82); } else if (e.what === 'cookie') { this.dust(e.x, 520, 6, 120); big('ARF!', e.x + 70, 270, 64, '#dff06a', '#3f6416'); }
        else if (e.what === 'peanut') { this.dust(e.x, 520, 6, 120); big('YIP!', e.x - 70, 270, 64, '#ffd6e4', '#a92558'); } else this.shake = Math.max(this.shake, 10); break;
      case 'pack-fight': this.shake = 14; big('FIGHT!', mid, 300, 150, '#ffce54', RED, 1.1); break;
      case 'move': if (e.solo) break; { const T = { fetch: ['STINK FETCH!', 'Jump it, or bat it at a dog'], bite: e.peanut && e.seb ? ['BARK AND BITE!', 'Hide, then run'] : e.peanut ? ['BIG BARK!', 'Hide on the left of something tall'] : ['BIG BITES!', 'Watch the red ring'], howl: ['GROUP HOWL!', 'Jump over the waves'], pile: [e.again ? 'ONE MORE TIME!' : 'DOGPILE!', 'Run to the green gap'] }[e.k]; this.warn(T[0], T[1], 0, '#ffce54'); break; }
      case 'yap': this.shake = Math.max(this.shake, 9); this.stars(e.x - 90, e.y + 20, 5, 240); big('RETURN TO SENDER!', e.x - 170, e.y - 130, 52, '#ffd6e4', '#a92558', 0.9); break;
      case 'howl': this.shake = Math.max(this.shake, 9); big('AROOOOO!', e.x, 150, 92, CREAM, '#5a4aa8', 1.4); break;
      case 'wave': this.dust(e.x, GROUND, 5, 60); this.shake = Math.max(this.shake, 5); break;
      case 'leap': this.shake = Math.max(this.shake, 10); this.dust(e.x, GROUND - 40, 10, 260); break;
      case 'whump': this.shake = 28; this.quake = 1; this.crack = 1; this.crackSeed = (Math.random() * 1e6) | 0; e.at.forEach((x) => { this.dust(x, GROUND, 9, 260); this.stars(x, GROUND - 120, 4, 340); }); big('WHUMP!', mid, 250, 110); break;
      case 'pack-hit': if (e.left <= 0 && !e.solo) { this.warn(NAMES[e.who] + ' IS DONE!', 'All tuckered out', 0, '#8cc863'); } break;
      case 'pack-won': if (e.solo) { this.warn({ cookie: 'GOOD GIRL, COOKIE!', peanut: 'GOOD GIRL, PEANUT!', sebastian: 'GOOD BOY, SEBASTIAN!' }[e.solo], '+' + e.points + (e.heart ? ' and a heart back' : ' points'), 0, '#ffce54'); this.banner.life = 2.4; this.cheer = 2.8; if (e.heart) this.beat[w.p.hearts - 1] = 1; } else { this.warn('YOU BEAT THE PACK!', '+' + e.points.toLocaleString('en-US') + ' and all your hearts back', 0, '#ffce54'); this.banner.life = 4.2; this.cheer = 5; this.beat = [1, 1, 1]; } this.pop = 1; for (let i = 0; i < (e.solo ? 10 : 26); i++) this.add({ kind: 'heart', x: e.x + (Math.random() - 0.5) * 500, y: e.y + 120, vx: (Math.random() - 0.5) * 420, vy: -260 - Math.random() * 420, g: 380, life: 1.6 + Math.random(), s: 0.4 + Math.random() * 0.45 }); this.stars(e.x, e.y, 16, 520); break;
      case 'pack-end': if (e.solo) break; { const T = { 1: ['HEARTS ARE HARDER NOW', 'They take twice as many bonks'], 2: ['TOUGHER HELMET!', 'Sebastian keeps it on for longer'], 3: ['NO HEARTS FROM BONKS', 'Beat the next pack to fill them up'] }[e.n]; if (T) { this.warn(T[0], T[1], 0, '#ffce54'); this.banner.life = 3; } break; }
    }
  };
  V.packUpdate = function (dt, w) { // the light goes down when they gear up, and comes back when you win
    const k = w.pack, on = k && !w.over ? (k.st === 'gear' ? (k.solo ? 0.28 : 0.5) : k.st === 'won' ? 0 : 0.16) : 0; this.dusk = (this.dusk || 0) + (on - (this.dusk || 0)) * (1 - Math.exp(-dt * 3)); if (this.dusk < 0.004) this.dusk = 0;
    if (k && k.st === 'won' && !w.over && Math.random() < dt * 9 && k.k < 4) this.add({ kind: 'heart', x: w.p.x + (Math.random() - 0.5) * 260, y: w.p.y - 150, vx: (Math.random() - 0.5) * 120, vy: -160 - Math.random() * 120, life: 1.1, s: 0.35 + Math.random() * 0.3 });
  };
  // Sebastian's face in the moments only the pack fight has
  V.packLook = function (w, o) {
    const s = w.s, k = s.k, t = this.t;
    switch (s.st) {
      case 'gear': if (s.mood === 'birds') { o.dizzy = o.pant = true; o.open = 0.2; o.mad = 0; o.tilt = Math.sin(t * 4) * 0.18; o.flop = Math.sin(t * 4) * 0.2; } else { const m = s.moodK; o.mad = 1; o.blink = false; if (s.mood === 'growl') { o.open = 0.14; o.shakeX = Math.sin(t * 72) * 4; o.flop = -0.2; } else { const u = clamp(1 - m / 0.45, 0, 1); o.open = s.mood === 'woof' || s.mood === 'ready' ? 0.95 * u : 0; o.flop = -0.6 * u; o.mad = 0.9; } } break;
      case 'watch': o.smile = o.pant = true; o.open = 0.26; o.mad = 0; o.tilt = Math.sin(t * 2.4) * 0.05; if (w.cookie || w.peanut) { const g = w.cookie || w.peanut; o.lx = clamp((g.x - s.x) / 300, -1, 1) * (s.face >= 0 ? 1 : -1); } break;
      case 'howl': o.open = 0.5 + Math.sin(t * 9) * 0.08; o.mad = 0; o.happy = true; o.tilt = 0.3; o.flop = 0.3; break;
      case 'flop': o.smile = o.pant = o.happy = true; o.open = 0.3; o.mad = 0; o.tilt = 0.12 + Math.sin(t * 2) * 0.04; break;
      case 'kiss': o.smile = true; o.mad = 0; o.happy = true; o.lick = (k * 1.9) % 1; break;
      case 'leap': o.mad = 0.7; o.open = 0.7; o.flop = -0.8; o.blink = false; break;
    }
  };
  // Cookie and Peanut, wherever they are. d: 'cookie' or 'peanut'
  V.guest = function (c, w, d, f) {
    const g = w[d], t = this.t, side = d === 'cookie' ? -1 : 1, art = d === 'cookie' ? T3.Cookie : T3.Peanut; if (!g || g.y < -650) return; const st = g.st; let mode = { inhale: 'inhale', blow: 'blow', howl: 'blow', dizzy: 'dizzy' }[st] || 'idle', z = 0.8, rot = 0, dy = Math.sin(t * 7) * 4, sx = 1, sy = 1;
    if (st === 'inhale') z *= 1 + ease.out(g.k) * 0.09; else if (st === 'blow') z *= 1.1; else if (st === 'dizzy') rot = Math.sin(t * 14) * 0.1 + 0.2; else if (st === 'howl') rot = 0.42 + Math.sin(t * 8) * 0.04;
    else if (st === 'tired') { dy = Math.sin(t * 15) * 5; sy = 1 + Math.sin(t * 15) * 0.02; rot = -0.06; } else if (st === 'down') { rot = -0.5; dy = Math.sin(t * 5) * 3; } else if (st === 'kiss') { rot = g.hop ? 0 : -0.1 + Math.sin(t * 13 + side) * 0.1; dy = g.hop ? -Math.abs(Math.sin(t * 13)) * 26 : 0; } else if (st === 'leap') { rot = Math.sin(t * 20) * 0.08; sy = 1.08; }
    if (g.land) { z *= 0.9; dy *= 0.4; if (g.y > 0) { c.fillStyle = 'rgba(40,24,14,.3)'; c.beginPath(); c.ellipse(g.x, GROUND + 6, 130, 14, 0, 0, 7); c.fill(); } }
    let fl = side; if (st === 'kiss') fl = w.p.x < g.x ? 1 : -1; else if (g.land) fl = w.p.x < g.x ? 1 : -1; // they draw facing left
    c.save(); c.translate(g.x, g.y + dy); c.scale(fl * z * sx, z * sy); if (rot) c.rotate(rot); art.draw(c, { i: f, t, mode, k: Math.min(1, g.k / 0.8) }); c.restore();
    if (st === 'dizzy') this.orbit(c, g.x, g.y - 120, 74, f); if (d === 'peanut' && st === 'inhale') this.suck(c, g, t); if (st === 'tired') this.sweat(c, g.x, g.y - 60, 110, f, t); if (w.pack && w.pack.st === 'fight' && st === 'tired') this.pointer(c, w, g.x, g.y - 178, t);
  };
  V.sweat = function (c, x, y, R, f, t) { const r = rng(40 + f % 3); for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i * 0.27) % 1, a = -1.57 + (i - 1.5) * 0.7; c.globalAlpha = 1 - u; oval(c, r, x + Math.cos(a) * (R + u * 50), y + Math.sin(a) * (R + u * 40) + u * u * 50, 7, 10, { fill: '#a9def5', lw: 3.6 }); } c.globalAlpha = 1; };
  V.pointer = function (c, w, x, y, t) { // bonk here!
    const r = rng(7), b = Math.abs(Math.sin(t * 7)) * 16; c.save(); c.translate(x, Math.max(y, 118) - b); blob(c, r, [[-13, -34], [13, -34], [13, -8], [32, -8], [0, 30], [-32, -8], [-13, -8]], { fill: '#ffce54', lw: 7, w: 1 }); if (w.pack.n === 1 || w.pack.solo || w.pack.seen[w.pack.mv] < 2) { c.translate(0, -58); Fx.lettering(c, 'BONK!', 42, CREAM); } c.restore();
  };
  // behind Triple T: the spots a dogpile will land on, and the gap
  V.packGround = function (c, w, f, t) {
    const k = w.pack; if (!k || !k.pile || k.ph < 1 || k.ph > 2 || w.over) return; const m = k.pile.m, wide = (w.R - w.L) / m, u = k.ph === 2 ? 1 : clamp(k.mk / PACK.pileWarn, 0, 1), y = GROUND + 6, on = Math.sin(t * (14 + u * 16)) > -0.2;
    for (const i of Object.values(k.pile.at)) { const x = w.L + wide * (i + 0.5), R = wide / 2 - 34; c.globalAlpha = 0.4 + u * 0.4; c.fillStyle = '#2a1208'; c.beginPath(); c.ellipse(x, y, R * (0.55 + u * 0.45), 16 + u * 12, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.lineWidth = 14; c.strokeStyle = INK; c.beginPath(); c.ellipse(x, y, R, 28, 0, 0, 7); c.stroke(); c.lineWidth = 7; c.strokeStyle = on ? '#ff4a36' : '#ffd27a'; c.stroke(); }
    const x = w.L + wide * (k.pile.gap + 0.5), R = wide / 2 - 10; c.globalAlpha = 0.32 + Math.sin(t * 9) * 0.1; const g = c.createLinearGradient(0, GROUND - 330, 0, GROUND + 20); g.addColorStop(0, 'rgba(180,255,120,0)'); g.addColorStop(1, 'rgba(190,255,110,1)'); c.fillStyle = g; c.fillRect(x - R, GROUND - 330, R * 2, 346); c.globalAlpha = 1;
    c.lineWidth = 14; c.strokeStyle = INK; c.beginPath(); c.ellipse(x, y, R, 28, 0, 0, 7); c.stroke(); c.lineWidth = 8; c.strokeStyle = '#a6e84c'; c.stroke(); const b = Math.abs(Math.sin(t * 8)) * 18; c.save(); c.translate(x, GROUND - 236 - b); c.scale(1.3, 1.3); blob(c, rng(8), [[-13, -34], [13, -34], [13, -8], [32, -8], [0, 30], [-32, -8], [-13, -8]], { fill: '#a6e84c', lw: 7, w: 1 }); c.translate(0, -62); Fx.lettering(c, 'HERE!', 50, CREAM, { edge: '#3f7a1c' }); c.restore();
  };
  // in front of Triple T: rolling howls, and dogs that landed
  V.packFront = function (c, w, f, t) {
    const k = w.pack; if (!k) return;
    for (const v of w.waves) { const d = Math.sign(v.vx); if (v.wait > 0) { const x = v.side < 0 ? (this.ins.l + 150) / ZOOM : this.WW - (this.ins.r + 150) / ZOOM, z = 1.1 + Math.sin(t * 18) * 0.08; c.save(); c.translate(x, 420); c.scale(z, z); Fx.lettering(c, 'JUMP!', 60, '#ffce54', { edge: RED }); c.restore(); } else { c.save(); c.translate(v.x - d * 6, GROUND + 6 + Math.sin(v.k * 24) * 3); c.scale(d * 0.95, 0.95 + Math.sin(v.k * 18) * 0.05); wave.draw(c, f); c.restore(); if ((v.k * 12 | 0) !== v.puff) { v.puff = v.k * 12 | 0; this.dust(v.x - d * 60, GROUND, 1, 20); } } }
    for (const d of ['cookie', 'peanut']) if (w[d] && w[d].land) this.guest(c, w, d, f);
    const s = w.s; if (s.st === 'gear' && s.mood === 'birds') this.birds(c, s.x, w.headY() - 158, 150, f, t); if (k.st === 'fight' && w.open('sebastian') && s.st === 'smug') this.pointer(c, w, s.x, w.headY() - 200, t); if (k.st === 'fight' && s.st === 'smug') this.sweat(c, s.x, w.headY() - 40, 160, f, t);
  };
  V.birds = function (c, x, y, R, f, t) { const q = [0, 1, 2, 3].map((i) => ({ a: t * 3 + i * 1.571, i })).sort((a, b) => Math.sin(a.a) - Math.sin(b.a)); for (const { a, i } of q) { c.save(); c.translate(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.3 + Math.sin(t * 9 + i) * 6); const z = 0.95 + Math.sin(a) * 0.2; c.scale(Math.sin(a) > 0 ? -z : z, z); bird[((t * 11 + i) | 0) % 2].draw(c, f); c.restore(); } };

  /* the big sign in the middle of the screen while they gear up */
  function icon(c, what, t, f) {
    const head = (d, x, y, z, mode) => { c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, 52, 0, 7); c.fillStyle = { sebastian: '#f29b2c', cookie: '#a5cc3c', peanut: '#f78fb3' }[d]; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(0, 0, 49, -3.4, 0.3); c.lineTo(80, 49); c.arc(0, 0, 49, 0.3, 2.84); c.lineTo(-90, -90); c.lineTo(90, -90); c.closePath(); c.clip(); c.scale(z, Math.abs(z)); if (d === 'sebastian') T3.Sebastian.head(c, { i: f, t, mad: 1, open: mode ? 0.5 : 0, lx: -0.3 }); else T3[d === 'cookie' ? 'Cookie' : 'Peanut'].draw(c, { i: f, t, mode: mode || 'idle', k: 1 }); c.restore(); };
    if (what.startsWith('mini-')) { const d = what.slice(5); c.save(); c.scale(1.18, 1.18); head(d, 0, 4, d === 'sebastian' ? 0.31 : 0.36, Math.sin(t * 5) > 0 ? 'blow' : undefined); c.restore(); }
    else if (what === 'all') { head('cookie', -136, 0, 0.36); head('sebastian', 0, -6, 0.31); head('peanut', 136, 0, 0.36); }
    else if (what === 'cookie') { head('cookie', -170, 0, -0.36, 'blow'); head('peanut', 170, 0, 0.36, 'blow'); const u = Math.abs(((t * 0.55) % 2) - 1), d = ((t * 0.55) % 2) < 1 ? -1 : 1; c.save(); c.translate(lerp(-92, 92, u), 18 - Math.abs(Math.sin(u * 9.42)) * 42); Fx.ball(c, f, { r: 27, vx: d * 300, vy: 0, a: t * 4, sq: 0 }, t); c.restore(); }
    else if (what === 'peanut') { head('peanut', 60, 0, 0.36, 'blow'); head('sebastian', 186, 0, 0.31, 'bite'); c.save(); c.translate(-110, 50); c.scale(0.5, 0.5); T3.Scene.drawProp(c, 'doghouse', f); c.restore(); c.save(); c.translate(-184, 52); c.scale(-0.2, 0.2); T3.TripleT.draw(c, { i: f, t, pose: 'hug', mood: 'scared' }); c.restore(); }
    else if (what === 'howl') { const j = Math.abs(Math.sin(t * 3.2)); c.save(); c.translate(0, 46 - j * 62); c.scale(-0.21, 0.21); T3.TripleT.draw(c, { i: f, t, pose: 'jump', mood: 'happy', air: true }); c.restore(); for (const s of [-1, 1]) { c.save(); c.translate(s * (150 - (t * 120) % 60), 48); c.scale(-s * 0.72, 0.72); wave.draw(c, f); c.restore(); } }
    else if (what === 'pile') { head('cookie', -180, -14, 0.34); head('peanut', 180, -14, 0.34); for (const x of [-180, 180]) { c.fillStyle = 'rgba(42,18,8,.55)'; c.beginPath(); c.ellipse(x, 54, 84, 12, 0, 0, 7); c.fill(); } c.lineWidth = 12; c.strokeStyle = INK; c.beginPath(); c.ellipse(0, 52, 76, 13, 0, 0, 7); c.stroke(); c.lineWidth = 6; c.strokeStyle = '#7fc832'; c.stroke(); c.save(); c.translate(0, 52); c.scale(0.21, 0.21); T3.TripleT.draw(c, { i: f, t, pose: 'cheer', mood: 'happy' }); c.restore(); }
    else if (what === 'heart') { c.save(); c.translate(0, 0); c.scale(1.7, 1.7); Fx.heart(c, rng(4), 1, true); c.restore(); line(c, rng(5), [[-62, 46], [62, -46]], { lw: 22 }); line(c, rng(5), [[-62, 46], [62, -46]], { lw: 11, ink: RED }); }
  }
  V.cards = function (c, w, t, f) {
    const k = w.pack; let at = k.k, i = 0; while (i < k.cards.length - 1 && at > k.cards[i][3]) { at -= k.cards[i][3]; i++; } let [what, big, small, life] = k.cards[i]; if (what === 'birds') { at -= 1.3; life -= 1.3; if (at < 0) return; } // the first sign waits, so you see the birds
    const z = ease.back(at / 0.3) * (1 - ease.in((at - life + 0.18) / 0.18)); if (z <= 0) return;
    const wide = k.solo ? 700 : 800, first = what === 'birds', high = first ? 190 : 262, seb = this.toScreen(w.L + (w.R - w.L) * 0.79, 0).x - 150, x = k.solo && k.solo !== 'sebastian' ? this.W / 2 : clamp(Math.min(this.W / 2, seb - wide / 2 + 60), this.ins.l + wide / 2 + 20, this.W / 2), y = this.ins.t + 144 + high / 2;
    c.save(); c.translate(x, y); c.scale(z, z); c.rotate(-0.012 + Math.sin(t * 2) * 0.004); const box = (g, col) => { c.beginPath(); if (c.roundRect) c.roundRect(-wide / 2 - g, -high / 2 - g, wide + g * 2, high + g * 2, 30 + g); else c.rect(-wide / 2 - g, -high / 2 - g, wide + g * 2, high + g * 2); c.fillStyle = col; c.fill(); };
    c.save(); c.translate(0, 9); box(9, 'rgba(18,10,7,.55)'); c.restore(); box(9, INK); box(0, first ? '#c8321f' : '#f8ebc8'); c.lineWidth = 4; c.strokeStyle = first ? '#ffce54' : '#d9b877'; c.beginPath(); if (c.roundRect) c.roundRect(-wide / 2 + 13, -high / 2 + 13, wide - 26, high - 26, 20); else c.rect(-wide / 2 + 13, -high / 2 + 13, wide - 26, high - 26); c.stroke();
    if (!first) { c.save(); c.translate(0, -high / 2 + 82); icon(c, what, t, f); c.restore(); } c.textAlign = 'center'; c.textBaseline = 'middle';
    let size = first ? 92 : 62; c.font = size + 'px Ranchers, Impact, serif'; const tw = c.measureText(big).width, room = wide - 76; if (tw > room) size *= room / tw; const by = first ? -20 : 50;
    c.save(); c.translate(0, by); if (first) Fx.lettering(c, big, size, '#ffce54'); else { c.font = size + 'px Ranchers, Impact, serif'; c.fillStyle = '#c8321f'; c.fillText(big, 0, 0); } c.restore();
    c.font = '37px Ranchers, Impact, serif'; c.fillStyle = first ? CREAM : INK; c.fillText(small, 0, first ? 52 : 100); c.restore();
  };
  // three faces, and how many bonks each still needs
  V.packHud = function (c, w, t, f) {
    const k = w.pack; if (!k || w.over) return; if (k.st === 'gear') return this.cards(c, w, t, f); if (k.st === 'won') return;
    const y = H - 44, step = 40 + k.max * 26 + 34, dogs = k.solo ? [k.solo] : ['cookie', 'sebastian', 'peanut'], x0 = this.W / 2 - (k.solo ? 0 : step) - 22; if (!this.faces || this.faces.S !== this.S) { this.faces = { S: this.S }; for (const d of T3.DOGS) { const cv = document.createElement('canvas'), q = 72 * this.S; cv.width = cv.height = Math.ceil(q); const g = cv.getContext('2d'); g.scale(this.S, this.S); g.translate(36, 36); g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fillStyle = { sebastian: '#f29b2c', cookie: '#a5cc3c', peanut: '#f78fb3' }[d]; g.fill(); g.save(); g.clip(); if (d === 'sebastian') { g.scale(0.19, 0.19); T3.Sebastian.head(g, { t: 1, mad: 0.8 }); } else { g.translate(4, 0); g.scale(0.22, 0.22); T3[d === 'cookie' ? 'Cookie' : 'Peanut'].draw(g, { t: 0.3, mode: 'idle' }); } g.restore(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); this.faces[d] = cv; } }
    c.save(); if (this.W < 1300) { const q = 0.84; c.translate(this.W / 2 * (1 - q) + 12, y * (1 - q)); c.scale(q, q); }
    dogs.forEach((d, i) => { const hp = Math.max(0, k.hp[d]), x = x0 + i * step - (k.max * 26) / 2; c.globalAlpha = hp ? 1 : 0.5; c.drawImage(this.faces[d], x - 36, y - 36, 72, 72); c.globalAlpha = 1; for (let j = 0; j < k.max; j++) { c.beginPath(); c.arc(x + 48 + j * 26, y, 9.5, 0, 7); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.fillStyle = j < hp ? '#ff5a46' : '#5d4c40'; c.fill(); } if (!hp) line(c, rng(3), [[x - 22, y + 20], [x + 22, y - 20]], { lw: 8, ink: '#8cc863' }); }); c.restore();
  };
})();
