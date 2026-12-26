/* render.js: turns the world into a cartoon. Holds everything that is only for show: shake, dust, falling trees, toxic haze. */
(function () {
  const { INK, lerp, clamp, ease, rng, line, blob, oval, Fx, GROUND, H, TUNE, ZOOM, TOP, BOT } = T3;
  const SEB_Y = 578, SIZE = 170 / 400;

  class View {
    constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d', { alpha: false }); this.bits = []; this.t = 0; this.shake = 0; this.quake = 0; this.tox = 0; this.haze = 0; this.crack = 0; this.yaw = 0; this.lx = 0; this.ly = 0; this.cheer = 0; this.cough = 0; this.coughT = 0; this.banner = null; this.iris = 1; this.irisTo = 1; this.beat = [0, 0, 0]; this.pop = 0; this.par = 0; this.helmet = 0; this.hud = false; this.title = 0; this.ins = { l: 0, r: 0, t: 0 }; this.cam = this.act = null; this.pups = []; this.rank = 0; this.rankK = 9; this.rise = this.shade = 0; this.seen = {}; }
    size(W, S, ins) { // W: the screen. WW: the park, which is wider
      this.W = W; this.WW = W / ZOOM; this.S = S; this.ins = ins; this.cv.width = Math.round(W * S); this.cv.height = Math.round(H * S);
      if (this.key !== W + '/' + S.toFixed(3)) { this.key = W + '/' + S.toFixed(3); this.L = T3.Scene.build(this.WW, S * ZOOM, TOP, BOT); if (!T3.scale || Math.abs(T3.scale / S - 1) > 0.12) T3.bakeAll(S); }
    }
    add(o) { this.bits.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, k: 0, life: 0.6, a: 0, va: 0, s: 1 }, o)); if (this.bits.length > 160) this.bits.shift(); }
    dust(x, y, n, spread, col) { for (let i = 0; i < n; i++) this.add({ kind: 'puff', x: x + (Math.random() - 0.5) * spread, y: y - Math.random() * 10, vx: (Math.random() - 0.5) * 260, vy: -30 - Math.random() * 70, life: 0.45 + Math.random() * 0.3, s: 13 + Math.random() * 15, col }); }
    stars(x, y, n, v) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; this.add({ kind: 'star', x, y, vx: Math.cos(a) * v * (0.5 + Math.random()), vy: Math.sin(a) * v * (0.5 + Math.random()) - 120, g: 900, va: (Math.random() - 0.5) * 14, life: 0.7 + Math.random() * 0.3, s: 11 + Math.random() * 10 }); } }
    say(text, x, y, size, fill, o) { this.add(Object.assign({ kind: 'text', text, x, y, size, fill, vy: -46, life: 1, a: (Math.random() - 0.5) * 0.16 }, o)); }
    warn(text, sub, side, col) { this.banner = { text, sub, side, col, k: 0, life: 2 }; }

    /* reactions to what just happened in the world */
    react(e, w) {
      const p = w.p;
      switch (e.type) {
        case 'jump': this.dust(e.x, e.y, 4, 40); break;
        case 'jump2': this.add({ kind: 'ring', x: e.x, y: e.y, life: 0.3, s: 46 }); break;
        case 'land': if (e.x != null) this.dust(e.x, e.y, 5, 60); break;
        case 'chomp': this.shake = Math.max(this.shake, 13); this.dust(e.x - 90, GROUND + 6, 6, 70); this.dust(e.x + 90, GROUND + 6, 6, 70); this.say('CHOMP!', clamp(e.x, 170, this.WW - 170), 300, 74, '#fff6d8', { edge: '#c8321f', life: 0.7 }); break;
        case 'bonk': this.shake = Math.max(this.shake, 10); this.cheer = 1.1; this.add({ kind: 'burst', x: e.x, y: e.y, life: 0.28, s: 100 }); this.stars(e.x, e.y, 10, 330); this.say('BONK!', clamp(e.x, 170, this.WW - 170), e.y - 40, 92, '#ffe14d', { edge: '#d8432f' }); this.say('+' + e.points + (e.meter ? '   heart +' + e.meter + '%' : ''), clamp(e.x, 220, this.WW - 220), e.y + 42, 40, '#fff6d8', { life: 1.4 }); break;
        case 'batted': this.cheer = 0.7; this.add({ kind: 'burst', x: e.x, y: e.y, life: 0.2, s: 60 }); this.say('HOME RUN!  +' + e.points, clamp(e.x, 220, this.WW - 220), e.y - 70, 46, '#ffe14d', { edge: '#4c7d1c' }); break;
        case 'clang': this.shake = Math.max(this.shake, 5); this.stars(e.x, e.y, 5, 220); this.say('CLANG!', e.x, e.y - 50, 58, '#e8f0f2', { edge: '#5c6a70', life: 0.7 }); break;
        case 'hurt': this.shake = Math.max(this.shake, 15); this.beat[Math.max(0, e.hearts)] = 1; this.stars(e.x, e.y, 6, 260); break;
        case 'poison': for (let i = 0; i < 12; i++) this.add({ kind: 'puff', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 520, vy: (Math.random() - 0.5) * 420, life: 0.6, s: 20 + Math.random() * 20, col: '#a5cc3c' }); this.say('EWWW!', clamp(e.x, 150, this.WW - 150), e.y - 90, 70, '#dff06a', { edge: '#3f6416' }); this.coughT = 0.25; break;
        case 'toy': this.seen[e.k] = (this.seen[e.k] || 0) + 1; break;
        case 'trip': this.stars(e.x, e.y, 6, 260); if (e.by === 'sprinkler') for (let i = 0; i < 10; i++) this.add({ kind: 'drop', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 460, vy: -120 - Math.random() * 380, g: 1500, life: 0.7, s: 7 + Math.random() * 7 }); this.say({ tennis: 'OOF!', frisbee: 'FWAP!', sprinkler: 'SPLOOSH!', mess: 'EW, SQUISH!' }[e.by], clamp(e.x, 190, this.WW - 190), e.y - 100, 60, '#fff6d8', { edge: e.by === 'sprinkler' ? '#2f78a8' : e.by === 'mess' ? '#7a4a24' : '#c8321f', life: 0.9 }); break;
        case 'bump': this.stars(e.x, e.y - 50, 3, 150); break;
        case 'swat': this.add({ kind: 'burst', x: e.x, y: e.y, life: 0.2, s: 50 }); this.say('+' + e.points, clamp(e.x, 120, this.WW - 120), e.y - 60, 52, '#ffe14d', { edge: '#4c7d1c' }); break;
        case 'bounce': this.dust(e.x, Math.min(e.y + 40, GROUND), 3, 40, '#bfdc63'); break;
        case 'ball-pop': for (let i = 0; i < 9; i++) this.add({ kind: i % 3 ? 'puff' : 'fish', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 380, vy: -Math.random() * 260, g: i % 3 ? 0 : 900, va: 6, life: 0.6, s: i % 3 ? 22 : 0.6, col: '#a5cc3c' }); break;
        case 'cookie': this.warn('STINK ALERT!', "Cookie's breath: dodge it or bat it back", -1, '#c9ea4e'); break;
        case 'cookie-inhale': this.coughT = Math.min(this.coughT || 9, 0.15); break;
        case 'peanut': this.warn('BIG BARK COMING!', 'Hide on the left of something tall', 1, '#ffc23d'); break;
        case 'new': { const [a, b] = { hurdle: ['HURDLES!', 'Jump over them'], hydrant: ['FIRE HYDRANT!', 'Jump over it'], tennis: ['TENNIS BALLS!', 'Jump over them or bat them away'], mess: ['WATCH YOUR STEP!', 'Somebody left a surprise'], frisbee: ['FRISBEES!', 'Keep your feet on the ground'], sprinkler: ['SPRINKLERS!', 'Step away when one pops up'] }[e.k]; if (!this.banner || this.banner.k > 1.4) this.warn(a, b, 0, '#ffce54'); break; }
        case 'peanut-inhale': this.rumble = 1; break;
        case 'peanut-blow': this.rumble = 0; this.shake = 30; this.quake = 1; this.crack = 1; this.crackSeed = (Math.random() * 1e6) | 0; this.topple(); break;
        case 'bark-block': this.dust(e.x, e.y, 5, 60); break;
        case 'barked': this.stars(e.x, e.y, 8, 380); break;
        case 'wall': this.shake = 24; this.add({ kind: 'burst', x: e.x + 14, y: e.y, life: 0.3, s: 120 }); this.say('SPLAT!', 190, e.y - 120, 80, '#fff6d8', { edge: '#c8321f' }); this.dust(e.x, e.y, 8, 60); break;
        case 'heart': case 'spare': this.pop = 1; for (let i = 0; i < 7; i++) this.add({ kind: 'heart', x: e.x, y: e.y + 40, vx: (Math.random() - 0.5) * 300, vy: -220 - Math.random() * 200, g: 420, life: 1, s: 0.4 + Math.random() * 0.3 }); this.say(e.type === 'heart' ? 'HEART BACK!' : 'BONUS +' + e.points, clamp(e.x, 230, this.WW - 230), e.y - 20, 62, '#ff8a80', { edge: '#8c1c1c', life: 1.4 }); break;
        case 'shuffle': e.props.forEach((q) => this.dust(q.x, GROUND - q.h * 0.4, 8, 120)); break;
        case 'prop': this.dust(e.x, GROUND, 7, e.w); this.shake = Math.max(this.shake, 5); break;
        case 'helmet': this.helmet = 1; break;
        case 'over': this.shake = 22; break;
        default: this.packReact(e, w);
      }
    }
    topple() { // the wave rolls right to left, so the trees go down in that order
      const pick = (near, n) => this.L.trees.filter((q) => q.st === 'up' && q.near === near).sort(() => Math.random() - 0.5).slice(0, n);
      pick(true, 2).concat(pick(false, 2)).forEach((q) => { q.st = 'wait'; q.t = 0.1 + (1 - q.x / this.WW) * 0.7; });
    }
    update(dt, w) {
      this.t += dt; const p = w.p, s = w.s, k = (r) => 1 - Math.exp(-dt * r); this.packUpdate(dt, w);
      this.shake *= Math.exp(-dt * 5.5); this.quake *= Math.exp(-dt * 1.9); this.crack = Math.max(0, this.crack - dt / 5); this.cheer = Math.max(0, this.cheer - dt); this.pop = Math.max(0, this.pop - dt * 1.6); this.helmet = Math.max(0, this.helmet - dt * 2.4);
      this.beat = this.beat.map((v) => Math.max(0, v - dt * 1.4)); if (!w.peanut) this.rumble = 0; if (this.rumble) this.shake = Math.max(this.shake, 3 + 7 * clamp(w.peanut.k, 0, 1));
      const sick = p.sick > 0 && !w.over; this.tox += ((sick ? Math.min(1, p.sick / 1.4) : 0) - this.tox) * k(5);
      const ck = this.hud && w.cookie && !(w.pack && !['inhale', 'blow'].includes(w.cookie.st)) && w.cookie; this.haze += (((ck && ck.st !== 'out' && ck.st !== 'dizzy') || (this.hud && w.balls.length) ? (ck && ck.st === 'inhale' ? 1 : 0.7) : 0) - this.haze) * k(2.4);
      this.cough = Math.max(0, this.cough - dt); if (sick) { this.coughT -= dt; } else if (this.coughT > 0 && this.coughT < 5) this.coughT -= dt; if (this.coughT <= 0 && this.coughT > -5 && (sick || this.haze > 0.3)) { this.cough = 0.34; this.coughT = sick ? 0.95 + Math.random() * 0.7 : -9; this.onCough && this.onCough(sick); for (let i = 0; i < 3; i++) this.add({ kind: 'puff', x: p.x + p.dir * 34, y: p.y - 92, vx: p.dir * (90 + Math.random() * 120), vy: -30 + Math.random() * 40, life: 0.45, s: 9 + Math.random() * 8, col: '#a5cc3c' }); }
      if (!sick && this.coughT <= -5) this.coughT = 9;
      if (this.hud) { const q = T3.titleFor(w.score).i; if (w.t < 1) { this.rank = 0; this.rankK = 9; } else if (q > this.rank) { this.rank = q; this.rankK = 0; this.onTitle && this.onTitle(); } this.rankK += dt; } // a new title: it takes the clock's place for a moment
      if (this.banner) { this.banner.k += dt; if (this.banner.k > this.banner.life) this.banner = null; }
      this.yaw += ((s.st === 'psych' ? s.look : clamp((p.x - s.x) / 500, -0.6, 0.6)) - this.yaw) * k(16);
      this.par += (clamp((p.x / this.WW - 0.5) * -34, -17, 17) - this.par) * k(3);
      // Triple T keeps his eye on whatever is about to get him
      let tx = s.x, ty = w.headY(); if (w.balls[0]) { tx = w.balls[0].x; ty = w.balls[0].y; } else if (w.peanut && w.peanut.st !== 'out') { tx = w.peanut.x; ty = w.peanut.y; } else if (w.cookie && w.cookie.st !== 'out') { tx = w.cookie.x; ty = w.cookie.y; }
      const d = Math.hypot(tx - p.x, ty - p.y + 110) || 1; this.lx += ((tx - p.x) / d - this.lx) * k(9); this.ly += ((ty - p.y + 110) / d - this.ly) * k(9);
      for (const b of this.bits) { b.k += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; if (b.kind === 'puff') { b.vx *= Math.exp(-dt * 4); b.vy *= Math.exp(-dt * 3); } } this.bits = this.bits.filter((b) => b.k < b.life);
      if (p.on && Math.abs(p.vx) > 250 && ((this.t * 9) | 0) !== this.step) { this.step = (this.t * 9) | 0; this.dust(p.x - p.dir * 20, p.y, 1, 10); }
      for (const q of this.L.trees) {
        if (q.st === 'wait') { q.t -= dt; if (q.t <= 0) { q.st = 'fall'; q.v = 0.5; } } else if (q.st === 'fall') { q.v += (1.2 + Math.sin(q.a) * 9) * dt; q.a += q.v * dt; if (q.a >= 1.5) { q.a = 1.5; if (q.v > 1.2) { q.v *= -0.28; this.dust(q.x - 120, q.y, 5, 160, '#e6dcb4'); } else { q.st = 'down'; q.t = 7 + Math.random() * 5; } } } else if (q.st === 'down') { q.t -= dt; if (q.t <= 0) { q.st = 'rise'; q.t = 0; } } else if (q.st === 'rise') { q.t += dt; q.a = 1.5 * (1 - ease.back(q.t / 0.7)); if (q.t > 0.7) { q.st = 'up'; q.a = 0; } }
      }
      this.iris += clamp(this.irisTo - this.iris, -dt * 2.1, dt * 2.1);
    }

    /* ------------------------------------------------ painting */
    draw(w) {
      const c = this.c, t = this.t, S = this.S, L = this.L, W = this.WW, sw = this.W, f = (t * 9) | 0, p = w.p, s = w.s, still = T3.calm;
      const sh = still ? 0 : this.shake, ox = Math.sin(t * 71) * sh * 0.8 + Math.sin(t * 43) * sh * 0.4, oy = Math.cos(t * 83) * sh * 0.8, gy = still ? 0 : Math.abs(Math.sin(t * 26)) * this.quake * 20;
      const img = (k, x, y, W2, H2) => c.drawImage(k, x, y, W2 || k.width / L.s, H2 || k.height / L.s);
      c.setTransform(S, 0, 0, S, 0, 0);
      if (this.tox > 0.02 && !still) { c.translate(sw / 2, H / 2); c.rotate(Math.sin(t * 1.9) * 0.012 * this.tox); c.scale(1 + 0.03 * this.tox + Math.sin(t * 2.6) * 0.01 * this.tox, 1 + 0.03 * this.tox); c.translate(-sw / 2, -H / 2); }
      this.lens(c);
      img(L.sky, 0, TOP);
      for (const [x0, y, v, z] of [[0.1, 30, 9, 1], [0.6, 84, 6, 0.8], [1.05, 12, 12, 0.7]]) { const x = ((x0 * W + t * v) % (W + 560)) - 520; c.globalAlpha = 0.92; img(L.cloud, x, y, 520 * z, 170 * z); } c.globalAlpha = 1;
      c.save(); c.translate(ox * 0.4 + this.par * 0.5, oy * 0.4);
      const trees = (near) => { for (const q of L.trees) if (q.near === near) { c.save(); c.translate(q.x, q.y); c.fillStyle = 'rgba(50,62,30,.28)'; if (near) { c.beginPath(); c.ellipse(-q.a * 90, 2, 40 + q.a * 90, 8, 0, 0, 7); c.fill(); } c.rotate(-q.a + Math.sin(t * 1.1 + q.x) * 0.012 + this.shake * 0.0026 * Math.sin(t * 50 + q.x)); c.scale(q.k, q.k); img(L.tree[q.art], -100, -262, 200, 270); c.restore(); } };
      trees(false); c.restore();
      c.save(); c.translate(ox * 0.6 + this.par, oy * 0.6 - gy * 0.3); img(L.back, -30, TOP); trees(true); c.restore();
      c.save(); c.translate(ox, oy);
      const front = ['lunge', 'stuck', 'rise'].includes(s.st), hd = this.headLook(w);
      this.seb(c, w, f, hd, front, gy);
      for (const q of this.pups) { c.save(); c.translate(q.x, q.y + Math.sin(t * 6 + q.fl) * 4); c.scale(q.fl * 0.92, 0.92); q.art.draw(c, { i: f, t, mode: 'idle', k: 0 }); c.restore(); }
      c.save(); c.translate(0, -gy * 0.6); img(L.ground, -40, TOP); if (this.crack > 0) this.cracks(c); c.restore();
      for (const d of ['cookie', 'peanut']) if (w[d] && !w[d].land) this.guest(c, w, d, f);
      for (const q of w.props) { c.save(); c.translate(q.x, GROUND + 6 - q.up - gy * 0.9); if (q.up <= 0) { c.fillStyle = 'rgba(40,24,14,.26)'; c.beginPath(); c.ellipse(0, 4, q.w * 0.56, 10, 0, 0, 7); c.fill(); } const b = Math.sin(q.wob * 13) * q.wob * 0.06; c.scale(1 + b, 1 - b); c.rotate(Math.sin(q.wob * 20) * q.wob * 0.025); if (q.flat) c.scale(1.35, 0.28); T3.Scene.drawProp(c, q.k, f); c.restore(); }
      if (s.st === 'windup' || s.st === 'lunge') { // the shadow of the head, growing on the ground
        const k = s.st === 'lunge' ? 1 : clamp(s.k / w.T('windup'), 0, 1), x = s.locked ? s.tx : s.x; c.globalAlpha = 0.16 + k * 0.32; c.fillStyle = '#2a1208'; c.beginPath(); c.ellipse(x, GROUND + 6, 70 + k * 62, 15 + k * 9, 0, 0, 7); c.fill(); c.globalAlpha = 1;
        if (s.locked) { // he has picked his spot: this ring is exactly where it hurts
          const R = w.T('biteHalf') + 16, on = Math.sin(t * 26) > -0.2; c.lineWidth = 15; c.strokeStyle = INK; c.beginPath(); c.ellipse(x, GROUND + 6, R, 27, 0, 0, 7); c.stroke(); c.lineWidth = 8; c.strokeStyle = on ? '#ff4a36' : '#ffd27a'; c.stroke(); c.globalAlpha = 0.3; c.fillStyle = '#ff4a36'; c.fill(); c.globalAlpha = 1; } }
      this.packGround(c, w, f, t);
      if (!front) this.hero(c, w, f); else if (s.x) { this.hero(c, w, f); this.head(c, w, f, hd); }
      for (const b of w.balls) { const y = GROUND + 6; c.globalAlpha = 0.24; c.fillStyle = '#2f4a10'; c.beginPath(); c.ellipse(b.x, y, b.r * clamp(1.2 - (y - b.y) / 700, 0.4, 1.1), 8, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.save(); c.translate(b.x, b.y); Fx.ball(c, f, b, t); c.restore(); }
      this.toys(c, w, f, t); this.packFront(c, w, f, t);
      for (const b of w.barks) Fx.bark(c, f, b, t);
      if (s.st === 'dizzy') this.orbit(c, s.x, w.headY() - 176, 120, f);
      this.particles(c, f);
      const dark = Math.max(this.shade * 0.7, this.dusk || 0); if (dark > 0) { c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(84,58,70,${dark})`; c.fillRect(-60, TOP - 60, W + 120, BOT - TOP + 120); c.globalCompositeOperation = 'source-over'; }
      c.save(); c.translate(this.par * -1.6, 0); img(L.front, 0, TOP); c.restore();
      c.restore();
      c.setTransform(S, 0, 0, S, 0, 0);
      this.toxic(c, w, t, f);
      img(L.vig, 0, 0, sw, H); this.film(c, t);
      if (this.hud) { this.gauges(c, w, t, f); this.packHud(c, w, t, f); } if (this.banner && this.hud) this.sign(c, t);
      if (this.title > 0) this.titleCard(c, t);
      if (this.iris < 1) this.irisOut(c);
      if (this.nap) this.lens(c); if (this.nap) for (let i = 0; i < 3; i++) { const u = (this.nap * 0.35 + i / 3) % 1; c.save(); c.globalAlpha = Math.sin(u * Math.PI); c.translate(s.x + 90 + u * 110 + Math.sin(u * 9) * 14, w.headY() - 90 - u * 130); c.rotate(0.2); Fx.lettering(c, 'Z', 40 + u * 56, '#fff6d8'); c.restore(); }
    }
    // where the camera is: pulled back to see the whole park, unless the title screen or the film says otherwise
    get view() { const q = this.cam || { z: ZOOM, x: this.WW / 2, y: (TOP + BOT) / 2 }, hw = this.W / 2 / q.z, hh = H / 2 / q.z; return { z: q.z, x: clamp(q.x, hw, this.WW - hw), y: clamp(q.y, TOP + hh, BOT - hh) }; }
    lens(c) { const q = this.view; c.translate(this.W / 2, H / 2); c.scale(q.z, q.z); c.translate(-q.x, -q.y); }
    toScreen(x, y) { const q = this.view; return { x: this.W / 2 + (x - q.x) * q.z, y: H / 2 + (y - q.y) * q.z }; }
    titleCard(c, t) {
      const x = this.ins.l + (this.W - this.ins.l) * 0.31, y = 196 + this.ins.t * 0.5, k = ease.back(this.title); c.save(); c.translate(x, y); c.scale(k, k);
      const L = 'TRIPLE T', w = [84, 88, 56, 84, 74, 74, 38, 86], sum = w.reduce((a, b) => a + b); let q = -sum / 2;
      for (const pass of [0, 1]) { q = -sum / 2; L.split('').forEach((ch, i) => { const X = q + w[i] / 2, u = X / (sum / 2); q += w[i]; c.save(); c.translate(X, u * u * 26 + Math.sin(t * 3 + i * 0.7) * 4); c.rotate(u * 0.13); c.font = '168px Ranchers, Impact, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (!pass) { c.lineWidth = 46; c.strokeStyle = INK; c.strokeText(ch, 0, 12); } else { c.lineWidth = 22; c.strokeStyle = '#c8321f'; c.strokeText(ch, 0, 0); c.lineWidth = 8; c.strokeStyle = '#ffce54'; c.strokeText(ch, 0, 0); c.fillStyle = '#fff6d8'; c.fillText(ch, 0, 0); } c.restore(); }); }
      c.translate(0, 134); c.rotate(-0.035); c.font = "66px 'Oleo Script', cursive"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 20; c.strokeStyle = INK; c.strokeText('at the Dog Park', 0, 4); c.fillStyle = '#ffce54'; c.fillText('at the Dog Park', 0, 0); c.restore();
    }

    headLook(w) {
      const s = w.s, t = this.t, k = s.k, o = { i: (t * 9) | 0, t, mad: 0.6, open: 0, yaw: 0, lx: clamp((w.p.x - s.x) / 260, -1, 1), ly: 0.6, blink: (t % 3.7) < 0.12 };
      if (this.nap) return { i: (this.nap * 4) | 0, t: this.nap, sleep: true, open: 0, flop: Math.sin(this.nap * 1.6) * 0.05 };
      const dir = s.face >= 0 ? 1 : -1; o.yaw = this.yaw * dir; o.lx *= dir;
      switch (s.st) {
        case 'stalk': o.mad = 0.78; break;
        case 'psych': o.mad = 0.5; o.lx = s.look * dir; o.ly = 0; o.blink = false; break;
        case 'windup': { const u = clamp(k / w.T('windup'), 0, 1); o.mad = 1; o.open = 0.12 + u * 0.4; o.blink = false; o.shakeX = Math.sin(t * 70) * 3 * u; o.flop = -0.25 * u; break; }
        case 'lunge': o.mad = 1; o.open = 1; o.flop = -0.5; break;
        case 'stuck': o.mad = 1; o.open = Math.max(0, 0.3 - k * 3); o.chew = Math.sin(t * 40) * 2; o.flop = 0.12; break;
        case 'rise': o.mad = 0.3; o.smile = true; break;
        case 'smug': // grin, lick, pant
          o.smile = true; o.mad = 0; o.ly = 0; if (w.over || k > 1.05) { o.open = 0.3 + Math.sin(t * 17) * 0.05; o.pant = true; o.happy = w.over; } else if (k > 0.4) { o.lick = clamp((k - 0.4) / 0.6, 0, 1); } else o.happy = true; break;
        case 'title': { // on the title screen he just keeps licking his lips
          const u = k % 2.6; o.smile = true; o.mad = 0.25; o.ly = 0.9; o.lx = clamp((w.p.x - s.x) / 160, -1, 1) * dir; if (u < 0.85) o.lick = u / 0.85; else if (u > 1.15 && u < 2) o.lick = 1 - (u - 1.15) / 0.85; break; }
        case 'dizzy': o.dizzy = true; o.pant = true; o.open = 0.22; o.mad = 0; o.tilt = Math.sin(t * 5) * 0.16; o.flop = Math.sin(t * 5) * 0.2; break;
        default: this.packLook(w, o);
      }
      return o;
    }
    seb(c, w, f, hd, headless, gy) {
      const s = w.s, face = Math.abs(s.face) < 0.2 ? 0.2 * (s.face < 0 ? -1 : 1) : s.face, bx = s.x + 70 * face, bob = ['smug', 'dizzy', 'title', 'flop'].includes(s.st) ? Math.sin(this.t * (s.st === 'smug' ? 17 : 5)) * 3 : 0;
      c.save(); c.translate(bx, SEB_Y - gy * 0.4 + this.rise + (s.air || 0)); c.scale(face, 1);
      const walk = s.x * 0.026 * (s.face > 0 ? -1 : 1), sq = s.st === 'windup' ? -0.25 : s.st === 'stuck' ? 0.55 : s.st === 'flop' ? 0.7 : s.st === 'leap' ? -0.4 : 0.04 * Math.sin(this.t * 4);
      T3.Sebastian.draw(c, Object.assign({}, hd, { walk, moving: s.moving, squash: sq, headless, hx: hd.shakeX || 0, hy: w.headY() - 258 + bob }));
      if (!headless && (s.helmet > 0)) { c.translate(T3.Sebastian.HEAD.x + (hd.shakeX || 0), T3.Sebastian.HEAD.y + w.headY() - 258 + bob - 96 - this.helmet * 160); c.rotate(-0.05 + Math.sin(this.t * 9) * 0.02 + this.helmet * 0.6); Fx.bowl(c, rng(800 + f % 3), face < 0 ? -1 : 1); }
      c.restore();
    }
    head(c, w, f, hd) { // out in front of everyone, mid-bite
      const s = w.s, y = w.headY(), face = s.face >= 0 ? 1 : -1, z = lerp(1, 1.3, clamp(s.drop, 0, 1)), bx = s.x + 70 * face;
      if (s.drop > 0.1) T3.Sebastian.neck(c, f % 3, bx + 10 * face, SEB_Y - 236, s.x, y - 40, lerp(60, 118, clamp(s.drop, 0, 1)));
      c.save(); c.translate(s.x, y); const q = s.st === 'stuck' ? Math.max(0, 0.16 - s.k) * 1.4 : s.st === 'lunge' ? -0.1 : 0; c.scale(face * z * (1 + q), z * (1 - q)); T3.Sebastian.head(c, hd);
      if (s.helmet > 0) { c.translate(0, -96); Fx.bowl(c, rng(800 + f % 3), face); } c.restore();
    }
    hero(c, w, f) {
      const p = w.p, s = w.s, t = this.t, sick = p.sick > 0;
      let floor = GROUND; for (const q of w.props) if (q.ledge && q.up <= 0 && Math.abs(p.x - q.x) < q.ledge / 2 + 12 && p.y <= GROUND - q.h + 2) floor = Math.min(floor, GROUND - q.h);
      const hgt = clamp(1 - (floor - p.y) / 420, 0.35, 1); c.fillStyle = 'rgba(40,20,10,.34)'; c.beginPath(); c.ellipse(p.x, floor + 5, 38 * hgt, 8 * hgt, 0, 0, 7); c.fill();
      if (p.inv > 0 && !w.over && !p.knocked && p.inv < TUNE.invulnerable - 0.3 && (t * 14 | 0) % 2) c.globalAlpha = 0.4;
      const near = Math.abs(p.x - s.x) < 230, danger = (s.st === 'windup' || s.st === 'lunge') && near;
      let pose = 'idle', mood = sick ? 'sick' : 'ok', rot = 0, k = 0;
      if (w.over) { pose = 'hurt'; mood = 'hurt'; rot = p.y < GROUND ? t * 5 : 1.35; }
      else if (p.knocked) { pose = 'hurt'; mood = 'hurt'; rot = -t * 15; }
      else if (p.trip > 0) { pose = 'hurt'; mood = 'hurt'; rot = (p.vx < 0 ? -1 : 1) * (1 - p.trip / TUNE.trip) * 6.283; }
      else if (p.swing > 0) { pose = 'swing'; k = 1 - p.swing / TUNE.swing; if (!sick) mood = 'fun'; }
      else if (p.inv > TUNE.invulnerable - 0.4) { pose = 'hurt'; mood = 'hurt'; }
      else if (!p.on) { if (p.spin > 0) { pose = 'spin'; rot = p.dir * (1 - p.spin / 0.38) * 6.283; } else pose = p.vy < 0 ? 'jump' : 'fall'; }
      else if (Math.abs(p.vx) > 45) pose = 'run'; else if (this.cheer > 0) pose = 'cheer'; else if (danger || s.st === 'title' || (w.peanut && w.peanut.st === 'inhale')) pose = 'hug';
      if (!sick && mood === 'ok') { if (this.cheer > 0) mood = 'happy'; else if (danger || (s.st === 'title' && s.k % 5.2 > 3) || (w.peanut && w.peanut.st === 'inhale')) mood = 'scared'; }
      const act = this.act; if (act) { pose = act.pose || pose; mood = act.mood; }
      c.save(); c.translate(p.x + (this.cough > 0 ? Math.sin(t * 60) * 3 : 0), p.y + 5);
      if (rot) { c.translate(0, -84); c.rotate(rot); c.translate(0, 84); } c.scale(SIZE * -p.dir, SIZE);
      T3.TripleT.draw(c, { i: f, t, pose, mood, k, air: !p.on, walk: p.x * 0.034 * p.dir, lx: (act ? act.lx : this.lx) * -p.dir, ly: act ? act.ly : this.ly, blink: !(act && act.ly < -0.3) && (t % 2.9) < 0.11, cough: this.cough > 0.1, sweat: near && s.st === 'psych' });
      c.restore(); c.globalAlpha = 1;
      if (p.swing > 0 && k > 0.16 && k < 0.8) { // whoosh
        c.save(); c.translate(p.x, p.y - 100); c.scale(p.dir, 1); const a1 = lerp(-2.2, 1.5, ease.out((k - 0.12) / 0.6)), a0 = Math.max(-2.2, a1 - 1.9); c.lineCap = 'round';
        for (const [R, lw, col] of [[112, 26, 'rgba(255,246,216,.85)'], [98, 9, 'rgba(255,206,84,.9)'], [126, 5, INK]]) { c.beginPath(); c.arc(0, 0, R, a0 + (lw > 20 ? 0.12 : 0), a1); c.lineWidth = lw * (1 - k * 0.5); c.strokeStyle = col; c.stroke(); } c.restore(); }
    }
    // tennis balls, frisbees and sprinklers, and the little sign that says one is on its way
    toys(c, w, f, t) {
      for (const o of w.toys) {
        if (o.k === 'sprinkler') { c.save(); c.translate(o.x, GROUND + 6); Fx.sprinkler(c, f, o.wait > 0 ? 0 : o.h, t, o.wait > 0); c.restore(); if (o.wait > 0) this.sign2(c, o, o.x, GROUND - 190, t, f, 'MOVE!'); continue; }
        if (o.wait > 0) { this.sign2(c, o, o.side < 0 ? (this.ins.l + 74) / ZOOM : this.WW - (this.ins.r + 74) / ZOOM, 432, t, f, o.k === 'tennis' ? 'JUMP!' : "DON'T JUMP!"); continue; }
        if (!o.gone) { const y = GROUND + 6; c.fillStyle = 'rgba(40,20,10,.3)'; c.beginPath(); c.ellipse(o.x, y, o.r * clamp(1.1 - (y - o.y) / 500, 0.4, 1), 7, 0, 0, 7); c.fill(); }
        c.save(); c.translate(o.x, o.y); if (!o.gone) { c.lineCap = 'round'; const d = -Math.sign(o.vx); for (const [yy, L] of [[-14, 60], [2, 86], [17, 52]]) { c.strokeStyle = 'rgba(255,246,216,.75)'; c.lineWidth = 5; c.beginPath(); c.moveTo(d * (o.r + 12), yy * (o.k === 'tennis' ? 1 : 0.6)); c.lineTo(d * (o.r + 12 + L), yy * (o.k === 'tennis' ? 1 : 0.6)); c.stroke(); } }
        if (o.k === 'tennis') { c.rotate(o.a); Fx.tennis(c, f); } else { c.rotate(o.gone ? o.a : Math.sin(o.t * 5) * 0.1 - 0.08 * Math.sign(o.vx)); Fx.frisbee(c, f); } c.restore();
      }
    }
    sign2(c, o, x, y, t, f, text) {
      const z = 1.12 + Math.sin(t * 16) * 0.07; c.save(); c.translate(x, y); c.scale(z, z);
      if (o.k !== 'sprinkler') { c.beginPath(); c.arc(0, 0, 46, 0, 7); c.fillStyle = '#ffce54'; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.save(); c.scale(0.86, 0.86); if (o.k === 'tennis') Fx.tennis(c, f); else { c.scale(0.8, 0.8); Fx.frisbee(c, f); } c.restore(); }
      else { c.beginPath(); c.moveTo(-26, -8); c.lineTo(26, -8); c.lineTo(0, 28); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#7cc8ee'; c.fill(); }
      if ((this.seen[o.k] || 0) <= 3) { c.font = '40px Ranchers, serif'; const wide = c.measureText(text).width / 2; c.translate(o.side ? -o.side * (wide + 66) : 0, o.side ? 0 : -44); Fx.lettering(c, text, 40, '#fffaf0'); } c.restore();
    }
    orbit(c, x, y, R, f) { const r = rng(880 + f % 3); for (let i = 0; i < 5; i++) { const a = this.t * 4.6 + i * 1.257; c.save(); c.translate(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.28); c.rotate(a); c.scale(0.9 + Math.sin(a) * 0.25, 0.9 + Math.sin(a) * 0.25); if (i % 2) { c.scale(0.42, 0.42); T3.bone(c, r, '#fbf1d8', 8); } else Fx.star(c, r, 17); c.restore(); } }
    suck(c, g, t) { c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const u = (t * 1.7 + i * 0.137) % 1, a = Math.PI + (i / 11 - 0.5) * 1.9, d = 120 + (1 - u) * 300; c.globalAlpha = u * 0.7; c.strokeStyle = '#fff6d8'; c.lineWidth = 5; c.beginPath(); c.moveTo(g.x + Math.cos(a) * d, g.y + Math.sin(a) * d * 0.8); c.lineTo(g.x + Math.cos(a) * (d + 46), g.y + Math.sin(a) * (d + 46) * 0.8); c.stroke(); } c.globalAlpha = 1; }
    cracks(c) { const r = rng(this.crackSeed); c.globalAlpha = Math.min(1, this.crack * 2); for (let k = 0; k < 6; k++) { let x = (k + 0.2 + r() * 0.6) / 6 * this.WW, y = GROUND - 52 + r() * 10; const p = [[x, y]]; for (let i = 0; i < 7; i++) { x += (r() - 0.5) * 60; y += 11 + r() * 12; p.push([x, y]); } for (const [lw, col] of [[9, '#3a2012'], [3, '#140a06']]) { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.lineWidth = lw; c.lineJoin = 'miter'; c.strokeStyle = col; c.stroke(); } } c.globalAlpha = 1; }
    particles(c, f) {
      const r = rng(900 + f % 3); for (const b of this.bits) { const u = b.k / b.life; c.save(); c.translate(b.x, b.y); c.rotate(b.a);
        if (b.kind === 'puff') Fx.puff(c, r, b.s * (0.7 + u * 0.8), (1 - u) * 0.9, b.col); else if (b.kind === 'star') { c.globalAlpha = Math.min(1, (1 - u) * 2.5); Fx.star(c, r, b.s); }
        else if (b.kind === 'burst') { const z = 0.6 + ease.out(u) * 0.6; c.scale(z, z); c.globalAlpha = Math.min(1, (1 - u) * 3); Fx.burst(c, r, b.s, 10, '#ffd54a'); Fx.burst(c, r, b.s * 0.62, 9, '#fff9e2', '#e2503a'); }
        else if (b.kind === 'text') { const z = ease.back(Math.min(1, b.k / 0.16)); c.scale(z, z); c.globalAlpha = Math.min(1, (1 - u) * 3.5); Fx.lettering(c, b.text, b.size * 1.12, b.fill, { edge: b.edge }); }
        else if (b.kind === 'drop') { c.globalAlpha = Math.min(1, (1 - u) * 2); oval(c, r, 0, 0, b.s, b.s * 1.2, { fill: '#a9def5', lw: 3.4 }); }
        else if (b.kind === 'ring') { c.globalAlpha = 1 - u; c.lineWidth = 7 * (1 - u) + 1; c.strokeStyle = '#fff6d8'; c.beginPath(); c.ellipse(0, 0, b.s * (0.5 + u), 13 * (0.5 + u), 0, 0, 7); c.stroke(); }
        else if (b.kind === 'heart') { c.globalAlpha = 1 - u; Fx.heart(c, r, b.s, true); } else if (b.kind === 'fish') { c.globalAlpha = 1 - u; c.scale(b.s, b.s); Fx.fish(c, f); }
        c.restore(); }
    }
    toxic(c, w, t, f) {
      const W = this.W, h = this.haze * (1 - this.tox), x = this.tox;
      if (h > 0.02) { // the warning: green creeping in from Cookie's side
        const pulse = 0.8 + Math.sin(t * 9) * 0.2; let g = c.createLinearGradient(0, 0, W * 0.8, 0); g.addColorStop(0, `rgba(120,180,20,${0.62 * h * pulse})`); g.addColorStop(0.4, `rgba(140,190,40,${0.26 * h})`); g.addColorStop(1, `rgba(150,200,50,${0.1 * h})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
      if (x > 0.02) {
        c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(158,220,70,${0.68 * x})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
        const g = c.createRadialGradient(W / 2, H * 0.55, 160, W / 2, H * 0.5, W * 0.62); g.addColorStop(0, 'rgba(170,220,50,0)'); g.addColorStop(1, `rgba(52,92,8,${0.85 * x})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 14; i++) { const u = (t * (0.1 + (i % 4) * 0.03) + i * 0.37) % 1, X = ((i * 0.618) % 1) * W + Math.sin(t * 1.4 + i) * 40; c.save(); c.globalAlpha = x * 0.72 * Math.sin(u * Math.PI); c.translate(X, H + 40 - u * (H + 90)); c.rotate(Math.sin(t + i) * 0.6); const z = 0.7 + (i % 3) * 0.25; c.scale(z, z); if (i % 2) Fx.fish(c, f); else Fx.poop(c, f); c.restore(); }
        // slime running down from the top of the frame
        c.beginPath(); c.moveTo(-10, -10); for (let i = 0; i <= 22; i++) { const X = i / 22 * W, L = (26 + 34 * Math.abs(Math.sin(i * 2.4)) + Math.sin(t * 2 + i) * 8) * x; c.quadraticCurveTo(X - W / 44, L * (i % 2 ? 1.9 : 0.35), X, L * 0.6); } c.lineTo(W + 10, -10); c.closePath(); c.fillStyle = '#8cbf2c'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#2a4410'; c.stroke();
      }
    }
    film(c, t) {
      const W = this.W, n = (t * 14) | 0, r = rng(n); const g = this.L.grain[n % 4]; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const q = c.createPattern(g, 'repeat'); c.translate(-(r() * 256) | 0, -(r() * 256) | 0); c.fillStyle = q; c.fillRect(0, 0, this.cv.width + 256, this.cv.height + 256); c.restore();
      if (r() < 0.3) { c.globalAlpha = 0.16; c.fillStyle = '#fff3d6'; c.fillRect(r() * W, 0, 1.6, H); c.globalAlpha = 1; } if (r() < 0.24) { c.globalAlpha = 0.4; c.strokeStyle = '#1d1310'; c.lineWidth = 2; const x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r() * 20, y - 10, x + 12, y + r() * 22); c.stroke(); c.globalAlpha = 1; }
    }
    gauges(c, w, t, f) {
      const x0 = this.ins.l + 26, y0 = this.ins.t + 22, r = rng(950 + f % 3), p = w.p;
      for (let i = 0; i < 3; i++) { const full = i < p.hearts, b = this.beat[i]; c.save(); c.translate(x0 + 34 + i * 72, y0 + 34); const z = 1.06 + (full ? Math.sin(t * (p.hearts === 1 ? 11 : 5) + i) * 0.045 : 0) + b * 0.5; c.rotate(Math.sin(b * 20) * b * 0.4); Fx.heart(c, r, z, full, p.hearts === 1); c.restore(); }
      // bone-shaped heart meter
      const mx = x0 + 4, my = y0 + 92, mw = 206; const shape = () => { c.beginPath(); c.arc(mx + 7, my - 7, 11, 1.9, 5.4); c.lineTo(mx + mw - 14, my - 10); c.arc(mx + mw - 7, my - 7, 11, 4, 7.6); c.arc(mx + mw - 7, my + 8, 11, 5.2, 8.6); c.lineTo(mx + 14, my + 11); c.arc(mx + 7, my + 8, 11, 0.8, 4.4); c.closePath(); };
      shape(); c.lineWidth = 9; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fbf1d8'; c.fill(); c.save(); shape(); c.clip(); c.fillStyle = this.pop > 0 && (t * 16 | 0) % 2 ? '#fff' : '#e8534a'; c.fillRect(mx - 6, my - 22, (mw + 12) * (this.pop > 0 ? 1 : w.heal() ? w.meter / 100 : 0), 44); c.restore();
      c.font = '26px Ranchers, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = INK; const label = w.heal() ? w.meter + '%' : 'BEAT THE PACK'; c.strokeText(label, mx + mw / 2, my + 2); c.fillStyle = '#fffaf0'; c.fillText(label, mx + mw / 2, my + 2);
      if (p.sick > 0) { c.save(); c.translate(x0 + 268, y0 + 36); c.rotate(Math.sin(t * 6) * 0.12); c.scale(0.86, 0.86); Fx.poop(c, f); c.restore(); c.lineWidth = 7; c.strokeStyle = '#25380f'; c.beginPath(); c.arc(x0 + 268, y0 + 34, 43, 0, 7); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#c9ea4e'; c.beginPath(); c.arc(x0 + 268, y0 + 34, 43, -1.57, -1.57 + 6.283 * p.sick / TUNE.sickFor); c.stroke(); }
      if (w.practice) { c.save(); c.translate(this.W / 2, y0 + 108); Fx.lettering(c, 'PRACTICE', 28, '#a9def5'); c.restore(); }
      // score and clock, top middle
      c.save(); c.translate(this.W / 2, y0 + 26); Fx.lettering(c, w.score.toLocaleString('en-US'), 62, '#fff3cf'); c.translate(0, 46); const m = Math.floor(w.t / 60), sec = Math.floor(w.t % 60); if (this.rankK < 2.4) { const q = T3.TITLES[this.rank], z = ease.back(Math.min(1, this.rankK / 0.25)); c.translate(0, 6); c.scale(z, z); Fx.lettering(c, q.name.toUpperCase() + '!', 42, q.col); } else Fx.lettering(c, m + ':' + String(sec).padStart(2, '0'), 32, '#ffce54'); c.restore();
    }
    sign(c, t) {
      const b = this.banner, inn = ease.back(b.k / 0.28), out = ease.in((b.k - b.life + 0.25) / 0.25), y = this.ins.t + 172, side = b.side, x = this.W / 2; c.save(); c.translate(x, y); c.scale(inn * (1 - out), inn * (1 - out)); c.rotate(Math.sin(t * 22) * 0.012 + side * 0.012); if (b.side > 0 && !T3.calm) c.translate(Math.sin(t * 60) * 5, 0);
      Fx.lettering(c, b.text, 76, b.col); c.translate(0, 58); Fx.lettering(c, b.sub, 32, '#fffaf0'); c.translate(0, -58);
      if (!side) { c.restore(); return; } const ax = side * (b.text.length * 17 + 76); c.translate(ax + Math.sin(t * 12) * 9 * side, 0); c.scale(side, 1); blob(c, rng(3), [[-26, -13], [6, -13], [6, -32], [44, 0], [6, 32], [6, 13], [-26, 13]], { fill: b.col, lw: 7 }); c.restore();
    }
    irisOut(c) { const p = this.focus || { x: this.W / 2, y: H / 2 }, R = Math.pow(this.iris, 1.7) * Math.hypot(this.W, H) * 0.95; c.fillStyle = '#120a07'; c.beginPath(); c.rect(-20, -20, this.W + 40, H + 40); c.arc(p.x, p.y, Math.max(0.1, R), 0, 6.2832, true); c.fill('evenodd'); if (R > 3) { c.lineWidth = 10; c.strokeStyle = '#f2dfb0'; c.beginPath(); c.arc(p.x, p.y, R + 4, 0, 7); c.stroke(); } }
  }
  T3.View = View;
})();
