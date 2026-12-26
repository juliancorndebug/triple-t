/* game.js: screens, controls, sound cues, high scores, and the main loop. */
{
  const T3 = window.T3, $ = (id) => document.getElementById(id), A = T3.Audio, { World, clamp, TUNE, GROUND } = T3;
  const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  T3.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k, d) { try { const v = localStorage.getItem('triplet.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('triplet.' + k, JSON.stringify(v)); } catch (e) {} } };
  const view = new T3.View($('cv')), stage = $('stage');
  const practice = Math.min(20, Math.max(0, Math.floor(+new URLSearchParams(location.search).get('pack')) || 0)); // ...github.io/triple-t/?pack=1 goes straight to the first pack fight, to try it out. Scores from practice are never saved
  let world, state = 'turn', W = 1280, U = 1, rot = false, built = false, raf = 0, last = 0, acc = 0, titleT = 0, overT = 0, introT = 0, seen = store.get('rules', false), firstRun = true, box = { l: 0, t: 0, w: 1, h: 1 };

  /* ---------------------------------------------------------------- fitting the screen
     A phone still held (or locked) upright gets the whole stage turned 90 degrees, so turning the phone always works. */
  function fit() {
    const vw = innerWidth, vh = innerHeight, tall = vh > vw; rot = tall && touch; const sw = rot ? vh : vw, sh = rot ? vw : vh;
    W = Math.round(clamp(720 * sw / sh, 1100, 1800)); U = Math.min(sw / W, sh / 720); const w = W * U, h = 720 * U;
    stage.style.width = w + 'px'; stage.style.height = h + 'px'; stage.style.transform = `translate(-50%, -50%) rotate(${rot ? 90 : 0}deg)`; stage.style.setProperty('--u', U + 'px'); stage.classList.toggle('narrow', W < 1330);
    const cs = getComputedStyle($('safe')), p = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(cs['padding' + k]) || 0), q = rot ? [p[1], p[2], p[3], p[0]] : p, mx = (sw - w) / 2, my = (sh - h) / 2;
    const s = [Math.max(0, q[0] - my), Math.max(0, q[1] - mx), Math.max(0, q[2] - my), Math.max(0, q[3] - mx)];['--st', '--sr', '--sb', '--sl'].forEach((k, i) => stage.style.setProperty(k, s[i] + 'px')); box = { vw, vh, w, h, sl: s[3] / U, sr: s[1] / U, sb: s[2] / U };
    const S = clamp(U * Math.min(devicePixelRatio || 1, 3), 0.5, touch ? 1.3 : 1.5); view.size(W, S, { l: s[3] / U, r: s[1] / U, t: s[0] / U });
    const Z = T3.ZOOM, o = { W: W / Z, safeL: s[3] / U / Z, safeR: s[1] / U / Z }; // the park is wider than the screen: the camera sits back during a round
    if (!world) { world = new World(o); } else world.resize(o); if (!['play', 'paused', 'over', 'entry', 'intro'].includes(state)) pose();
    $('turn').classList.toggle('wide', !tall); $('turn').classList.toggle('ok', !tall); if (built) turnText(tall); barCheck();
  }
  /* An iPhone won't let a web page fill the screen by itself. Its browser bar only goes away when the page is scrolled, so the page is made tall enough to swipe.
     #tall is as high as the screen without the bar: if there is less room than that, the bar is in the way and we ask for a swipe. */
  const iphone = /iPhone|iPod/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches; let swipes = 0, noSwipe = false;
  if (iphone) { document.documentElement.classList.add('slides'); try { history.scrollRestoration = 'manual'; } catch (e) {} }
  function barCheck() {
    if (!iphone) return; const up = !noSwipe && state !== 'intro' && innerWidth > innerHeight && $('tall').offsetHeight - innerHeight > 8;
    if (up && state === 'play') return pause(); // show() brings us back here
    if (up && scrollY > 1500) scrollTo(0, 0); $('swipe').classList.toggle('show', up);
  }
  $('swipe').addEventListener('touchend', () => { swipes++; setTimeout(() => { fit(); if (swipes > 3) { noSwipe = true; barCheck(); } }, 700); }); // a few tries and the bar is still there? then let them play
  $('swipeSkip').onclick = () => { noSwipe = true; barCheck(); };
  function turnText(tall) { $('turnTitle').textContent = tall && touch ? 'Turn your phone sideways' : touch ? 'Sideways. Perfect!' : 'Best played wide'; $('turnSub').textContent = tall && touch ? 'This game is played in landscape, with a thumb on each side.' : touch ? 'Keep it in landscape, with a thumb on each side.' : 'On a phone, turn it sideways. On a computer, use the arrow keys, Space to jump and X to swing.'; $('ringerTitle').textContent = touch ? 'Turn your ringer on!' : 'Turn your sound on!'; $('turnGo').disabled = false; $('turnGo').textContent = tall && touch ? 'I turned it' : "Let's go"; }
  let fitT = 0; const refit = () => { clearTimeout(fitT); fitT = setTimeout(fit, 140); }; addEventListener('resize', refit); if (window.visualViewport) visualViewport.addEventListener('resize', refit);
  addEventListener('orientationchange', () => { refit(); for (const t of [400, 900, 1600]) setTimeout(fit, t); }); // phones often report the old size for a moment
  const toStage = (e) => { const x = e.clientX - box.vw / 2, y = e.clientY - box.vh / 2, a = rot ? y : x, b = rot ? -x : y; return [(a + box.w / 2) / U, (b + box.h / 2) / U]; };

  /* ---------------------------------------------------------------- screens */
  const screens = ['home', 'rules', 'scores', 'paused', 'over', 'entry'];
  function show(name) { screens.forEach((s) => $(s).classList.toggle('show', s === name)); const play = name === 'play'; $('pads').hidden = !play; $('skipBtn').hidden = name !== 'intro'; $('soundBtn').hidden = play || name === 'entry' || name === 'intro'; view.hud = ['play', 'paused'].includes(name); state = name; const f = { home: seen ? 'startBtn' : 'rulesBtn', rules: 'rulesOk', scores: 'scoresOk', paused: 'resumeBtn', over: 'againBtn' }[name]; if (f && !touch) $(f).focus({ preventScroll: true }); barCheck(); }
  function pose() { // the title tableau
    world.reset(); const w = world, off = (w.W - W) / 2, L = off + box.sl + 34, R = off + W - box.sr - 34, span = R - L; view.cam = { z: 1, x: w.W / 2, y: 360 }; w.p.x = L + span * 0.55; w.p.dir = 1; w.s.st = 'title'; w.s.k = 0; w.s.x = L + span * 0.745; w.s.face = 1; w.s.dir = -1; w.props = []; w.cookie = { st: 'in', k: 0, show: 1, side: -1, x: L + 66, y: 505 }; w.peanut = { st: 'in', k: 0, show: 1, side: 1, x: R - 62, y: 262 };
  }
  function home(fresh) { pose(); view.banner = null; view.bits = []; view.tox = view.haze = 0; view.shake = 0; titleT = fresh ? 0 : 1; $('home').classList.toggle('ready', seen); $('startBtn').hidden = !seen; $('homeTip').hidden = seen; show('home'); A.music('title'); A.muffle(false); A.level(1); view.focus = null; view.irisTo = 1; }
  const wipe = (fn, focus) => { view.focus = focus || null; view.irisTo = 0; const go = () => { if (view.iris > 0.01) return setTimeout(go, 30); fn(); view.focus = null; view.irisTo = 1; }; go(); };

  $('turnGo').onclick = () => {
    A.unlock(); A.play('click'); if (touch) { try { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (f) Promise.resolve(f.call(d)).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) {} }
    $('turn').classList.remove('show'); stage.classList.add('on'); view.iris = 0; home(true); loop(performance.now());
  };
  const tap = (id, fn) => { $(id).onclick = () => { A.unlock(); A.play('click'); fn(); }; };
  tap('rulesBtn', () => { show('rules'); drawRules(); });
  tap('rulesOk', () => { const first = !seen; seen = true; store.set('rules', true); home(false); if (first) { $('startBtn').classList.add('new'); A.play('woof3', { delay: 0.15 }); A.play('woof1', { delay: 0.4 }); } });
  tap('scoresBtn', () => { mine = -1; mineKey = null; openScores(Online.on, () => home(false)); }); tap('tabAll', () => tab(true)); tap('tabMine', () => tab(false));
  tap('startBtn', () => wipe(start, view.toScreen(world.p.x, GROUND - 90))); tap('againBtn', () => wipe(start)); tap('overHome', () => wipe(() => home(true)));
  tap('overScores', () => openScores(Online.on, () => show('over')));
  tap('pauseBtn', pause); tap('skipBtn', fight); tap('resumeBtn', resume); tap('quitBtn', () => wipe(() => home(true)));
  const soundUi = () => { document.querySelectorAll('.sound').forEach((b) => b.classList.toggle('muted', A.muted)); $('soundBtn2').textContent = 'Sound: ' + (A.muted ? 'off' : 'on'); $('soundBtn').setAttribute('aria-label', 'Sound ' + (A.muted ? 'off' : 'on')); };
  for (const b of ['soundBtn', 'soundBtn2']) $(b).onclick = () => { A.unlock(); A.toggle(); soundUi(); A.play('click'); }; soundUi();

  // the film first, then the round. The music runs through both without a break.
  function start() {
    view.bits = []; view.tox = view.haze = view.crack = view.quake = 0; view.banner = null; view.L.trees.forEach((q) => { q.st = 'up'; q.a = 0; }); view.title = 0; introT = 0; T3.Intro.begin(world, view); show('intro'); A.sick(false); A.music('boss', { restart: true }); A.muffle(false); A.level(1);
  }
  function fight() {
    Online.load(); // so we know what it takes to get on the list
    T3.Intro.finish(view); A.tempo(1); world.reset(); world.p.x = world.s.x = (world.L + world.R) / 2; world.props = world.make(0); if (practice) world.tryPack(practice); clearInput(); show('play'); acc = 0;
    view.warn('READY?', firstRun ? 'Watch his eyes' : 'Here he comes', 0, '#ffce54'); view.banner.life = 1.5; setTimeout(() => { if (state === 'play' && !practice && world.t < 4) { view.banner = null; view.say('GOOD LUCK, LOG!', world.W / 2, 250, 88, '#fff6d8', { edge: '#c8321f', life: 1.1 }); } }, 1500);
    firstRun = false;
  }
  function pause() { if (state !== 'play') return; clearInput(); show('paused'); A.muffle(true); A.level(0.5); A.play('snore', { gain: 0.8 }); }
  function resume() { show('play'); last = performance.now(); acc = 0; A.muffle(world.p.sick > 0); A.level(world.pack && world.pack.st === 'gear' ? 0.45 : 1); }
  addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { A.sleep(document.hidden); if (document.hidden) { pause(); } else last = performance.now(); });

  /* ---------------------------------------------------------------- game over and high scores */
  const HOUSE = [['SEBASTIAN', 1500, 90], ['PEANUT', 1000, 70], ['COOKIE', 700, 50], ['MAILMAN', 400, 30], ['SQUIRREL', 200, 15]].map(([n, s, t]) => ({ n, s, t }));
  const Online = T3.Online; let mine = -1, mineKey = null, everyone = false, pending = null, name = '';
  const runs = () => { const b = store.get('scores', null); return Array.isArray(b) && b.length ? b : HOUSE.slice(); }; // the ten best runs on this device: beat one of them and you get to sign
  const board = () => { const b = store.get('best', null); return Online.order(Array.isArray(b) ? b : [...runs(), ...HOUSE]); }; // what the list shows: each name once, with its best score
  const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), fmt = (n) => Math.round(n).toLocaleString('en-US');
  function fillTable(b, hi) { $('table').replaceChildren(...Array.from({ length: 10 }, (_, i) => { const r = b[i], li = document.createElement('li'); [i + 1, r ? r.n : '-', r ? fmt(r.s) : '', r ? T3.titleFor(r.s).name : ''].forEach((v, k) => { const e = document.createElement(k === 3 ? 'small' : 'span'); e.textContent = v; li.append(e); }); if (i === hi) li.className = 'me'; return li; })); for (const e of document.querySelectorAll('#table li > :nth-child(2)')) if (e.scrollWidth > e.clientWidth) e.style.fontSize = (e.clientWidth / e.scrollWidth) * 0.97 + 'em'; } // a very wide name is squeezed to fit
  const QUIPS = {
    sebastian: ['Mmm. Oaky, with a hint of splinter.', 'I only wanted a nibble. Of all of you.', 'Best stick I ever fetched.', 'You looked left. I bit right.'],
    cookie: ['I had fish for breakfast. And lunch.', 'Was it the tuna? It was the tuna.', 'I only wanted to say hi.', 'Toothbrush? I ate it.'],
    pack: ['Teamwork makes the log crack.', 'Three dogs. One stick. You do the maths.', 'Same time tomorrow?', 'We practised that all morning.'],
    peanut: ['Sorry! Was that my inside voice?', 'I said WOOF. You said goodbye.', 'I saw a leaf. I had to tell everyone.', 'That one was just a warm-up.'],
  };
  function verdict(s) { // the bone with your title on it
    const q = T3.titleFor(s), next = T3.TITLES[q.i + 1]; $('titleLine').textContent = q.line; $('bone').setAttribute('aria-label', 'Your title: ' + q.name); $('nextBox').hidden = !next; if (next) $('rNext').textContent = fmt(next.from);
    pic($('bone'), 560, 104, (c) => {
      const text = q.name.toUpperCase(); c.translate(280, 52); c.font = '50px Ranchers, serif'; const L = Math.min(238, c.measureText(text).width / 2 + 30), knobs = [[-L, -20], [-L, 20], [L, -20], [L, 20]];
      const shape = (grow) => { c.beginPath(); c.rect(-L, -30 - grow, L * 2, 60 + grow * 2); for (const [x, y] of knobs) { c.moveTo(x + 24 + grow, y); c.arc(x, y, 24 + grow, 0, 7); } c.fill(); };
      c.fillStyle = T3.INK; shape(7); c.fillStyle = q.col; shape(0); c.globalAlpha = 0.45; c.fillStyle = '#fff'; c.beginPath(); c.roundRect ? c.roundRect(-L + 16, -25, L * 2 - 32, 8, 4) : c.rect(-L + 16, -25, L * 2 - 32, 8); c.fill(); c.globalAlpha = 1; T3.Fx.lettering(c, text, 50, '#fffaf0');
    });
  }
  function gameOver() {
    const w = world, k = w.killer, b = runs(), s = w.score; $('overTitle').textContent = { sebastian: 'Chomped!', cookie: 'Out cold from the smell!', peanut: 'Barked right out of the park!', pack: 'The pack got you!' }[k]; const q = QUIPS[k]; $('quip').textContent = '“' + q[(Math.random() * q.length) | 0] + '”';
    $('rScore').textContent = fmt(s); $('rTime').textContent = clock(w.t); $('rBonks').textContent = w.bonks.sebastian + w.bonks.cookie + w.bonks.peanut; portrait(k); verdict(s); mine = -1; const at = b.findIndex((r) => s > r.s), rank = at < 0 ? b.length : at; A.sick(false);
    if (w.practice) { $('quip').textContent = 'That was practice, so this score is not saved.'; show('over'); return; }
    if (s > 0 && (rank < 10 || Online.beats(s))) { pending = { s, t: w.t, rank }; $('entryNote').textContent = ''; name = store.get('name', ''); if (typeof name !== 'string') name = ''; slots(); show('entry'); A.play('win'); view.stars(W / 2, 300, 16, 520); } else { show('over'); }
  }
  // two lists: everyone's top ten (when the shared leaderboard is set up) and the ones on this device
  function openScores(all, back) { $('tabs').hidden = !Online.on; $('scoresOk').onclick = () => { A.play('click'); back(); }; show('scores'); tab(all); }
  function tab(all, note) {
    everyone = all; $('tabAll').setAttribute('aria-pressed', all); $('tabMine').setAttribute('aria-pressed', !all); const say = (t) => { $('boardNote').textContent = t || ''; }, draw = () => fillTable(Online.top || [], (Online.top || []).findIndex((r) => r.key === mineKey));
    if (!all) { fillTable(board(), mine); say(note); return; }
    draw(); if (note) { say(note); return; } say(Online.top ? '' : 'Fetching the scores...');
    Online.load().then((l) => { if (!everyone) return; draw(); say(!l ? "Can't reach the leaderboard right now. Try again in a moment." : l.length ? '' : 'Nobody is on here yet. Be the first!'); });
  }
  function saveName() {
    if (!pending || !name.trim()) return; if (Online.on && Online.rude(name)) { $('entryNote').textContent = 'Everyone can see this list. Pick a friendlier name.'; A.play('clang', { gain: 0.5 }); return; }
    const row = { n: name.trim(), s: pending.s, t: Math.round(pending.t) }, r = runs(), was = board().find((q) => q.n === row.n), here = !was || row.s > was.s, best = Online.order([...board(), row]);
    if (pending.rank < 10) { r.splice(pending.rank, 0, row); store.set('scores', r.slice(0, 10)); } store.set('best', best); store.set('name', name); mine = best.findIndex((q) => q.n === row.n); pending = null; mineKey = null;
    openScores(false, () => show('over')); A.play('woof1'); A.play('woof3', { delay: 0.2 }); A.play('woof2', { delay: 0.4 });
    const still = (q) => `${q.n}'s best is still ${fmt(q.s)}. This run got ${fmt(row.s)}.`;
    if (!Online.on || (Online.top && !Online.beats(row.s, row.n))) { // not one for everyone's list
      const had = Online.on && Online.best(row.n); if (had) { mineKey = had.key; tab(true, still(had)); } else if (Online.on) tab(false, `You need more than ${fmt(Online.top[9].s)} to get on everyone's list.`); else if (!here) tab(false, still(was)); return;
    }
    tab(true, 'Saving your score...'); Online.send(row).then(async (r) => { mineKey = r.key || null; if (r.is === 'ok') await Online.load(); if (state !== 'scores') return; const at = (Online.top || []).findIndex((q) => q.key === mineKey); tab(r.is === 'ok', r.is === 'later' ? "No internet. Your score is safe and will be sent next time you're online." : r.is === 'refused' ? "The leaderboard didn't take that one. It's saved on this device." : at === 0 ? 'You are the top dog in the whole world!' : at > 0 ? `You are number ${at + 1} in the world!` : ''); });
  }
  const MAX = 9;
  function slots() { $('slots').replaceChildren(...Array.from({ length: MAX }, (_, i) => { const e = document.createElement('span'); e.textContent = name[i] || ''; if (i === Math.min(name.length, MAX - 1)) e.className = 'cur'; return e; })); $('keys').querySelector('.ok').disabled = !name.trim(); }
  function key(k) { if (k === 'DEL') name = name.slice(0, -1); else if (k === 'OK') return saveName(); else if (name.length < MAX) name += k; $('entryNote').textContent = ''; A.play('key', { rate: 0.8 + name.length * 0.07 }); slots(); }
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'DEL', 'OK'].forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; if (k.length > 1) b.className = k.toLowerCase(); b.onclick = () => key(k); $('keys').append(b); });

  /* ---------------------------------------------------------------- controls */
  const inp = { ptr: new Map(), keys: {}, jump: 0, swing: 0 };
  function clearInput() { inp.ptr.clear(); inp.keys = {}; inp.jump = inp.swing = 0; paint(); }
  // Right thumb: the D-pad. Anywhere on the right half counts, so you never have to look for it. Left thumb: whichever of JUMP and SWING is closer.
  const steer = (x) => (x < W - box.sr - 24 - 152 ? 'left' : 'right'), press = (x, y) => (Math.hypot(x - box.sl - 108, y - 720 + 108 + box.sb) - 84 < Math.hypot(x - box.sl - 271, y - 720 + 91 + box.sb) - 67 ? 'jump' : 'swing');
  function paint() { const on = [...inp.ptr.values()]; for (const k of ['jump', 'swing']) $(k).classList.toggle('down', on.includes(k)); for (const k of ['left', 'right']) $('dpad').classList.toggle(k, on.includes(k)); }
  function finger(e, first) {
    const [x, y] = toStage(e), was = inp.ptr.get(e.pointerId); if (!first && !was) return;
    const steering = first ? x > W / 2 : was === 'left' || was === 'right', r = steering ? steer(x) : press(x, y); if (r === was) return;
    inp.ptr.delete(e.pointerId); inp.ptr.set(e.pointerId, r); if (!steering) inp[r] = 0.13; paint();
  }
  stage.addEventListener('pointerdown', (e) => { if (state !== 'play' || e.target.closest('button')) return; A.unlock(); finger(e, true); try { stage.setPointerCapture(e.pointerId); } catch (x) {} });
  stage.addEventListener('pointermove', (e) => finger(e, false));
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (inp.ptr.delete(e.pointerId)) paint(); });
  stage.addEventListener('touchstart', (e) => { if (state === 'play' && !e.target.closest('button')) e.preventDefault(); }, { passive: false }); for (const k of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(k, (e) => e.preventDefault());
  const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'jump', ArrowUp: 'jump', w: 'jump', x: 'swing', z: 'swing', Shift: 'swing', j: 'swing' };
  addEventListener('keydown', (e) => {
    const kk = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (state === 'entry') { if (/^[a-z]$/.test(kk)) key(kk.toUpperCase()); else if (kk === 'Backspace') key('DEL'); else if (kk === 'Enter') { e.preventDefault(); key('OK'); } return; }
    if (state === 'intro') { if ([' ', 'Enter', 'Escape'].includes(kk) && !e.repeat) { e.preventDefault(); fight(); } return; } if (kk === 'Escape' || kk === 'p') { if (state === 'play') pause(); else if (state === 'paused') resume(); return; } const k = KEYS[kk]; if (state !== 'play' || !k) return; e.preventDefault(); if (!e.repeat) { if (k === 'jump') inp.jump = 0.13; else if (k === 'swing') inp.swing = 0.13; } inp.keys[k] = true; });
  addEventListener('keyup', (e) => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) inp.keys[k] = false; });
  function read() { let dir = 0; for (const r of inp.ptr.values()) { if (r === 'left') dir = -1; else if (r === 'right') dir = 1; } if (inp.keys.left) dir = -1; if (inp.keys.right) dir = inp.keys.left ? 0 : 1; return { left: dir < 0, right: dir > 0, jump: inp.jump > 0, swing: inp.swing > 0 }; }

  /* ---------------------------------------------------------------- sounds for what happens */
  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  function sound(e) {
    const pan = e.x == null ? 0 : (e.x / world.W) * 1.6 - 0.8, P = (n, o) => A.play(n, Object.assign({ pan }, o));
    switch (e.type) {
      case 'jump': P('jump', { gain: 0.5 }); break; case 'jump2': P('jump2', { gain: 0.5 }); break; case 'land': P('land', { gain: 0.5 }); break; case 'swing': P('swing', { gain: 0.9 }); break;
      case 'bonk': P('bonk'); P('yahoo', { delay: 0.17, gain: 1.4, rate: 0.97 + Math.random() * 0.07 }); buzz(30); break; case 'batted': P('bonk', { rate: 1.3, gain: 0.7 }); break; case 'clang': P('clang'); buzz(20); break;
      case 'glance': A.play(e.dir < 0 ? 'glance' : 'glance2', { pan: e.dir * 0.6, gain: 0.95 }); break; case 'growl': P('growl', { gain: 0.95 }); break; case 'lock': P('growl2', { gain: 0.9 }); break; case 'lunge': P('lunge', { gain: 0.7 }); break; case 'chomp': P('chomp'); buzz(25); break; case 'smug': P('lick', { delay: 0.42, gain: 0.7 }); P('pant', { delay: 1.05, gain: 0.55 }); break;
      case 'hurt': if (e.by !== 'cookie') P('hurt', { gain: 0.85 }); buzz([60, 40, 60]); break; case 'poison': P('squelch'); break; case 'bounce': P('bounce', { gain: 0.5, rate: 0.9 + Math.random() * 0.25 }); break; case 'ball-pop': P('pop', { gain: 0.7 }); break;
      case 'cookie': A.play('stink', { pan: -0.7 }); break; case 'cookie-blow': A.play('blow', { pan: -0.6 }); break; case 'peanut': A.play('alarm', { pan: 0.4 }); break; case 'peanut-inhale': A.play('rumble', { gain: 1 }); buzz([30, 60, 30, 60, 30, 60, 30]); break; case 'peanut-blow': A.play('bark', { pan: 0.2 }); A.play('tree', { delay: 0.75, pan: 0.4, gain: 0.8 }); A.play('tree', { delay: 1.25, pan: -0.4, gain: 0.7, rate: 0.85 }); buzz(400); break;
      case 'peanut-dizzy': case 'cookie-dizzy': break; case 'wall': P('splat'); buzz(120); break; case 'heart': case 'spare': A.play('heart'); break; case 'shuffle': A.play('shuffle', { gain: 0.7 }); break; case 'prop': P('drop', { gain: 0.7 }); break; case 'helmet': P('clang', { rate: 1.25, gain: 0.5 }); break;
      case 'bump': P('drop', { gain: 0.45, rate: 1.2 }); break; case 'hop': P('tock', { gain: 0.4 }); break; case 'frisbee-go': P('whirr', { gain: 0.7 }); break; case 'sprinkler-go': P('spray', { gain: 0.6 }); break; case 'swat': P('bonk', { rate: 1.45, gain: 0.5 }); break;
      case 'trip': P(e.by === 'mess' ? 'squelch' : 'bonk', { gain: 0.55, rate: 0.85 }); P('slip', { gain: 0.6, delay: 0.05 }); buzz(40); break;
      case 'pack-gear': A.level(0.45); A.play('birds', { pan, gain: 0.8 }); A.play('birds', { pan, gain: 0.7, delay: 1.3 }); break;
      case 'cue': if (e.what === 'growl') P('growl', { gain: 1 }); else if (e.what === 'woof') P('woof1', { rate: 0.86, gain: 0.9 }); else if (e.what === 'cookie') P('woof2', { rate: 0.9, gain: 0.9 }); else if (e.what === 'peanut') P('woof3', { gain: 0.9 }); else { P('growl2', { gain: 0.9 }); A.play('ready', { gain: 0.5 }); } break;
      case 'pack-fight': A.level(1); A.tempo(1.07); A.play('clang', { gain: 0.6 }); buzz([40, 40, 80]); break; case 'move': A.play('glance2', { gain: 0.8 }); break;
      case 'yap': P('woof3', { rate: 1.1 }); P('bonk', { rate: 1.3, gain: 0.5 }); break; case 'howl': A.play('howl', { gain: 0.9 }); buzz([40, 40, 40, 40, 40]); break; case 'wave': P('swing', { rate: 0.6, gain: 0.7 }); break;
      case 'leap': P('jump2', { rate: 0.6, gain: 0.7 }); break; case 'pile-fall': A.play('slip', { rate: 0.9, gain: 0.7 }); break; case 'whump': A.play('whump'); buzz(300); break;
      case 'pack-hit': if (e.left <= 0) A.play('heart', { delay: 0.25, gain: 0.6 }); break; case 'pack-won': A.level(0.4); A.tempo(1); A.play('win'); for (const [d, r] of [[0.9, 1], [1.5, 1.15], [2.1, 0.9], [2.7, 1.1]]) A.play('lick', { delay: d, rate: r, gain: 0.7 }); break; case 'pack-end': A.level(1); break;
      case 'over': A.tempo(1); A.music(null, { fade: 0.05 }); A.play('lose', { delay: 0.35 }); break;
    }
  }
  view.onTitle = () => A.play('heart', { gain: 0.55, rate: 1.25 });
  view.onCough = (hard) => { const n = 'cough' + (1 + ((Math.random() * 3) | 0)); A.play(n, { gain: hard ? 1 : 0.7, pan: (world.p.x / world.W) * 1.2 - 0.6 }); if (hard) A.play('cough' + (1 + ((Math.random() * 3) | 0)), { gain: 0.8, delay: 0.24, rate: 1.06 }); };

  /* ---------------------------------------------------------------- the loop */
  const DT = 1 / 120;
  function loop(now) {
    raf = requestAnimationFrame(loop); let dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (state === 'play') {
      if (view.iris > 0.35 || world.t > 0) { acc += dt * (world.over ? 0.55 : 1); while (acc >= DT) { acc -= DT; const q = read(), w = world; w.step(DT, q); for (const e of w.drain()) { if (e.type === 'jump' || e.type === 'jump2') { inp.jump = 0; } if (e.type === 'swing') inp.swing = 0; view.react(e, w); sound(e); } if (w.freeze <= 0) { inp.jump = Math.max(0, inp.jump - DT); inp.swing = Math.max(0, inp.swing - DT); } } }
      A.sick(world.p.sick > 0 && !world.over); if (world.over) { overT += dt; if (overT > 3) { overT = 0; gameOver(); } } else overT = 0;
      const near = [world.p, ...world.balls, ...world.toys].filter((q) => q.y > 500), at = near.map((q) => q.x * T3.ZOOM), left = at.some((x) => x < box.sl + 390), right = at.some((x) => x > W - box.sr - 380); // see-through while something is behind them
      $('jump').classList.toggle('ghost', left); $('swing').classList.toggle('ghost', left); $('dpad').classList.toggle('ghost', right);
      view.update(dt, world);
    } else if (state === 'intro') {
      introT += dt; if (T3.Intro.step(introT, world, view, A.play)) fight(); view.update(dt, world);
    } else if (state !== 'paused') { if (world.s.st === 'title') world.s.k += dt; view.title = ['home'].includes(state) ? Math.min(1, view.title + dt * 2.2) : 0; view.update(dt, world); }
    if (state === 'rules') return; view.nap = state === 'paused' ? (view.nap || 0) + dt : 0; view.draw(world);
  }

  /* ---------------------------------------------------------------- little pictures */
  function pic(cv, w, h, fn) { const k = Math.min(3, devicePixelRatio || 1) * Math.max(0.7, U); cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); fn(c); }
  const ttt = (c, x, y, s, o) => { c.save(); c.translate(x, y); c.scale(s * (o.flip ? -1 : 1), s); T3.TripleT.draw(c, Object.assign({ t: 1, lx: -0.3, ly: -0.2 }, o)); c.restore(); };
  const RULES = {
    run: (c) => ttt(c, 78, 182, 0.4, { pose: 'run', walk: 0.8, flip: true, mood: 'ok' }), bat: (c) => ttt(c, 84, 182, 0.4, { pose: 'swing', k: 0.42, mood: 'fun' }),
    live: (c) => { const r = T3.rng(4); [[75, 48, 1.5], [44, 118, 1.15], [108, 126, 1.15]].forEach((q) => { c.save(); c.translate(q[0], q[1]); T3.Fx.heart(c, r, q[2], true); c.restore(); }); },
    seb: (c) => { c.save(); c.translate(76, 104); c.scale(0.36, 0.36); T3.Sebastian.head(c, { t: 1, mad: 0.9, lx: -1, yaw: -0.8 }); c.translate(0, -100); T3.Fx.bowl(c, T3.rng(2), 1); c.restore(); },
    cookie: (c) => { c.save(); c.beginPath(); c.rect(0, 0, 150, 190); c.clip(); c.translate(66, 72); c.scale(-0.46, 0.46); T3.Cookie.draw(c, { t: 0.3, mode: 'idle' }); c.restore(); c.save(); c.translate(114, 150); T3.Fx.ball(c, 0, { r: 32, vx: 200, vy: 60, a: 0.4, sq: 0 }, 0.3); c.restore(); },
    peanut: (c) => { c.save(); c.beginPath(); c.rect(0, 0, 150, 190); c.clip(); c.translate(82, 84); c.scale(0.47, 0.47); T3.Peanut.draw(c, { t: 0.3, mode: 'blow' }); c.restore(); },
  };
  function drawRules() { document.querySelectorAll('#rules canvas').forEach((k) => pic(k, 150, 190, RULES[k.dataset.art])); }
  function portrait(k) { pic($('killer'), 400, 400, (c) => { const r = T3.rng(5); c.save(); c.translate(200, 200); T3.Fx.burst(c, r, 190, 16, { sebastian: '#f29b2c', cookie: '#a5cc3c', peanut: '#f78fb3', pack: '#ffce54' }[k]); c.restore(); c.save(); c.beginPath(); c.arc(200, 200, 186, 0, 7); c.clip(); if (k === 'sebastian') { c.translate(196, 196); c.scale(0.9, 0.9); T3.Sebastian.head(c, { t: 0.1, smile: true, pant: true, open: 0.3, mad: 0, lx: -0.2, ly: 0.2 }); } else if (k === 'pack') { for (const [q, x, y] of [['Cookie', 96, 236], ['Peanut', 312, 236]]) { c.save(); c.translate(x, y); c.scale(q === 'Cookie' ? -0.62 : 0.62, 0.62); T3[q].draw(c, { t: 0.3, mode: 'idle' }); c.restore(); } c.translate(202, 150); c.scale(0.62, 0.62); T3.Sebastian.head(c, { t: 0.1, smile: true, happy: true, pant: true, open: 0.3, mad: 0 }); } else { c.translate(190, 178); c.scale(1.05, 1.05); T3[k === 'cookie' ? 'Cookie' : 'Peanut'].draw(c, { t: 0.3, mode: 'idle' }); } c.restore(); }); }
  function turnArt() { const k = $('turnArt'), c = k.getContext('2d'), f = 520 / W; c.save(); c.scale(f, f); c.drawImage(view.cv, 0, (280 / f - 720) / 2, W, 720); c.restore(); }

  /* ---------------------------------------------------------------- boot */
  A.setup(); Online.load();
  const fonts = document.fonts ? Promise.race([Promise.all(['40px Ranchers', "700 40px 'Oleo Script'", '20px Boogaloo'].map((f) => document.fonts.load(f, 'TRIPLE at 1'))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}) : Promise.resolve();
  $('turn').classList.toggle('wide', innerWidth >= innerHeight);
  fonts.then(() => requestAnimationFrame(() => setTimeout(() => { fit(); view.iris = 1; view.title = 0; view.update(0.016, world); view.draw(world); turnArt(); built = true; turnText(innerHeight > innerWidth); }, 30)));
  if (['localhost', '127.0.0.1'].includes(location.hostname)) T3.debug = { get world() { return world; }, get state() { return state; }, view, start, home, inp, gameOver, show };
}
