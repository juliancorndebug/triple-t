/* audio.js: the orchestra and the noises. Everything is a recording in audio/, played through Web Audio. */
(function () {
  const T3 = window.T3, buf = {}, V = { music: 0.62, sfx: 0.9 };
  let ctx, master, mus, fx, low, cur = null, want = null, shift = 0, muted = false, woozy = null, pace = 1;
  try { muted = localStorage.getItem('triplet.muted') === '1'; } catch (e) {}

  function setup() {
    if (ctx) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ctx = new A({ latencyHint: 'interactive' }); master = ctx.createGain(); master.gain.value = muted ? 0 : 1; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.18; master.connect(lim); lim.connect(ctx.destination);
    low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 20000; low.connect(master); mus = ctx.createGain(); mus.gain.value = V.music; mus.connect(low); fx = ctx.createGain(); fx.gain.value = V.sfx; fx.connect(master);
    for (const n of ['sfx', 'title', 'boss']) fetch('audio/' + n + '.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((a) => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then((b) => {
      buf[n] = b; if (n === 'sfx') { const d = b.getChannelData(0), rate = b.sampleRate; for (let i = 0; i < rate * 0.28; i++) if (Math.abs(d[i]) > 0.3) { shift = i / rate - 0.1; break; } } // line up with the click at 0.1 s
      if (want && want.name === n) { const q = want; want = null; api.music(q.name, q.o); }
    }).catch(() => {});
  }
  const api = {
    get muted() { return muted; },
    setup, unlock() { setup(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); },
    toggle() { muted = !muted; if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02); try { localStorage.setItem('triplet.muted', muted ? '1' : '0'); } catch (e) {} return muted; },
    play(n, o) {
      const s = T3.SFX[n]; if (!ctx || !buf.sfx || !s || ctx.state !== 'running') return; o = o || {}; const q = ctx.createBufferSource(), g = ctx.createGain(); q.buffer = buf.sfx; q.playbackRate.value = o.rate || 1; g.gain.value = o.gain == null ? 1 : o.gain;
      let out = g; if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); out = p; } q.connect(g); out.connect(fx); q.start(ctx.currentTime + (o.delay || 0), Math.max(0, s[0] + shift), s[1]); return q;
    },
    music(name, o) {
      o = o || {}; if (!ctx) { want = name ? { name, o } : null; return; } const t = ctx.currentTime;
      if (cur && cur.name === name && !o.restart) return; if (cur) { const c = cur; c.g.gain.setTargetAtTime(0, t, o.fade || 0.12); c.q.stop(t + (o.fade || 0.12) * 6); cur = null; }
      if (!name) { want = null; return; } if (!buf[name]) { want = { name, o }; return; }
      const m = T3.MUSIC[name], q = ctx.createBufferSource(), g = ctx.createGain(); q.buffer = buf[name]; q.loop = true; q.loopStart = m.start; q.loopEnd = m.end; q.connect(g); g.connect(mus); q.start(t + (o.delay || 0), 0); cur = { name, q, g }; q.playbackRate.value = pace; if (woozy) wobble(true);
    },
    sleep(on) { if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {}); }, // silence while the game is not on screen
    level(v) { if (ctx) mus.gain.setTargetAtTime(V.music * v, ctx.currentTime, 0.08); },
    tempo(v) { pace = v; if (ctx && cur) cur.q.playbackRate.setTargetAtTime(woozy ? 0.93 * v : v, ctx.currentTime, 0.4); }, // the band plays a little faster in a pack fight
    muffle(on) { if (ctx) low.frequency.setTargetAtTime(on ? 520 : 20000, ctx.currentTime, 0.09); },
    sick(on) { if (!ctx || !!woozy === on) return; low.frequency.setTargetAtTime(on ? 1300 : 20000, ctx.currentTime, 0.25); wobble(on); },
    get ready() { return !!(buf.sfx && buf.title); }, get state() { return { ctx: ctx && ctx.state, bufs: Object.keys(buf), playing: cur && cur.name, shift }; },
  };
  function wobble(on) { // seasick strings while Triple T is poisoned
    if (woozy) { woozy.stop(); woozy = null; } if (!cur) return; cur.q.playbackRate.setTargetAtTime(on ? 0.93 * pace : pace, ctx.currentTime, 0.2); if (!on) return;
    woozy = ctx.createOscillator(); const g = ctx.createGain(); woozy.frequency.value = 0.8; g.gain.value = 0.035; woozy.connect(g); g.connect(cur.q.playbackRate); woozy.start();
  }
  T3.Audio = api;
})();
