/* intro.js: the little film before every round. Triple T runs in, looks up, and the dogs rise behind him.
   It is timed to the boss music, which plays right through into the round: one bar is 1.6 s and the main tune lands at 3.2 s. */
(function () {
  const { lerp, clamp, ease, GROUND, ZOOM, TOP, BOT } = T3;
  const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const RUN = 1.5, BACK = [2.35, 3.6], SEB = [2.9, 3.95], LICK = 4.25, COOKIE = 4.8, PEANUT = 5.6, DUCK = 6.75, END = 7.2;
  let done;

  function begin(w, view) {
    w.reset(); w.props = []; const m = (w.L + w.R) / 2; w.p.x = m - 640; w.p.dir = 1; w.s.x = m; w.s.dir = -1; w.s.face = 1; done = new Set();
    view.rise = 640; view.pups = []; step(0, w, view, () => {});
  }
  // t = seconds since the start; play(name, options) makes a noise. Returns true when the film is over.
  function step(t, w, view, play) {
    const p = w.p, s = w.s, m = (w.L + w.R) / 2, once = (k, at, fn) => { if (t >= at && !done.has(k)) { done.add(k); fn(); } };
    const steps = Math.floor(t / 0.2); if (t < RUN) once('step' + steps, 0, () => play('land', { gain: 0.35, rate: 1.3 + (steps % 2) * 0.15 }));
    // in he runs, and skids to a stop
    const u = part(t, 0, RUN), go = u < 0.8 ? u * 1.12 : lerp(0.896, 1, ease.out((u - 0.8) / 0.2)); p.x = lerp(m - 640, m, go); p.vx = t < RUN - 0.12 ? 460 : 0;
    once('skid', RUN - 0.18, () => { view.dust(p.x + 20, GROUND, 9, 60); play('swing', { gain: 0.5, rate: 0.8 }); });
    // a look left, a look right, then slowly up
    const up = ease.io(part(t, 1.95, 2.4)), side = t < 1.65 ? 0.6 : t < 1.82 ? -0.8 : t < 2 ? 0.8 : 0;
    view.act = { lx: lerp(side, 0, up), ly: lerp(0.1, -1, up), mood: t > 2.3 ? 'scared' : 'ok', pose: t > RUN && t < 2.3 ? 'idle' : t >= 2.3 ? 'hug' : null };
    view.shade = part(t, 1.95, 2.8) * (1 - part(t, 3.6, 4.4));
    // the camera pulls back
    const z = lerp(2.7, ZOOM, ease.io(part(t, BACK[0], BACK[1]))), k = (2.7 - z) / (2.7 - ZOOM); view.cam = { z, x: lerp(p.x + 30, w.W / 2, k), y: lerp(GROUND - 96, (TOP + BOT) / 2, k) };
    // and there he is
    once('rumble', SEB[0] - 0.35, () => play('rumble', { gain: 0.9 })); if (t > SEB[0] - 0.3 && t < SEB[1]) view.shake = Math.max(view.shake, 7);
    view.rise = 640 * (1 - ease.out(part(t, SEB[0], SEB[1]))); once('up', SEB[0], () => view.dust(m, GROUND - 70, 14, 420)); once('growl', SEB[1], () => play('growl', { gain: 0.9 }));
    if (t >= LICK) { s.st = 'title'; s.k = t - LICK; once('lick', LICK + 0.1, () => play('lick', { gain: 0.9 })); }
    // Cookie on his left, Peanut on his right
    view.pups = []; for (const [who, side, at, bark, rate] of [['Cookie', -1, COOKIE, 'woof2', 0.85], ['Peanut', 1, PEANUT, 'woof3', 1.05]]) if (t >= at) {
      once(who, at, () => { play(bark, { gain: 0.9, pan: side * 0.5, rate }); view.dust(m + side * 370, GROUND - 70, 8, 160); });
      view.pups.push({ art: T3[who], fl: side, x: m + side * (who === 'Peanut' ? 395 : 360), y: 412 + 480 * (1 - ease.out(part(t, at, at + 0.5))) + 520 * ease.in(part(t, DUCK, END)) });
    }
    return t >= END;
  }
  function finish(view) { view.act = view.cam = null; view.pups = []; view.rise = view.shade = 0; view.shake = 0; }
  T3.Intro = { begin, step, finish, END };
})();
