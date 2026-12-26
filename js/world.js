/* world.js: the rules of the game. No drawing and no DOM in here, so it can also be run by test/bots.js. */
(function (root) {
  const H = 720, GROUND = 630, BIG = 1.08; // GROUND: Triple T's feet, well in front of Sebastian. BIG: props share his scale
  const ZOOM = 0.84, TOP = GROUND - 575 / ZOOM, BOT = TOP + H / ZOOM; // how far the camera sits back during a round, and the slice of the park it sees. His feet are 575 down a 720 screen, clear of the buttons
  const TALL = 148, CHEST = 80;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Everything you might want to tweak lives here. Pairs are [at the start, at full difficulty].
  const TUNE = {
    ramp: 240,                    // seconds until full difficulty
    speed: [0.87, 0.96],          // how fast everything and everybody moves. 1 is full speed. The clock, Cookie's and Peanut's visits and feeling sick are not affected
    hearts: 3,
    // The park starts out nearly empty. This is when each thing first turns up, in seconds (furniture arrives when it is rearranged after a bark).
    arrive: { hurdle: 20, hydrant: 20, tennis: 34, mess: 50, frisbee: 64, extra: 80, sprinkler: 95 },
    run: 720, jump: 1020, jump2: 900, gravity: 2600,
    invulnerable: 2,
    sickFor: 10, sickSpeed: 0.58,
    cookieEvery: 15, cookieFirst: 15,
    peanutEvery: 30, peanutFirst: 22.5,
    ballSpeed: [275, 470], ballSize: 44, ballGravity: 1500, ballBounce: [820, 900], ballBounces: [5, 8], batted: 50, // Cookie's breath
    barkSpeed: [1050, 1500], barkHalf: 185, barkShadow: 230,
    // Sebastian's bite. He stops following Triple T at "lockOn" (a share of the windup). What is left of the windup, plus the lunge, is the time to get out of the way.
    pace: [140, 310], biteGap: [3.1, 1.2], glance: [0.42, 0.28], windup: [1.35, 1], lockOn: 0.35, smug: [2.1, 1.1],
    lunge: 0.32, stuck: 0.45, rise: 0.38, biteHalf: [84, 100], doubleBite: [0, 0.25],
    // Things to jump and dodge. They trip him up for a moment but do not cost a heart: only the dogs do that.
    toyEvery: [6.2, 3], toyWarn: 0.8, tennisSpeed: [370, 580], frisbeeSpeed: [450, 710], sprayFor: 1.3, sprayHigh: 300, swat: 25,
    trip: 0.6, tripSafe: 1.4, messBack: 12,
    dizzy: 3, helmet: [9, 15],
    swing: 0.3, swingWait: 0.16,
    perSecond: 10,
    points: { sebastian: 200, cookie: 150, peanut: 250, spareHeart: 300 },
    meter: { sebastian: 40, cookie: 35, peanut: 50 },
  };
  const PROPS = { hydrant: [66, 98, 58, 58], tunnel: [226, 114, 200, 220], doghouse: [176, 172, 118, 170], bench: [214, 80, 214, 0], tire: [180, 208, 180, 0], tower: [170, 200, 176, 160], hurdle: [106, 66, 106, 0], mess: [66, 40, 0, 0] }; // width, height, ledge width (0 = you can't stand on it), cover width (0 = you can be hit through it)
  const SOLID = { hydrant: 30, hurdle: 50 }; // half widths of the things he has to jump over instead of running past
  // Tall things go near the edges. Low things to jump stay in the middle, where the buttons never cover them. A third value of 1 means "only once the park gets busy".
  const LAYOUTS = [
    [['tire', 0.15], ['hurdle', 0.345], ['doghouse', 0.52], ['mess', 0.685], ['tower', 0.86]],
    [['tunnel', 0.15], ['mess', 0.33], ['tower', 0.5], ['hurdle', 0.67], ['bench', 0.86]],
    [['bench', 0.15], ['hydrant', 0.35], ['tunnel', 0.53], ['mess', 0.705], ['doghouse', 0.87]],
    [['tower', 0.14], ['hurdle', 0.33], ['mess', 0.445], ['tire', 0.6], ['hydrant', 0.74, 1], ['doghouse', 0.89]],
    [['doghouse', 0.15], ['mess', 0.3], ['hydrant', 0.4], ['bench', 0.56], ['hurdle', 0.735, 1], ['tower', 0.89]],
    [['tunnel', 0.15], ['hurdle', 0.345], ['tire', 0.52], ['mess', 0.685], ['doghouse', 0.86]],
  ];

  class World {
    constructor(o) {
      this.rand = (o && o.rand) || Math.random; this.events = []; this.resize(o || {}); this.reset();
    }
    resize(o) {
      const old = this.L == null ? null : { L: this.L, R: this.R };
      this.W = o.W || 1280; this.L = (o.safeL || 0) + 34; this.R = this.W - (o.safeR || 0) - 34;
      if (old && this.p) { const f = (x) => lerp(this.L, this.R, (x - old.L) / (old.R - old.L)); this.p.x = f(this.p.x); this.s.x = f(this.s.x); this.s.tx = f(this.s.tx); this.props.forEach((q) => (q.x = f(q.x))); }
    }
    reset() {
      this.t = 0; this.bonus = 0; this.meter = 0; this.freeze = 0; this.over = false; this.killer = null; this.bonks = { sebastian: 0, cookie: 0, peanut: 0 };
      this.p = { x: lerp(this.L, this.R, 0.36), y: GROUND, vx: 0, vy: 0, dir: 1, on: true, jumps: 0, hearts: TUNE.hearts, inv: 0, sick: 0, swing: 0, wait: 0, hit: null, knocked: 0, spin: 0, trip: 0, safe: 0 };
      this.s = { x: lerp(this.L, this.R, 0.7), dir: -1, face: 1, st: 'pace', k: 0, gap: 2.6, tx: 0, drop: 0, helmet: 0, looks: [], look: 0, bites: 0 };
      this.cookie = null; this.peanut = null; this.balls = []; this.barks = []; this.toys = []; this.nextToy = TUNE.arrive.tennis; this.lastToy = ''; this.met = new Set();
      this.nextCookie = TUNE.cookieFirst; this.nextPeanut = TUNE.peanutFirst; this.shuffleAt = 1e9;
      this.layout = 0; this.props = this.make(0, true); this.packReset();
    }
    make(n, still) { return this.furnish(LAYOUTS[n], still); }
    furnish(list, still) { const A = TUNE.arrive; return list.filter(([k, , late]) => this.t >= (late ? A.extra : A[k] || 0)).map(([k, f], i) => ({ k, x: lerp(this.L, this.R, f), w: PROPS[k][0] * BIG, h: Math.round(PROPS[k][1] * BIG), ledge: PROPS[k][2] * BIG, cover: PROPS[k][3] * BIG, solid: (SOLID[k] || 0) * BIG, flat: 0, up: still ? 0 : 760 + i * 120, v: 0, wob: 0 })); }
    get d() { return clamp(this.t / TUNE.ramp, 0, 1); }
    get score() { return Math.floor(this.t * TUNE.perSecond) + this.bonus; }
    T(k) { return lerp(TUNE[k][0], TUNE[k][1], this.d); }
    debut(k, x) { if (!(k in TUNE.arrive) || this.met.has(k)) return; this.met.add(k); this.emit('new', { k, x }); } // first time this round
    emit(type, o) { this.events.push(Object.assign({ type }, o)); }
    headY() { return lerp(258, 442, this.s.drop); } // centre of Sebastian's head
    drain() { const e = this.events; this.events = []; return e; }

    step(dt, inp) {
      if (this.freeze > 0) { this.freeze -= dt; return; }
      if (!this.over) this.t += dt; this.p.sick = Math.max(0, this.p.sick - dt); dt *= this.T('speed');
      this.packCheck(); const won = this.pack && this.pack.st === 'won', d2 = dt * this.hurry(); // d2: the dogs' own clock, which runs faster in the later pack fights
      this.player(dt, won ? {} : inp || {}); this.packStep(d2); this.boss(d2); this.guests(d2); this.shots(d2); this.traffic(dt); this.park(dt);
    }

    /* ---------------- Triple T */
    player(dt, inp) {
      const p = this.p, sick = p.sick > 0;
      p.inv = Math.max(0, p.inv - dt); p.wait = Math.max(0, p.wait - dt); p.spin = Math.max(0, p.spin - dt); p.trip = Math.max(0, p.trip - dt); p.safe = Math.max(0, p.safe - dt);
      if (this.over) { p.vy += TUNE.gravity * dt; p.y = Math.min(GROUND, p.y + p.vy * dt); p.x = clamp(p.x + p.vx * dt, this.L, this.R); p.vx *= 0.94; return; }
      if (p.knocked) { // sailing across the park after a bark
        p.vy += TUNE.gravity * (p.knocked === 1 ? 0.28 : 0.9) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > GROUND) { p.y = GROUND; if (p.knocked === 1) p.vy = -120; }
        if (p.knocked === 1 && p.x <= this.L) { p.x = this.L; p.knocked = 2; p.vx = 430; p.vy = -640; this.emit('wall', { x: this.L, y: p.y - CHEST }); this.hurt('peanut'); this.freeze = 0.12; }
        else if (p.knocked === 2 && p.y >= GROUND && p.vy > 0) { p.knocked = 0; p.vy = 0; p.on = true; p.jumps = 0; p.inv = TUNE.invulnerable + 0.4; this.emit('land'); }
        return;
      }
      if (p.trip > 0) inp = {}; // head over heels
      const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      const top = TUNE.run * (sick ? TUNE.sickSpeed : 1), want = dir * top, acc = (p.trip > 0 ? 700 : p.on ? 9000 : 6600) * dt;
      p.vx += clamp(want - p.vx, -acc, acc); if (dir) p.dir = dir;
      if (inp.jump && p.jumps < 2) {
        p.vy = -(p.jumps === 0 ? TUNE.jump : TUNE.jump2) * (sick ? 0.94 : 1); p.on = false;
        this.emit(p.jumps === 0 ? 'jump' : 'jump2', { x: p.x, y: p.y }); if (p.jumps === 1) p.spin = 0.38; p.jumps++;
      }
      if (inp.swing && p.swing <= 0 && p.wait <= 0) { p.swing = TUNE.swing; p.hit = new Set(); this.emit('swing', { x: p.x, y: p.y }); }
      const was = p.y, from = p.x; p.vy += TUNE.gravity * dt; p.x = clamp(p.x + p.vx * dt, this.L, this.R); p.y += p.vy * dt;
      for (const q of this.props) if (q.solid && q.up <= 0 && Math.abs(p.x - q.x) < q.solid + 18) { // hydrants and hurdles are in the way: over the top is the only way past
        const top = GROUND - q.h; if (p.y <= top + 1) continue; if (p.y < top + 18 && p.vy >= 0) { p.y = top; continue; }
        const side = Math.sign(from - q.x) || -p.dir; p.x = q.x + side * (q.solid + 18); if (p.vx * side < -200) { this.emit('bump', { x: p.x, y: p.y }); q.wob = 0.8; } if (p.vx * side < 0) p.vx = 0;
      }
      let floor = GROUND; if (p.vy >= 0) for (const q of this.props) if (q.ledge && q.up <= 0 && Math.abs(p.x - q.x) < q.ledge / 2 + 12 && was <= GROUND - q.h + 1) floor = Math.min(floor, GROUND - q.h);
      if (p.vy >= 0 && p.y >= floor) { if (!p.on) this.emit('land', { x: p.x, y: floor }); p.y = floor; p.vy = 0; p.on = true; p.jumps = 0; }
      else { if (p.on && p.vy > 60) p.jumps = Math.max(p.jumps, 1); if (p.vy > 60 || p.vy < 0) p.on = false; }
      if (p.swing > 0) { p.swing -= dt; if (p.swing <= 0) p.wait = TUNE.swingWait; const k = 1 - p.swing / TUNE.swing; if (k > 0.12 && k < 0.85) this.bat(); }
    }
    trip(by, vx, vy) { // no heart lost, just a tumble
      const p = this.p; if (this.over || p.inv > 0 || p.knocked || p.trip > 0 || p.safe > 0) return false;
      p.trip = TUNE.trip; p.safe = TUNE.trip + TUNE.tripSafe; p.swing = 0; p.vx = vx; if (vy) { p.vy = vy; p.on = false; p.jumps = 2; } this.emit('trip', { by, x: p.x, y: p.y - CHEST }); return true;
    }
    bat() {
      const p = this.p, s = this.s, bx = p.x + p.dir * 48, by = p.y - 104, R = 106, near = (x, y, r) => Math.hypot(bx - x, by - y) < R + r;
      if (!p.hit.has('s') && this.open('sebastian') && near(s.x, this.headY(), 112)) {
        p.hit.add('s');
        if (s.helmet > 0) { this.emit('clang', { x: (bx + s.x) / 2, y: (by + this.headY()) / 2 }); p.vx = -p.dir * 260; this.freeze = 0.06; }
        else { s.st = 'dizzy'; s.k = 0; this.bonk('sebastian', s.x, this.headY() - 30); }
      }
      for (const who of ['cookie', 'peanut']) { const g = this[who]; if (this.open(who) && g.show > 0.35 && !p.hit.has(who) && near(g.x, g.y, 92)) { p.hit.add(who); g.st = 'dizzy'; g.k = 0; this.bonk(who, g.x, g.y); } }
      for (const b of this.balls) if (!p.hit.has(b) && Math.hypot(bx - b.x, by - b.y) < R + b.r) { // home run
        p.hit.add(b); b.batted = 1; b.safe = 0.5; b.vx = p.dir * 900; b.vy = -620; b.left = 3; this.bonus += TUNE.batted; this.freeze = 0.06; this.emit('batted', { x: b.x, y: b.y, points: TUNE.batted });
      }
      for (const o of this.toys) if (o.k !== 'sprinkler' && !o.gone && o.wait <= 0 && !p.hit.has(o) && Math.hypot(bx - o.x, by - o.y) < R + 46) { p.hit.add(o); o.gone = true; o.vx = p.dir * 980; o.vy = -860; this.bonus += TUNE.swat; this.emit('swat', { x: o.x, y: o.y, points: TUNE.swat }); }
    }
    bonk(who, x, y) {
      const m = Math.round(TUNE.meter[who] * this.heal()); this.bonks[who]++; this.bonus += TUNE.points[who]; this.meter += m; this.freeze = 0.09;
      this.emit('bonk', { who, x, y, points: TUNE.points[who], meter: m }); this.packHit(who);
      if (this.meter >= 100) { this.meter -= 100; if (this.p.hearts < TUNE.hearts) { this.p.hearts++; this.emit('heart', { x: this.p.x, y: this.p.y - 160 }); } else { this.bonus += TUNE.points.spareHeart; this.emit('spare', { x: this.p.x, y: this.p.y - 160, points: TUNE.points.spareHeart }); } }
    }
    hurt(by) {
      const p = this.p; if (this.over) return; p.hearts--; p.inv = TUNE.invulnerable; p.swing = 0; this.emit('hurt', { by, x: p.x, y: p.y - CHEST, hearts: p.hearts });
      if (p.hearts <= 0) { this.over = true; this.killer = by; p.knocked = 0; p.vy = -760; p.vx = -p.dir * 120; this.freeze = 0.25; this.emit('over', { by }); }
    }

    /* ---------------- Sebastian */
    boss(dt) {
      const s = this.s, p = this.p, lo = this.L + 78, hi = this.R - 78; s.k += dt; s.helmet = Math.max(0, s.helmet - dt);
      const to = (st) => { s.st = st; s.k = 0; if (st !== 'lunge') s.locked = false; }; const walk = (v) => { s.x = clamp(s.x + v * dt, lo, hi); };
      s.face += clamp((s.dir < 0 ? 1 : -1) - s.face, -dt * 11, dt * 11); s.moving = false;
      const home = () => { s.drop += (0 - s.drop) * Math.min(1, dt * 12); };
      if (this.over) { s.air = 0; if (s.st !== 'smug') to('smug'); home(); return; }
      const pack = this.pack; if (pack && this.packBoss(dt, s)) return;
      switch (s.st) {
        case 'pace': // left to right, right to left
          home(); s.moving = true; walk(s.dir * this.T('pace')); if (s.x <= lo + 1) s.dir = 1; else if (s.x >= hi - 1) s.dir = -1;
          if (!pack && !this.calling) s.gap -= dt; if (s.gap <= 0 && !pack) { to('stalk'); } break;
        case 'stalk': { // sidle up to somewhere near him
          const dx = p.x - s.x; s.moving = true; home(); s.dir = dx < 0 ? -1 : 1; walk(Math.sign(dx) * this.T('pace') * 1.45);
          if (Math.abs(dx) < 170 || s.k > 1.5) { const n = 2 + ((this.rand() * 2.99) | 0); s.looks = []; let a = this.rand() < 0.5 ? -1 : 1; for (let i = 0; i < n; i++) { s.looks.push(a); a = -a; } s.li = -1; to('psych'); }
          break; }
        case 'psych': { // look left... look right... which way will he go?
          home(); const g = this.T('glance'), i = Math.floor(s.k / g);
          if (i !== s.li && i < s.looks.length) { s.li = i; s.look = s.looks[i]; this.emit('glance', { dir: s.look }); }
          walk(s.look * 46); if (i >= s.looks.length) { s.look = 0; to('windup'); s.tx = p.x; this.emit('growl', { x: s.x }); } break; }
        case 'windup': { // eyes narrow, he slides into place, and locks on
          const T = this.T('windup'), u = s.k / T; if (u < TUNE.lockOn) s.tx = clamp(p.x + p.vx * 0.05, lo - 40, hi + 40); s.drop += (-0.16 - s.drop) * Math.min(1, dt * 10);
          const dx = s.tx - s.x; if (Math.abs(dx) > 8) { s.dir = dx < 0 ? -1 : 1; s.moving = true; } s.x += dx * Math.min(1, dt * (6 + u * 12)); if (u >= TUNE.lockOn && !s.locked) { s.locked = true; this.emit('lock', { x: s.tx }); } if (u >= 1) { s.x = lerp(s.x, s.tx, 0.8); to('lunge'); this.emit('lunge', { x: s.x }); } break; }
        case 'lunge':
          s.drop = lerp(-0.16, 1, Math.pow(clamp(s.k / TUNE.lunge, 0, 1), 1.6)); if (s.k >= TUNE.lunge) {
            to('stuck'); s.drop = 1; s.bites++; this.emit('chomp', { x: s.x }); if (Math.abs(p.x - s.x) < this.T('biteHalf') + 16 && p.y > 330 && p.inv <= 0 && !p.knocked && p.trip <= 0 /* never while he is already head over heels */) { p.vy = -520; p.vx = (p.x < s.x ? -1 : 1) * 420; p.on = false; this.freeze = 0.1; this.hurt('sebastian'); }
          } break;
        case 'stuck': s.drop = 1; if (s.k > TUNE.stuck) to('rise'); break;
        case 'rise': s.drop = lerp(1, 0.08, clamp(s.k / TUNE.rise, 0, 1)); if (s.k > TUNE.rise) { if (pack ? pack.bites-- > 0 : this.rand() < this.T('doubleBite') && s.combo !== true) { s.combo = true; to('windup'); s.tx = p.x; this.emit('growl', { x: s.x }); } else { s.combo = false; to('smug'); this.emit('smug', { x: s.x }); } } break;
        case 'smug': // smile, lick his lips, pant
          s.drop += (0.12 - s.drop) * Math.min(1, dt * 8); if (!(pack && pack.mv) && s.k > this.T('smug')) { to('pace'); s.gap = this.T('biteGap') * (0.7 + this.rand() * 0.6); } break;
        case 'dizzy': s.drop += (0.2 - s.drop) * Math.min(1, dt * 6); s.combo = false; if (s.k > TUNE.dizzy) { if (pack && pack.hp.sebastian <= 0) { to('flop'); break; } to('pace'); s.gap = 1.1; s.helmet = pack ? pack.helmet : this.T('helmet') * (this.packs >= TUNE.pack.helmetAfter ? TUNE.pack.helmetLonger : 1); this.emit('helmet', { x: s.x }); } break;
      }
    }

    /* ---------------- Cookie (left) and Peanut (right) */
    guests(dt) {
      if (this.pack) return this.packGuests(dt);
      if (!this.over && this.t >= this.nextCookie) { this.nextCookie += TUNE.cookieEvery; this.cookie = { st: 'in', k: 0, show: 0, y: lerp(180, 430, this.rand()), side: -1, x: 0 }; this.emit('cookie', { y: this.cookie.y }); }
      if (!this.over && this.t >= this.nextPeanut) { this.nextPeanut += TUNE.peanutEvery; this.peanut = { st: 'in', k: 0, show: 0, y: lerp(205, 262, this.rand()), side: 1, x: 0 }; this.emit('peanut', { y: this.peanut.y }); }
      const run = (g, who, tm) => {
        g.k += dt; const to = (st) => { g.st = st; g.k = 0; this.emit(who + '-' + st, { x: g.x, y: g.y }); };
        g.show = clamp(g.show + (g.st === 'out' ? -dt * 3 : dt * 3.2), 0, 1); const e = 1 - Math.pow(1 - g.show, 3);
        g.x = g.side < 0 ? lerp(-150, this.L + 92, e) : lerp(this.W + 170, this.R - 112, e);
        if (g.st === 'in' && g.k > tm[0]) to('inhale'); else if (g.st === 'inhale' && g.k > tm[1]) { to('blow'); this.fire(who, g); } else if (g.st === 'blow' && g.k > tm[2]) to('out'); else if (g.st === 'dizzy' && g.k > 1.1) to('out');
        return g.st === 'out' && g.show <= 0;
      };
      const q = lerp(1, 0.66, this.d);
      if (this.cookie && run(this.cookie, 'cookie', [0.75 * q, 0.85 * q, 0.8])) this.cookie = null;
      if (this.peanut && run(this.peanut, 'peanut', [0.7 * q, 1.05 * q, 1.9])) { this.peanut = null; this.shuffleAt = this.t + 0.8; }
    }
    fire(who, g) {
      const p = this.p;
      if (who === 'cookie') { const v = this.T('ballSpeed'); this.balls.push({ x: g.x + 70, y: g.y + 34, vx: v * (0.9 + this.rand() * 0.25), vy: lerp(-420, 60, clamp((520 - g.y) / 340, 0, 1) * this.rand()), r: 16, left: Math.round(this.T('ballBounces')), sq: 0, a: 0, k: 0, safe: 0 }); }
      else { const n = 16; this.barks.push({ x: g.x - 80, y: clamp(p.y - 74, 360, 456), half: TUNE.barkHalf, v: this.T('barkSpeed'), blocked: new Array(n).fill(0), n, seen: new Set(), k: 0 }); }
    }
    shots(dt) {
      const p = this.p;
      this.balls = this.balls.filter((b) => {
        b.k += dt; b.r = Math.min(TUNE.ballSize, b.r + dt * 90); b.vy += TUNE.ballGravity * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += (b.vx / b.r) * dt * 0.6; b.sq *= Math.exp(-dt * 9); b.safe = Math.max(0, b.safe - dt);
        const hop = this.T('ballBounce'), touch = (nx) => { b.left--; b.sq = 1; b.side = nx; this.emit('bounce', { x: b.x, y: b.y }); };
        if (b.y > GROUND - b.r && b.vy > 0) { b.y = GROUND - b.r; b.vy = -hop * (0.86 + this.rand() * 0.2); touch(0); }
        const pal = b.fetch === 1 && !b.batted && b.vx > 0 && this.peanut; if (pal && this.awake(pal) && b.x > pal.x - 175) { b.fetch = 2; b.vx *= -1.12; b.vy = -640; b.k = 0; pal.st = 'blow'; pal.k = 0; this.emit('yap', { x: pal.x, y: pal.y }); } // Peanut barks it back
        if (b.fetch === 2 && b.x < this.L + 30) b.left = 0; if (b.fetch === 1 && b.x > this.R) b.fetch = 2;
        if (!b.fetch) for (const q of this.props) if (q.cover && q.up <= 0) { // bounces off the props too
          const l = q.x - q.cover / 2, rr = q.x + q.cover / 2, t = GROUND - q.h, cx = clamp(b.x, l, rr), cy = clamp(b.y, t, GROUND), dx = b.x - cx, dy = b.y - cy, D = Math.hypot(dx, dy); if (D >= b.r) continue;
          if (Math.abs(dy) > Math.abs(dx) || (cx > l && cx < rr)) { if (b.vy > 0) { b.y = t - b.r; b.vy = -hop * 0.8; touch(0); q.wob = 0.7; } } else if (dx * b.vx < 0) { b.x = dx < 0 ? l - b.r : rr + b.r; b.vx *= -0.94; touch(1); q.wob = 1; }
        }
        if (b.x > this.R + 20 && b.vx > 0) { b.vx *= -0.9; touch(1); } if (b.x < this.L - 20 && b.vx < 0) { b.vx *= -0.9; touch(1); }
        if (b.left <= 0) { this.emit('ball-pop', { x: b.x, y: b.y }); return false; }
        if (b.batted) { // on its way back to a dog
          const s = this.s, close = (x, y, r) => Math.hypot(b.x - x, b.y - y) < r + b.r;
          if (this.open('sebastian') && !this.over && close(s.x, this.headY(), 104)) { this.emit('ball-pop', { x: b.x, y: b.y }); if (s.helmet > 0) this.emit('clang', { x: b.x, y: b.y }); else { s.st = 'dizzy'; s.k = 0; this.bonk('sebastian', s.x, this.headY() - 30); } return false; }
          for (const who of ['cookie', 'peanut']) { const g = this[who]; if (this.open(who) && close(g.x, g.y, 88)) { g.st = 'dizzy'; g.k = 0; this.emit('ball-pop', { x: b.x, y: b.y }); this.bonk(who, g.x, g.y); return false; } }
        }
        const cx = clamp(b.x, p.x - 20, p.x + 20), cy = clamp(b.y, p.y - TALL, p.y - 6);
        if (!this.over && !b.safe && p.inv <= 0 && !p.knocked && Math.hypot(b.x - cx, b.y - cy) < b.r * 0.82) { this.emit('poison', { x: p.x, y: p.y - 90 }); p.sick = TUNE.sickFor; this.freeze = 0.08; this.hurt('cookie'); return false; }
        return true;
      });
      this.barks = this.barks.filter((b) => {
        const was = b.x, n = b.blocked.length, sl = (b.half * 2) / n; b.k += dt; b.x -= b.v * dt; const moved = was - b.x;
        for (let i = 0; i < n; i++) b.blocked[i] = Math.max(0, b.blocked[i] - moved);
        for (const q of this.props) if (q.cover && q.up <= 0 && !b.seen.has(q) && b.x <= q.x + q.cover / 2) { b.seen.add(q); q.wob = 1.6; this.emit('bark-block', { x: q.x + q.cover / 2, y: GROUND - q.h / 2 }); for (let i = 0; i < n; i++) if (b.y - b.half + (i + 0.5) * sl > GROUND - q.h) b.blocked[i] = q.cover + TUNE.barkShadow; }
        if (!this.over && was >= p.x && b.x < p.x && p.inv <= 0 && !p.knocked) {
          let open = 0; const top = p.y - TALL + 6, bot = p.y - 6; for (let i = 0; i < n; i++) if (b.blocked[i] <= 0) { const a = b.y - b.half + i * sl; open += Math.max(0, Math.min(bot, a + sl) - Math.max(top, a)); }
          if (open / (bot - top) > 0.2) { p.knocked = 1; p.vx = -1750; p.vy = -330; p.on = false; p.swing = 0; this.freeze = 0.1; this.emit('barked', { x: p.x, y: p.y - CHEST }); }
        }
        return b.x > -260;
      });
    }
    /* ---------------- tennis balls, frisbees and sprinklers */
    traffic(dt) {
      const p = this.p;
      if (!this.over && this.t >= this.nextToy) {
        if (this.peanut || this.barks.length || (this.balls.length && this.d < 0.5) || ['psych', 'windup', 'lunge'].includes(this.s.st)) this.nextToy = this.t + 0.6; // one big worry at a time
        else { this.nextToy = this.t + this.T('toyEvery') * (0.75 + this.rand() * 0.5); this.throwIn(); }
      }
      this.toys = this.toys.filter((o) => {
        if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0) this.emit(o.k + '-go', { x: o.x, y: o.y }); return true; }
        o.t += dt;
        if (o.k === 'sprinkler') {
          o.h = TUNE.sprayHigh * Math.min(1, o.t / 0.14, Math.max(0, (TUNE.sprayFor - o.t) / 0.2));
          if (o.h > 60 && Math.abs(p.x - o.x) < 42 && p.y > GROUND - o.h) this.trip('sprinkler', (p.x < o.x ? -1 : 1) * 330, -620);
          return o.t < TUNE.sprayFor;
        }
        if (o.gone) { o.vy += 2200 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += dt * 20; return o.y > -200 && o.y < H + 100 && o.x > -200 && o.x < this.W + 200; }
        o.x += o.vx * dt; o.a += (o.vx / o.r) * dt;
        if (o.k === 'tennis') { // rolls in little hops, and bigger ones over whatever is in the way
          o.vy += TUNE.gravity * dt; o.y += o.vy * dt;
          for (const q of this.props) if (q.solid && q.up <= 0 && o.over !== q) { const up = Math.sqrt(2 * TUNE.gravity * (q.h + 34)), away = (q.x - o.x) * Math.sign(o.vx); if (away > 0 && away < Math.abs(o.vx) * up / TUNE.gravity) { o.over = q; o.vy = -up; } }
          if (o.y > GROUND - o.r) { o.y = GROUND - o.r; o.vy = -400; this.emit('hop', { x: o.x, y: GROUND }); }
          const cx = clamp(o.x, p.x - 16, p.x + 16), cy = clamp(o.y, p.y - TALL + 12, p.y - 6);
          if (Math.hypot(o.x - cx, o.y - cy) < o.r * 0.8 && this.trip('tennis', Math.sign(o.vx) * 300, -480)) { o.vx *= -0.8; o.vy = -620; }
        } else { // the frisbee sails over his head, as long as he keeps his feet on the ground
          o.y = o.y0 + Math.sin(o.t * 5) * 10;
          if (Math.abs(o.x - p.x) < 52 && o.y > p.y - TALL + 4 && o.y < p.y - 2 && this.trip('frisbee', Math.sign(o.vx) * 340, -200)) { o.gone = true; o.vx *= -0.5; o.vy = -500; }
        }
        return o.x > -140 && o.x < this.W + 140;
      });
    }
    throwIn() {
      const p = this.p, kinds = ['tennis', 'frisbee', 'sprinkler'].filter((q) => this.t >= TUNE.arrive[q]);
      let k = kinds.find((q) => !this.met.has(q)); if (!k) do { k = kinds[(this.rand() * kinds.length) | 0]; } while (kinds.length > 1 && k === this.lastToy && this.rand() < 0.7); this.lastToy = k;
      const side = this.rand() < 0.5 ? -1 : 1, x = side < 0 ? -70 : this.W + 70;
      if (k === 'tennis') this.toys.push({ k, side, x, y: GROUND - 30, vx: -side * this.T('tennisSpeed'), vy: 0, r: 30, a: 0, t: 0, wait: TUNE.toyWarn });
      else if (k === 'frisbee') this.toys.push({ k, side, x, y: 398, y0: 398, vx: -side * this.T('frisbeeSpeed'), vy: 0, r: 46, a: 0, t: 0, wait: TUNE.toyWarn });
      else { // under his feet, or as near as the furniture allows
        const free = (X) => X > this.L + 50 && X < this.R - 50 && this.props.every((q) => Math.abs(q.x - X) > q.w / 2 + 36); let X = null; for (let i = 0; i < 40 && X == null; i++) { const c = p.x + (i % 2 ? -1 : 1) * i * 14; if (free(c)) X = c; } if (X == null) return;
        this.toys.push({ k, side: 0, x: X, y: GROUND, h: 0, t: 0, wait: TUNE.toyWarn * 1.35 });
      }
      this.debut(k); this.emit('toy', { k, x: clamp(this.toys[this.toys.length - 1].x, 0, this.W), y: GROUND });
    }

    /* ---------------- the furniture gets rearranged after every bark */
    rearrange() { this.shuffleAt = 1e9; let n; do { n = (this.rand() * LAYOUTS.length) | 0; } while (n === this.layout); this.emit('shuffle', { props: this.props.map((q) => ({ x: q.x, h: q.h })) }); this.layout = n; this.props = this.make(n); const fresh = this.props.filter((q) => q.k in TUNE.arrive && !this.met.has(q.k)), star = fresh.find((q) => q.k === 'mess') || fresh[0]; if (star) { this.debut(star.k, star.x); fresh.forEach((q) => this.met.add(q.k)); }}
    park(dt) {
      if (this.t > this.shuffleAt && !this.over) this.rearrange();
      for (const q of this.props) if (q.k === 'mess') { // step in it and he goes for a slide
        q.flat = Math.max(0, q.flat - dt); const p = this.p; if (!q.flat && q.up <= 0 && p.on && p.y > GROUND - 8 && Math.abs(p.x - q.x) < 34 && this.trip('mess', (Math.sign(p.vx) || p.dir) * 560, 0)) q.flat = TUNE.messBack;
      }
      for (const q of this.props) { q.wob = Math.max(0, q.wob - dt * 2.4); if (q.up > 0) { q.v += 3000 * dt; q.up -= q.v * dt; if (q.up <= 0) { q.up = 0; q.wob = 1.2; this.emit('prop', { x: q.x, w: q.w }); } } }
    }
  }
  const api = { World, TUNE, GROUND, H, BIG, ZOOM, TOP, BOT };
  if (typeof module !== 'undefined') { module.exports = api; require('./pack.js')(api); } else { root.T3 = root.T3 || {}; Object.assign(root.T3, api); }
})(typeof window !== 'undefined' ? window : globalThis);
