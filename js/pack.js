/* pack.js: the boss fights. Every 10,000 points Sebastian calls Cookie and Peanut and all three dogs team up.
   In between, from 5,000 on, there is a mini fight against one of them every 2,500 points.
   These are only the rules, like world.js. The drawing is in pack-art.js. */
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DOGS = ['sebastian', 'cookie', 'peanut'];

  // Everything you might want to tweak. n is which fight it is: 1 at 10,000 points, 2 at 20,000 and so on.
  const PACK = {
    first: 5000, step: 2500, every: 10000,                               // the first fight, how far apart they are, and which of them are the big ones
    prize: 2500, mini: { prize: 500, order: ['cookie', 'peanut', 'sebastian'], bonks: (n) => (n < 4 ? 2 : 3), breather: 25 }, // a mini fight gives this many points and one heart
    bonks: (n) => (n === 1 ? 2 : 3),                                    // how many bonks each dog takes
    haste: (n) => (n === 1 ? 0.93 : Math.min(1.9, Math.pow(1.15, n - 2))), // how fast the dogs are. Each fight is 15% faster than the last. Triple T always runs at the same speed
    rest: (n) => (n === 1 ? 3.1 : Math.max(2.4, 3 - (n - 2) * 0.2)),     // seconds they sit panting after each move: the time to bonk them
    gap: (n) => (n === 1 ? 1.1 : 0.6),                                   // seconds between moves
    helmet: (n) => Math.min(10, 3 + n * 2),                              // seconds Sebastian wears his helmet after a bonk
    bites: (n) => (n === 1 ? 1 : n < 5 ? 2 : 3), balls: (n) => (n < 3 ? 1 : 2), waves: (n) => Math.min(6, n + 1),
    moves: (n) => [['fetch', 'bite'], ['howl', 'bite', 'fetch'], ['pile', 'bite', 'howl', 'fetch']][Math.min(n, 3) - 1],
    combos: { fetch: 4, howl: 5, pile: 5 },                              // from this fight on Sebastian also bites during the stink ball and the howl, and the dogpile comes twice
    waveSpeed: 540, waveHigh: 58, waveGap: 1.3, pileWarn: 2.1,
    heal: (won) => (won >= 3 ? 0 : won >= 1 ? 0.5 : 1),                  // how much a bonk fills the heart meter after winning this many fights
    helmetAfter: 2, helmetLonger: 1.5,                                   // after this many wins his helmet stays on longer in the park too
    breather: 45,                                                        // at least this many seconds between two fights
    park: [['doghouse', 0.22], ['tunnel', 0.5], ['tower', 0.78]],
  };
  // The gear-up scene: [picture, big words, small words, seconds]. Keep them short: they are read while the dogs get ready.
  function cards(n) {
    const quick = PACK.haste(n) > PACK.haste(n - 1) ? 'Faster than last time' : "They can't get any faster";
    if (n === 1) return [['birds', 'PACK FIGHT!', 'Sebastian is calling his friends', 3.6], ['all', 'BONK EACH DOG TWICE', 'Do that and you win', 2.7], ['cookie', 'THE STINK BALL COMES BACK', 'Jump it, or bat it at a dog', 3], ['peanut', 'HIDE FROM THE BARK, THEN RUN', 'Sebastian bites your hiding spot', 3.1]];
    if (n === 2) return [['birds', 'THE PACK IS BACK!', quick, 3.3], ['all', 'BONK EACH DOG 3 TIMES', 'Do that and you win', 2.6], ['howl', 'NEW: THE GROUP HOWL', 'Jump over the waves', 3]];
    if (n === 3) return [['birds', 'THE PACK IS BACK!', quick, 3.2], ['all', 'BONK EACH DOG 3 TIMES', 'Do that and you win', 2.4], ['pile', 'NEW: THE DOGPILE', 'Run to the green gap', 3], ['heart', 'BONKS GIVE NO MORE HEARTS', 'Beat the pack to get them all back', 3]];
    return [['birds', 'PACK FIGHT NUMBER ' + n, quick, 3.2], ['all', 'BONK EACH DOG 3 TIMES', 'Win to get your hearts back', 2.8]];
  }
  const SOLO = {
    cookie: ['mini-cookie', "COOKIE'S GOT GAS!", 'Dodge the ball, then bonk her', 3.2],
    peanut: ['mini-peanut', 'PEANUT WANTS A WORD!', 'Hide from the bark, then bonk her', 3.2],
    sebastian: ['mini-sebastian', 'SEBASTIAN IS HUNGRY!', 'Dodge every bite, then bonk him', 3.2],
  };
  // is there a fight at this score? Not right after a pack fight: its prize alone is worth 2,500, so the park gets a breather
  const fightAt = (mark) => mark >= PACK.first && (mark % PACK.every !== PACK.step);
  // which dog is up at this score? null when it is all three
  const soloAt = (mark) => { if (mark % PACK.every === 0) return null; let i = -1; for (let m = PACK.first; m <= mark; m += PACK.step) if (m % PACK.every && fightAt(m)) i++; return PACK.mini.order[i % 3]; };
  // what the dogs do during the scene: share of the time after the first card, and the cue
  const CUES = [[0, 'growl'], [0.26, 'woof'], [0.33, 'woof'], [0.42, 'cookie'], [0.6, 'woof'], [0.7, 'peanut'], [0.9, 'ready']];

  /* ---------------- the moves. k.ph is the step we are at and k.mk the seconds spent in it */
  const MOVES = {
    fetch(w, k) { // Cookie breathes a stink ball across the park and Peanut barks it straight back
      const c = w.cookie, q = w.peanut, blow = () => { c.st = 'blow'; c.k = 0; w.emit('cookie-blow', { x: c.x, y: c.y }); w.fire('cookie', c); const b = w.balls[w.balls.length - 1]; b.fetch = 1; b.left = 99; k.shot++; };
      if (k.ph === 0) { if (k.mk > 1.2) { k.shot = 0; if (w.awake(c)) { c.st = 'inhale'; c.k = 0; w.emit('cookie-inhale', { x: c.x, y: c.y }); k.go(1); } else k.go(2); } }
      else if (k.ph === 1) { if (!w.awake(c)) k.go(2); else if (k.mk > 1) { blow(); k.go(2); } }
      else if (k.ph === 2) {
        if (k.shot && k.shot < (k.solo ? 1 : PACK.balls(k.n)) && k.mk > 1.5 && w.awake(c)) blow(); if (c && c.st === 'blow' && c.k > 0.8) { c.st = 'tired'; c.k = 0; } if (q && q.st === 'blow' && q.k > 0.6) { q.st = 'in'; q.k = 0; }
        if (k.n >= PACK.combos.fetch && !k.extra && k.mk > 1.6) { k.extra = true; w.chomp(k.n > 5 ? 1 : 0); }
        if (k.mk > 15) w.balls = []; if (!w.balls.length) { w.tire(); k.go(3); }
      } else if (k.mk > PACK.rest(k.n)) w.leave();
    },
    bite(w, k) { // Peanut's bark sends you into hiding, and Sebastian bites wherever you hid
      const q = w.peanut, s = w.s, p = w.p;
      if (k.ph === 0) { if (k.hp.peanut <= 0) k.go(2); else if (k.mk > 1) { if (w.awake(q)) { q.st = 'inhale'; q.k = 0; w.emit('peanut-inhale', { x: q.x, y: q.y }); k.go(1); } else k.go(2); } }
      else if (k.ph === 1) { if (!w.awake(q)) k.go(2); else if (k.mk > 1.25) { q.st = 'blow'; q.k = 0; w.emit('peanut-blow', { x: q.x, y: q.y }); w.fire('peanut', q); k.go(2); } }
      else if (k.ph === 2) {
        if (k.mk < 0.3 || w.barks.some((b) => b.x > p.x - 140) || p.knocked) return; if (q && q.st === 'blow') { q.st = 'tired'; q.k = 0; }
        w.chomp(PACK.bites(k.n) - 1 + (k.hp.peanut > 0 ? 0 : 1) + (k.solo ? 1 : 0)); k.go(3);
      } else if (k.ph === 3) { if (!['windup', 'lunge', 'stuck', 'rise'].includes(s.st)) { w.tire(); k.go(4); } }
      else if (k.mk > PACK.rest(k.n)) w.leave();
    },
    howl(w, k) { // everybody howls, and waves roll along the ground
      const at = [w.cookie, w.peanut, w.s].filter((g) => g && g.st === 'howl');
      if (k.ph === 0) { if (k.mk > 1) { for (const g of [w.cookie, w.peanut]) if (w.awake(g)) { g.st = 'howl'; g.k = 0; } if (k.hp.sebastian > 0 && ['pace', 'smug'].includes(w.s.st)) { w.s.st = 'howl'; w.s.k = 0; } k.wave = 0; k.side = w.rand() < 0.5 ? -1 : 1; w.emit('howl', { x: w.s.x }); k.go(1); } }
      else if (k.ph === 1) { if (k.mk > 1.5) k.go(2); }
      else if (k.ph === 2) {
        if (k.n >= PACK.combos.howl && !k.extra && at.length > 1 && k.mk > 0.8) { k.extra = true; w.chomp(0); }
        if (!at.length) k.wave = 99; // all of them bonked: no more waves
        if (k.wave < PACK.waves(k.n) && k.mk > k.wave * PACK.waveGap) { const side = k.wave % 2 ? -k.side : k.side; k.wave++; w.waves.push({ side, x: side < 0 ? w.L - 40 : w.R + 40, vx: -side * PACK.waveSpeed, wait: 0.55, k: 0 }); w.emit('wave', { x: side < 0 ? w.L : w.R, side }); }
        if (k.wave >= PACK.waves(k.n) && !w.waves.length) { w.tire(); k.go(3); }
      } else if (k.mk > PACK.rest(k.n)) w.leave();
    },
    pile(w, k) { // they leap out of sight, and land everywhere except in one gap
      const s = w.s, up = DOGS.filter((d) => k.hp[d] > 0);
      if (k.ph === 0) {
        if (!k.pile) {
          const m = up.length + 1, mine = clamp(Math.floor((w.p.x - w.L) / (w.R - w.L) * m), 0, m - 1), near = [mine - 1, mine + 1].filter((i) => i >= 0 && i < m), gap = near[(w.rand() * near.length) | 0], free = Array.from({ length: m }, (_, i) => i).filter((i) => i !== gap);
          k.pile = { m, gap, at: {} }; up.forEach((d) => { k.pile.at[d] = free.splice((w.rand() * free.length) | 0, 1)[0]; }); s.helmet = 0; if (k.hp.sebastian > 0) { s.st = 'leap'; s.k = 0; } w.emit('leap', { x: s.x });
        }
        const u = clamp(k.mk / 0.6, 0, 1); if (s.st === 'leap') s.air = -1000 * u * u; for (const d of ['cookie', 'peanut']) if (w[d] && w.awake(w[d])) w[d].st = 'out';
        if (u >= 1) { const go = (d) => w.L + (w.R - w.L) * (k.pile.at[d] + 0.5) / k.pile.m; if (s.st === 'leap') s.x = go('sebastian'); for (const d of ['cookie', 'peanut']) if (k.hp[d] > 0) w[d] = { st: 'leap', k: 0, show: 1, side: d === 'cookie' ? -1 : 1, x: go(d), y: -700, land: true }; k.go(1); }
      } else if (k.ph === 1) { if (k.mk > PACK.pileWarn) { w.emit('pile-fall', { x: w.W / 2 }); k.go(2); } }
      else if (k.ph === 2) {
        const u = clamp(k.mk / 0.26, 0, 1); if (s.st === 'leap') { s.air = -1000 * (1 - u * u); s.drop = 0.3 + u * 0.5; } for (const d of ['cookie', 'peanut']) if (w[d] && w[d].st === 'leap') w[d].y = -700 + (PACK.sitY + 700) * u * u;
        if (u >= 1) {
          const wide = (w.R - w.L) / k.pile.m, p = w.p, hit = Object.values(k.pile.at).some((i) => Math.abs(p.x - w.L - wide * (i + 0.5)) < wide / 2 - 40); w.emit('whump', { x: w.W / 2, at: Object.values(k.pile.at).map((i) => w.L + wide * (i + 0.5)) }); s.air = 0;
          if (hit && p.inv <= 0 && !p.knocked) { p.vy = -560; p.vx = ((k.pile.gap + 0.5) * wide + w.L < p.x ? -1 : 1) * 460; p.on = false; w.freeze = 0.1; w.hurt('pack'); } if (!w.over) w.tire(); k.go(3);
        }
      } else if (k.n >= PACK.combos.pile && !k.extra && k.mk > 0.7 && up.length > 1) { k.extra = true; k.pile = null; w.balls = []; k.go(0); if (s.st === 'smug') s.st = 'pace'; w.emit('move', { k: 'pile', again: true }); }
      else if (k.mk > PACK.rest(k.n)) { k.pile = null; w.leave(); }
    },
  };

  const methods = {
    packReset() { this.pack = null; this.packs = 0; this.packAt = 0; this.mark = PACK.first; this.calling = false; this.waves = []; this.s.air = 0; },
    heal() { return PACK.heal(this.pack && !this.pack.solo && this.pack.n >= 3 ? 3 : this.packs); }, // from the third fight on, bonks give no hearts
    awake(g) { return !!g && !['dizzy', 'out', 'down', 'kiss', 'leap'].includes(g.st); },
    // can he be bonked right now?
    open(who) {
      const s = this.s, k = this.pack, g = this[who]; if (k && (k.st !== 'fight' || k.hp[who] <= 0)) return false;
      if (who === 'sebastian') return s.st !== 'dizzy' && s.st !== 'leap'; return !!g && !['dizzy', 'out', 'down', 'leap'].includes(g.st);
    },

    /* Is it time? Then let whatever is going on finish first. */
    packCheck() {
      if (this.pack || this.over) return; const s = this.s, p = this.p;
      if (!this.calling) { if (this.score >= this.mark && this.t >= this.packAt) { this.calling = true; this.nextCookie = this.nextPeanut = this.nextToy = 1e9; } return; }
      if (this.cookie || this.peanut || this.barks.length || p.knocked || p.trip > 0 || !['pace', 'smug'].includes(s.st)) return;
      const n = this.packs + 1, solo = soloAt(this.mark), list = solo ? [SOLO[solo]] : cards(n); for (const b of this.balls) this.emit('ball-pop', { x: b.x, y: b.y }); this.balls = []; this.toys = []; this.waves = []; this.calling = false; p.sick = Math.min(p.sick, 0.6);
      this.shuffleAt = 1e9; if (!solo) { this.emit('shuffle', { props: this.props.map((q) => ({ x: q.x, h: q.h })) }); this.props = this.furnish(PACK.park); }
      const k = this.pack = { n, solo, st: 'gear', k: 0, cards: list, total: list.reduce((a, q) => a + q[3], 0), cue: 0, max: solo ? PACK.mini.bonks(n) : PACK.bonks(n), hp: {}, haste: PACK.haste(n), helmet: PACK.helmet(n), bites: 0, mv: null, gap: 0.9, order: solo ? [solo === 'cookie' ? 'fetch' : 'bite'] : PACK.moves(n).slice(), seen: {}, ph: 0, mk: 0, go(ph) { k.ph = ph; k.mk = 0; } };
      DOGS.forEach((d) => { k.hp[d] = !solo || d === solo ? k.max : 0; }); s.st = solo && solo !== 'sebastian' ? 'watch' : 'gear'; s.k = 0; s.mood = solo ? 'ready' : 'birds'; s.moodK = 0; s.helmet = 0; this.emit('pack-gear', { n, solo, x: s.x });
    },
    hurry() { const k = this.pack; return k && k.st === 'fight' ? k.haste * (k.n > 1 && !k.solo && DOGS.filter((d) => k.hp[d] > 0).length === 1 ? 1.1 : 1) : 1; }, // the last one standing gets cross

    packStep(dt) {
      const k = this.pack, s = this.s, p = this.p; if (!k) return; k.k += dt; k.mk += dt;
      this.waves = this.waves.filter((v) => {
        v.k += dt; if (v.wait > 0) { v.wait -= dt; return true; } v.x += v.vx * dt;
        if (!this.over && k.st === 'fight' && Math.abs(v.x - p.x) < 32 && p.y > GROUND - PACK.waveHigh && p.inv <= 0 && !p.knocked) { p.vy = -560; p.vx = Math.sign(v.vx) * 300; p.on = false; this.freeze = 0.1; this.hurt('pack'); }
        return v.x > this.L - 90 && v.x < this.R + 90;
      });
      if (this.over) return;
      if (k.st === 'gear') {
        const first = k.solo ? 0.3 : k.cards[0][3], u = (k.k - first) / (k.total - first), cues = k.solo ? [[0, k.solo === 'sebastian' ? 'growl' : k.solo], [0.7, 'ready']] : CUES; s.moodK += dt;
        while (k.cue < cues.length && u >= cues[k.cue][0]) { const what = cues[k.cue++][1]; s.mood = what; s.moodK = 0; if (what === 'cookie' || what === 'peanut') this.enter(what); this.emit('cue', { what, x: this[what] ? (what === 'cookie' ? this.L + 92 : this.R - 112) : s.x }); }
        if (k.k >= k.total) { k.st = 'fight'; k.k = 0; if (s.st === 'gear') { s.st = 'pace'; s.k = 0; } this.emit('pack-fight', { n: k.n, solo: k.solo }); }
      } else if (k.st === 'fight') {
        if (k.mv) MOVES[k.mv](this, k); else if ((k.gap -= dt) <= 0 && !p.knocked) this.nextMove();
      } else if (k.st === 'ko') { if (k.k > 1.5 && !p.knocked) this.packWon(); }
      else if (k.st === 'won') { p.vx = 0; p.x += (clamp(p.x, this.L + 270, this.R - 270) - p.x) * Math.min(1, dt * 5); if (k.k > (k.solo ? 2.9 : 5)) this.packEnd(); }
    },
    nextMove() { // go round the list, skipping what the dogs still standing cannot do
      const k = this.pack, up = (d) => k.hp[d] > 0, can = { fetch: up('cookie'), bite: up('peanut') || up('sebastian'), howl: true, pile: DOGS.filter(up).length > 1 };
      let mv; do { mv = k.order.shift(); k.order.push(mv); } while (!can[mv]); k.mv = mv; k.go(0); k.pile = null; k.extra = false;
      if (mv === 'fetch' || mv === 'howl') { this.enter('cookie'); this.enter('peanut'); } else if (mv === 'bite') this.enter('peanut');
      this.emit('move', { k: mv, solo: k.solo, seb: up('sebastian'), peanut: up('peanut') }); k.seen[mv] = (k.seen[mv] || 0) + 1;
    },
    enter(who) {
      const k = this.pack, g = this[who]; if (k.hp[who] <= 0) return; if (g && this.awake(g)) { g.st = 'in'; g.k = 0; return; } if (g && g.st === 'dizzy') return;
      this[who] = { st: 'in', k: 0, show: 0, side: who === 'cookie' ? -1 : 1, x: 0, y: k.n === 1 ? (who === 'cookie' ? 425 : 405) : 260 + this.rand() * 160 };
    },
    chomp(more) { const k = this.pack, s = this.s; if (k.hp.sebastian <= 0 || !['pace', 'smug', 'howl'].includes(s.st)) return; s.st = 'windup'; s.k = 0; s.tx = this.p.x; s.locked = s.combo = false; k.bites = more; this.emit('growl', { x: s.x }); }, // Sebastian bites, and then again this many times
    tire() { // out of breath: now is the time
      const k = this.pack, s = this.s; for (const g of [this.cookie, this.peanut]) if (g && (this.awake(g) || (g.st === 'leap' && g.y > 0)) && g.st !== 'tired') { g.st = 'tired'; g.k = 0; } if (k.hp.sebastian > 0 && ['pace', 'howl', 'leap'].includes(s.st)) { s.st = 'smug'; s.k = 0; this.emit('smug', { x: s.x }); }
    },
    leave() { const k = this.pack, s = this.s; for (const g of [this.cookie, this.peanut]) if (this.awake(g)) { g.st = 'out'; g.k = 0; } if (s.st === 'smug') { s.st = 'pace'; s.k = 0; } k.mv = null; k.gap = PACK.gap(k.n); },

    packHit(who) {
      const k = this.pack; if (!k) return; k.hp[who]--; if (who === 'sebastian') k.bites = 0; this.emit('pack-hit', { who, solo: k.solo, left: k.hp[who], x: this.p.x });
      if (DOGS.every((d) => k.hp[d] <= 0)) { k.st = 'ko'; k.k = 0; k.mv = null; this.balls = []; this.barks = []; this.waves = []; this.freeze = 0.3; }
    },
    packWon() { // hearts back, and a big wet thank-you
      const k = this.pack, s = this.s; k.st = 'won'; k.k = 0; this.p.sick = 0; s.helmet = 0; this.barks = []; if (!k.solo || k.solo === 'sebastian') { s.st = 'kiss'; s.k = 0; }
      const hearty = this.packs < 3, heart = k.solo && hearty && this.p.hearts < TUNE.hearts, points = k.solo ? PACK.mini.prize + (hearty && !heart ? TUNE.points.spareHeart : 0) : PACK.prize; this.bonus += points; this.p.hearts = k.solo ? this.p.hearts + (heart ? 1 : 0) : TUNE.hearts; // after 30,000 only the whole pack gives hearts back
      for (const who of ['cookie', 'peanut']) { if (k.solo && k.solo !== who) continue; const g = this[who], side = who === 'cookie' ? -1 : 1; this[who] = { st: 'kiss', k: 0, show: 1, side, x: g && g.show > 0.5 ? g.x : side < 0 ? -160 : this.W + 160, y: PACK.sitY, land: true }; }
      this.emit('pack-won', { n: k.n, solo: k.solo, heart, points, x: this.p.x, y: this.p.y - 160 });
    },
    packEnd() { // back to the ordinary park, and on we go
      const { n, solo } = this.pack; this.pack = null; if (!solo) this.packs = n; this.packAt = this.t + (solo ? PACK.mini.breather : PACK.breather); do this.mark += PACK.step; while (!fightAt(this.mark) || (this.mark % PACK.every && this.score >= this.mark)); // skip a mini fight the score has already gone past, but never a big one
      this.cookie = this.peanut = null; const s = this.s; s.st = 'pace'; s.k = 0; s.gap = 2.6;
      this.nextToy = this.t + 5; this.nextCookie = this.t + 9; this.nextPeanut = this.t + 20; if (!solo) this.rearrange(); this.emit('pack-end', { n, solo });
    },

    packGuests(dt) {
      const k = this.pack; for (const who of ['cookie', 'peanut']) {
        const g = this[who]; if (!g) continue; g.k += dt;
        if (g.st === 'kiss') { const off = k.k > (k.solo ? 2.1 : 4.1), to = off ? (g.side < 0 ? -220 : this.W + 220) : this.p.x + g.side * 205; g.x += clamp(to - g.x, -1500 * dt, 1500 * dt); g.hop = Math.abs(to - g.x) > 4; continue; }
        if (g.st === 'dizzy' && g.k > 1.6) { g.st = k.hp[who] > 0 ? 'out' : 'down'; g.k = 0; if (g.st === 'down') { if (g.land) g.show = 0; g.land = false; } }
        if (g.land) { if (g.st === 'out') { g.y -= 1900 * dt; if (g.y < -400) this[who] = null; } continue; } // he is out in the middle of the park after a dogpile
        g.show = clamp(g.show + (g.st === 'out' ? -dt * 3 : dt * 3.2), 0, 1); const e = 1 - Math.pow(1 - g.show, 3); g.x = g.side < 0 ? -150 + (this.L + 242) * e : this.W + 170 + (this.R - 112 - this.W - 170) * e;
        if (g.st === 'down') g.y += (470 - g.y) * Math.min(1, dt * 6); if (g.st === 'out' && g.show <= 0) this[who] = null;
      }
    },
    // the things Sebastian only does in a pack fight. Returns true when it was one of them
    packBoss(dt, s) {
      const home = (d, v) => { s.drop += (d - s.drop) * Math.min(1, dt * v); }, to = (x, v) => { const d = x - s.x; s.moving = Math.abs(d) > 6; if (s.moving) s.dir = d < 0 ? -1 : 1; s.x += clamp(d, -v * dt, v * dt); };
      switch (s.st) {
        case 'gear': home(s.mood === 'growl' ? 0.1 : -0.06, 6); if (s.k < 0.7 && !this.pack.solo) { s.moving = false; return true; } to(this.L + (this.R - this.L) * 0.79, 900); if (!s.moving) s.dir = -1; return true; // off to one side, so the rules have the middle of the screen
        case 'howl': home(-0.22, 7); return true; case 'flop': home(0.42, 4); return true;
        case 'watch': home(0.3, 4); to(this.L + (this.R - this.L) * (this.pack.solo === 'peanut' ? 0.27 : 0.73), 700); return true; // a mini fight against one of the others: he sits and watches
        case 'kiss': if (this.pack.k > (this.pack.solo ? 2.1 : 4.1)) { home(0, 5); } else { to(this.p.x, 1100); home(0.4, 5); } return true;
        case 'leap': return true;
      }
      return false;
    },
  };

  let TUNE, GROUND;
  function install(api) { TUNE = api.TUNE; GROUND = api.GROUND; PACK.sitY = GROUND - 236; TUNE.pack = PACK; api.packCards = cards; api.DOGS = DOGS; api.soloAt = soloAt; Object.assign(api.World.prototype, methods); }
  if (typeof module !== 'undefined') module.exports = install; else install(root.T3);
})(typeof window !== 'undefined' ? window : globalThis);
