/* scene.js: the watercolour dog park, painted once into layers, plus the agility props. */
(function () {
  const { INK, blob, line, oval, hair, fur, Cel, rng, lerp, trace, sample } = T3;
  const H = 720;

  function wc(c, r, x, y, rx, ry, col, a, n) { // one loose watercolour dab
    c.fillStyle = col;
    for (let k = 0; k < (n || 4); k++) {
      const p = [], m = 9; for (let i = 0; i < m; i++) { const q = (i / m) * 6.283, s = 0.78 + r() * 0.36; p.push([x + Math.cos(q) * rx * s, y + Math.sin(q) * ry * s]); }
      c.globalAlpha = a; c.beginPath(); trace(c, p, true); c.fill();
    }
    c.globalAlpha = 1;
  }
  function puffs(c, pts, step, bump) { // scalloped leaf or cloud edge
    const s = sample(pts, true, step); let area = 0;
    for (let i = 0; i < s.length; i++) { const a = s[i], b = s[(i + 1) % s.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const f = area > 0 ? 1 : -1; c.moveTo(s[0][0], s[0][1]);
    for (let i = 0; i < s.length; i++) { const p = s[i], q = s[(i + 1) % s.length], dx = q[0] - p[0], dy = q[1] - p[1]; c.quadraticCurveTo(p[0] + dx / 2 + dy * f * bump, p[1] + dy / 2 - dx * f * bump, q[0], q[1]); }
    c.closePath();
  }
  const ring = (r, x, y, rx, ry, n, j) => { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, s = 1 + (r() - 0.5) * (j || 0.2); p.push([x + Math.cos(a) * rx * s, y + Math.sin(a) * ry * s]); } return p; };

  function foliage(c, r, x, y, rx, ry, pal, o) {
    o = o || {}; const p = ring(r, x, y, rx, ry, 9, 0.22);
    c.beginPath(); puffs(c, p, o.step || 34, 0.85); c.fillStyle = pal[0]; c.fill();
    c.save(); c.beginPath(); puffs(c, p, o.step || 34, 0.85); c.clip();
    for (let i = 0; i < (o.n || 40); i++) { const u = r() * 6.283, v = Math.sqrt(r()), X = x + Math.cos(u) * rx * v, Y = y + Math.sin(u) * ry * v, lit = (Y - y) / ry + (X - x) / rx * 0.35 < -0.1 + r() * 0.3; wc(c, r, X, Y, 18 + r() * rx * 0.2, 14 + r() * ry * 0.18, lit ? pal[1] : pal[2], 0.16, 3); }
    for (let i = 0; i < (o.n || 40) * 0.8; i++) { const X = x + (r() - 0.5) * rx * 1.8, Y = y + (r() - 0.5) * ry * 1.8; c.beginPath(); c.arc(X, Y, 7 + r() * 9, 3.5, 5.7); c.lineWidth = 2.2; c.strokeStyle = Y < y ? 'rgba(255,248,205,.5)' : 'rgba(45,62,38,.32)'; c.stroke(); }
    c.restore();
    c.beginPath(); puffs(c, p, o.step || 34, 0.85); c.lineWidth = o.lw || 3; c.strokeStyle = o.ink || 'rgba(52,58,38,.7)'; c.stroke();
  }
  function trunk(c, r, x, y0, y1, w, lean) {
    const p = [[x - w * 0.9, y1], [x - w * 0.5, y1 - 40], [x - w * 0.42 + lean * 0.5, (y0 + y1) / 2], [x - w * 0.34 + lean, y0], [x + w * 0.34 + lean, y0], [x + w * 0.42 + lean * 0.5, (y0 + y1) / 2], [x + w * 0.55, y1 - 40], [x + w, y1]];
    c.beginPath(); trace(c, p, true); c.fillStyle = '#8b6a4a'; c.fill(); c.save(); c.clip();
    for (let i = 0; i < 26; i++) wc(c, r, x + (r() - 0.5) * w * 1.6 + lean * 0.5, y0 + r() * (y1 - y0), 5 + r() * 7, 24 + r() * 26, r() < 0.5 ? '#6a4c34' : '#b08c62', 0.18, 2);
    for (let i = 0; i < 14; i++) { const X = x + (r() - 0.5) * w + lean * 0.4, Y = y0 + r() * (y1 - y0); line(c, r, [[X, Y], [X + 3, Y + 22], [X - 1, Y + 44]], { lw: 2, ink: 'rgba(50,32,20,.45)' }); }
    c.restore(); c.beginPath(); trace(c, p, true); c.lineWidth = 3.4; c.strokeStyle = 'rgba(48,32,22,.8)'; c.stroke();
  }
  const G1 = ['#8fa56b', '#c3cd86', '#5f7c50'], G2 = ['#a9b58a', '#cfd5a8', '#869a74'], G3 = ['#7b9460', '#b1be76', '#4c6a47'], AUT = ['#c99a55', '#ebc479', '#9f7038'];

  function layer(W, h, s, fn, top) { const k = document.createElement('canvas'); k.width = Math.ceil(W * s); k.height = Math.ceil(h * s); const c = k.getContext('2d'); c.scale(s, s); c.translate(0, -(top || 0)); fn(c); return k; }

  // W: how wide the park is. TOP and BOT: how much of it can be seen, up and down
  function build(W, s, TOP, BOT) {
    const L = { s }, HOR = 400, GROUND = T3.GROUND, tall = BOT - TOP;
    L.sky = layer(W, tall, s, (c) => {
      const r = rng(7), g = c.createLinearGradient(0, 0, 0, HOR + 60);
      g.addColorStop(0, '#9fc3bd'); g.addColorStop(0.5, '#d3dcc0'); g.addColorStop(1, '#f5e4b8'); c.fillStyle = g; c.fillRect(0, TOP, W, tall);
      for (let i = 0; i < 90; i++) wc(c, r, r() * W, TOP + r() * (HOR - TOP), 60 + r() * 130, 16 + r() * 34, ['#fdf3d4', '#8fb8b6', '#f3d9a2', '#c5d6c2'][(r() * 4) | 0], 0.05, 3);
      const sx = W * 0.7, sy = 118; let q = c.createRadialGradient(sx, sy, 10, sx, sy, 330); q.addColorStop(0, 'rgba(255,246,208,.95)'); q.addColorStop(0.2, 'rgba(255,240,190,.6)'); q.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = q; c.fillRect(0, TOP, W, HOR + 60 - TOP);
      c.save(); c.translate(sx, sy); c.globalAlpha = 0.16; c.fillStyle = '#fff6d2'; for (let i = 0; i < 16; i++) { c.rotate(6.283 / 16); c.beginPath(); c.moveTo(0, 0); c.lineTo(W, -W * 0.058); c.lineTo(W, W * 0.058); c.fill(); } c.restore();
      c.globalAlpha = 0.95; oval(c, r, sx, sy, 44, 44, { fill: '#fff4cb', lw: 2.6, ink: 'rgba(170,120,50,.5)' }); c.globalAlpha = 1;
      // skyline beyond the trees
      let x = -20; while (x < W + 40) { const w = 34 + r() * 46, h = 56 + r() * 120; c.fillStyle = '#a5bdb2'; c.globalAlpha = 0.75; c.fillRect(x, HOR - 34 - h, w, h + 60); c.globalAlpha = 0.5; c.fillStyle = '#e9e3bf'; for (let a = 8; a < w - 9; a += 13) for (let b = 12; b < h; b += 18) if (r() < 0.55) c.fillRect(x + a, HOR - 34 - h + b, 6, 9); c.globalAlpha = 0.5; c.strokeStyle = '#6f8a80'; c.lineWidth = 2; c.strokeRect(x, HOR - 34 - h, w, h + 60); c.globalAlpha = 1; x += w + r() * 14 - 4; }
    }, TOP);
    L.cloud = layer(520, 170, s, (c) => {
      const r = rng(12); for (const [x, y, k] of [[150, 100, 1], [390, 78, 0.72]]) {
        const p = [[x - 120 * k, y + 28 * k], [x - 92 * k, y - 14 * k], [x - 36 * k, y - 46 * k], [x + 28 * k, y - 40 * k], [x + 80 * k, y - 12 * k], [x + 118 * k, y + 26 * k], [x, y + 38 * k]];
        c.beginPath(); puffs(c, p, 40 * k, 0.6); c.fillStyle = '#fdf6df'; c.globalAlpha = 0.93; c.fill(); c.save(); c.clip(); wc(c, r, x + 12, y + 32 * k, 120 * k, 20 * k, '#c7cfb9', 0.3, 4); c.restore(); c.globalAlpha = 0.55; c.beginPath(); puffs(c, p, 40 * k, 0.6); c.lineWidth = 2.6; c.strokeStyle = '#8a8f78'; c.stroke(); c.globalAlpha = 1;
      }
    });
    L.tree = [0, 1, 2].map((n) => layer(200, 270, s, (c) => { const r = rng(70 + n); trunk(c, r, 100, 110, 262, 13, 4); foliage(c, r, 100, 86, [74, 62, 82][n], [76, 84, 66][n], [G2, G1, AUT][n], { n: 44, step: 30, lw: 2.6, ink: 'rgba(60,72,46,.6)' }); }));
    L.trees = []; for (let i = 0, n = Math.round(W / 205); i < n; i++) { const r = rng(90 + i), x = (i + 0.5) / n * W + (r() - 0.5) * 60; L.trees.push({ x, y: HOR + 4, k: 0.8 + r() * 0.35, art: i % 5 === 3 ? 2 : i % 2, near: false, a: 0, v: 0, st: 'up', t: 0 }); }
    [[0.17, 1.2, 1], [0.52, 1.05, 0], [0.7, 1.22, 2], [0.85, 1.08, 1]].forEach(([f, k, art]) => L.trees.push({ x: f * W, y: HOR + 62, k, art, near: true, a: 0, v: 0, st: 'up', t: 0 }));
    L.back = layer(W + 60, tall, s, (c) => {
      const r = rng(21), w = W + 60;
      for (let x = -30; x < w + 60; x += 74 + r() * 34) foliage(c, r, x, HOR - 30 - r() * 34, 74 + r() * 26, 62 + r() * 26, r() < 0.14 ? AUT : G2, { n: 22, lw: 2, ink: 'rgba(80,96,66,.45)' });
      // lawn
      const g = c.createLinearGradient(0, HOR - 6, 0, H); g.addColorStop(0, '#c4c988'); g.addColorStop(0.5, '#a9b667'); g.addColorStop(1, '#8ba055');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, HOR + 14); c.bezierCurveTo(w * 0.3, HOR - 18, w * 0.6, HOR + 22, w, HOR - 4); c.lineTo(w, H); c.lineTo(0, H); c.fill();
      for (let i = 0; i < 150; i++) wc(c, r, r() * w, HOR + 24 + r() * 220, 50 + r() * 110, 6 + r() * 16, ['#d9d794', '#8ba256', '#b9c275', '#789350'][(r() * 4) | 0], 0.1, 3);
      // winding path to the gate
      const gx = w * 0.36; c.fillStyle = '#dcc08a'; c.beginPath(); c.moveTo(gx - 46, HOR + 8); c.bezierCurveTo(gx - 70, HOR + 70, gx + 150, HOR + 90, gx + 40, HOR + 210); c.lineTo(gx + 330, HOR + 210); c.bezierCurveTo(gx + 330, HOR + 90, gx + 10, HOR + 80, gx + 46, HOR + 8); c.fill();
      for (let i = 0; i < 40; i++) wc(c, r, gx + 30 + r() * 180, HOR + 30 + r() * 150, 22, 5, r() < 0.5 ? '#c19e66' : '#efdcae', 0.12, 2);
      // chain-link fence
      const fy = HOR - 58, fh = 74; c.strokeStyle = 'rgba(84,88,76,.42)'; c.lineWidth = 1.5; c.beginPath();
      for (let x = -80; x < w + 80; x += 15) { if (x > gx - 104 && x < gx + 96) continue; c.moveTo(x, fy); c.lineTo(x + fh * 0.8, fy + fh); c.moveTo(x + fh * 0.8, fy); c.lineTo(x, fy + fh); } c.stroke();
      for (let x = 24; x < w; x += 118) { if (Math.abs(x - gx) < 96) continue; line(c, r, [[x, fy - 10], [x, fy + fh + 6]], { lw: 8, ink: 'rgba(66,64,54,.8)' }); line(c, r, [[x, fy - 10], [x, fy + fh + 6]], { lw: 3.5, ink: '#a9a894', w: 0 }); }
      line(c, r, [[0, fy], [gx - 92, fy + 1]], { lw: 5, ink: 'rgba(66,64,54,.75)' }); line(c, r, [[gx + 92, fy], [w, fy]], { lw: 5, ink: 'rgba(66,64,54,.75)' });
      // the DOG PARK arch
      for (const q of [-86, 86]) { c.fillStyle = '#a4764a'; c.fillRect(gx + q - 10, HOR - 190, 20, 212); c.lineWidth = 3.4; c.strokeStyle = 'rgba(48,30,20,.85)'; c.strokeRect(gx + q - 10, HOR - 190, 20, 212); for (let i = 0; i < 6; i++) line(c, r, [[gx + q - 4 + r() * 8, HOR - 180 + i * 32], [gx + q - 3 + r() * 8, HOR - 158 + i * 32]], { lw: 1.6, ink: 'rgba(60,36,20,.6)' }); oval(c, r, gx + q, HOR - 200, 14, 13, { fill: '#c98f55', lw: 3.4 }); }
      const S = [[gx - 122, HOR - 158], [gx - 60, HOR - 184], [gx, HOR - 192], [gx + 60, HOR - 184], [gx + 122, HOR - 158], [gx + 118, HOR - 112], [gx + 58, HOR - 134], [gx, HOR - 141], [gx - 58, HOR - 134], [gx - 118, HOR - 112]];
      c.beginPath(); c.moveTo(S[0][0], S[0][1]); c.quadraticCurveTo(gx, HOR - 222, S[4][0], S[4][1]); c.lineTo(S[5][0], S[5][1]); c.quadraticCurveTo(gx, HOR - 172, S[9][0], S[9][1]); c.closePath(); c.fillStyle = '#7d3b2b'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      c.fillStyle = '#f7e2ad'; c.font = '34px Ranchers, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      'DOG PARK'.split('').forEach((ch, i) => { const u = (i - 3.5) / 3.5; c.save(); c.translate(gx + u * 88, HOR - 165 + u * u * 15); c.rotate(u * 0.26); c.fillText(ch, 0, 0); c.restore(); });
      // lamp posts
      for (const x of [w * 0.08, w * 0.62, w * 0.93]) { line(c, r, [[x, HOR + 26], [x, HOR - 150]], { lw: 9, ink: 'rgba(40,36,34,.85)' }); blob(c, r, [[x - 15, HOR - 150], [x + 15, HOR - 150], [x + 21, HOR - 186], [x - 21, HOR - 186]], { fill: '#fdf0bd', lw: 4, ink: 'rgba(40,36,34,.85)' }); blob(c, r, [[x - 26, HOR - 184], [x, HOR - 204], [x + 26, HOR - 184]], { fill: '#4d4a45', lw: 3 }); }
      // far-off regulars: tiny dogs minding their own business
      const pup = (x, y, k, col, f) => { c.save(); c.translate(x, y); c.scale(k * f, k); c.globalAlpha = 0.85; const o = { fill: col, lw: 3, ink: 'rgba(50,40,30,.7)', w: 1 }; for (const q of [-14, -5, 12, 19]) line(c, r, [[q, 0], [q, 14]], { lw: 5, ink: 'rgba(50,40,30,.75)' }); blob(c, r, [[-20, -6], [0, -13], [20, -8], [24, 3], [0, 6], [-20, 4]], o); oval(c, r, -26, -16, 11, 10, o); line(c, r, [[22, -8], [34, -22]], { lw: 5, ink: 'rgba(50,40,30,.75)' }); oval(c, r, -20, -18, 5, 9, { fill: '#6e4b30', lw: 2 }); c.restore(); };
      pup(w * 0.5, HOR + 48, 0.8, '#efe0c2', 1); pup(w * 0.555, HOR + 42, 0.72, '#8f6a48', -1); pup(w * 0.17, HOR + 52, 0.85, '#5b5a60', -1);
      oval(c, r, w * 0.527, HOR + 34, 5, 5, { fill: '#d6e24a', lw: 2, ink: 'rgba(50,40,30,.7)' });
      // framing trees
      trunk(c, r, w * 0.02 + 26, 120, HOR + 96, 40, 14); foliage(c, r, w * 0.02 + 20, 74, 190, 118, G1, { n: 90, step: 40 }); foliage(c, r, w * 0.02 + 150, 130, 98, 62, G3, { n: 40, step: 34 });
      trunk(c, r, w * 0.965, 110, HOR + 84, 34, -12); foliage(c, r, w * 0.97, 66, 170, 112, G3, { n: 80, step: 40 }); foliage(c, r, w * 0.885, 122, 82, 54, G1, { n: 36, step: 32 });
      // hedge behind the action
      for (let x = -20; x < w + 60; x += 112 + r() * 60) if (Math.abs(x - gx - 90) > 170) foliage(c, r, x, HOR + 74 + r() * 12, 70 + r() * 24, 34 + r() * 12, r() < 0.5 ? G1 : G3, { n: 20, step: 24, lw: 2.6 });
      for (let i = 0; i < 26; i++) { const x = r() * w, y = HOR + 104 + r() * 60; for (let k = 0; k < 5; k++) oval(c, r, x + Math.cos(k * 1.256) * 5, y + Math.sin(k * 1.256) * 5, 3.6, 3.6, { fill: ['#fff3d2', '#e9a13b', '#d8654a'][i % 3], lw: 0, w: 1 }); }
    }, TOP);
    L.ground = layer(W + 80, tall + 50, s, (c) => { // a little too big all round, so no edge shows when the park shakes
      c.translate(40, 0);
      const r = rng(33), y = GROUND - 64;
      const g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#d6ae72'); g.addColorStop(0.5, '#cb9c62'); g.addColorStop(0.66, '#8f6039'); g.addColorStop(1, '#4e311f');
      const top = []; for (let x = -60; x <= W + 120; x += 60) top.push([x, y + (r() - 0.5) * 7]);
      const shape = () => { c.beginPath(); trace(c, top, false); c.lineTo(W + 120, BOT + 60); c.lineTo(-60, BOT + 60); c.closePath(); };
      shape(); c.fillStyle = g; c.fill(); c.save(); shape(); c.clip();
      for (let i = 0; i < 120; i++) { const Y = y + r() * (BOT - y); wc(c, r, r() * W, Y, 40 + r() * 80, 5 + r() * 10, Y < GROUND + 18 ? (r() < 0.5 ? '#f0d29a' : '#b98850') : (r() < 0.5 ? '#a8774a' : '#3f2718'), 0.13, 3); }
      // lip of the path, then buried treasure below it
      line(c, r, top.map((p, i) => [p[0], GROUND + 24 + (i % 3) * 5]), { lw: 5, ink: 'rgba(52,30,18,.65)' });
      for (let i = 0; i < W / 26; i++) oval(c, r, r() * W, GROUND + 40 + r() * 128, 4 + r() * 11, 3 + r() * 7, { fill: r() < 0.5 ? '#a98a68' : '#75543a', lw: 2.4, ink: 'rgba(40,24,14,.7)' });
      const bone = (x, Y, a, k) => { c.save(); c.translate(x, Y); c.rotate(a); c.scale(k, k); T3.bone(c, r, '#eadbb8'); c.restore(); };
      bone(W * 0.31, GROUND + 60, 0.35, 0.7); bone(W * 0.55, GROUND + 64, -0.25, 0.8); bone(W * 0.7, GROUND + 56, 0.6, 0.55); bone(W * 0.2, GROUND + 66, -0.4, 0.56); bone(W * 0.44, GROUND + 128, 0.2, 0.75); bone(W * 0.62, GROUND + 136, -0.5, 0.6);
      oval(c, r, W * 0.435, GROUND + 60, 16, 16, { fill: '#cbd447', lw: 4 }); line(c, r, [[W * 0.435 - 12, GROUND + 53], [W * 0.435, GROUND + 61], [W * 0.435 - 8, GROUND + 73]], { lw: 3, ink: '#f7f7da' });
      c.restore();
      // grass fringe
      for (let i = 0; i < W / 5; i++) { const x = r() * (W + 80) - 40; hair(c, x, y + 7, -Math.PI / 2 + (r() - 0.5) * 0.9, 13 + r() * 19, 7, (r() - 0.5) * 12, ['#8ea653', '#6f8c45', '#b3c06b', '#56743a'][(r() * 4) | 0]); }
      for (let i = 0; i < W / 22; i++) { const x = r() * W, Y = GROUND + 30; for (let k = 0; k < 4; k++) hair(c, x + k * 4, Y + 5, -Math.PI / 2 + (k - 1.5) * 0.35, 15 + r() * 11, 6, 3, k % 2 ? '#7f984a' : '#5d7a3c'); }
      for (let i = 0; i < 9; i++) { const x = 60 + r() * (W - 120), Y = GROUND - 34 + r() * 46; c.globalAlpha = 0.32; c.fillStyle = '#6b4525'; c.beginPath(); c.ellipse(x, Y, 9, 5, 0, 0, 7); c.fill(); for (let k = -1; k <= 1; k++) { c.beginPath(); c.ellipse(x + k * 8, Y - 8, 3.4, 2.6, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
    }, TOP);
    L.front = layer(W, tall, s, (c) => {
      // soft dark foliage in the near corners, as if out of focus
      const r = rng(44); const soft = (x, y, rx, ry) => { for (let k = 5; k >= 0; k--) { c.globalAlpha = 0.24; c.fillStyle = '#22301f'; c.beginPath(); puffs(c, ring(r, x, y, rx + k * 5, ry + k * 5, 9, 0.14), 38, 0.8); c.fill(); } c.globalAlpha = 1; };
      soft(-26, BOT + 26, 130, 62); soft(W + 20, BOT + 30, 120, 56);
      for (let i = 0; i < 9; i++) { c.globalAlpha = 0.7; hair(c, 20 + i * 15, BOT - 6, -Math.PI / 2 + 0.1 + (i - 3) * 0.13, 70 + r() * 40, 13, 14, '#26371f'); hair(c, W - 14 - i * 14, BOT - 4, -Math.PI / 2 - 0.1 - (i - 3) * 0.13, 60 + r() * 40, 13, -14, '#26371f'); } c.globalAlpha = 1;
      for (let i = 0; i < 7; i++) { c.globalAlpha = 0.75; hair(c, -10 + i * 24, TOP - 12, Math.PI / 2 + 0.5 - i * 0.16, 66 + r() * 22, 30, 12, '#2a3a22'); hair(c, W + 10 - i * 22, TOP - 12, Math.PI / 2 - 0.5 + i * 0.16, 62 + r() * 22, 28, -12, '#2a3a22'); } c.globalAlpha = 1;
    }, TOP);
    // old film: vignette and grain tiles
    L.vig = layer(W, H, Math.min(s, 0.5), (c) => { const g = c.createRadialGradient(W / 2, H * 0.48, H * 0.42, W / 2, H * 0.5, Math.max(W * 0.62, H)); g.addColorStop(0, 'rgba(60,30,10,0)'); g.addColorStop(0.7, 'rgba(50,24,8,.2)'); g.addColorStop(1, 'rgba(24,10,4,.68)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
    L.grain = [0, 1, 2, 3].map((n) => { const k = document.createElement('canvas'); k.width = k.height = 256; const c = k.getContext('2d'), d = c.createImageData(256, 256), r = rng(500 + n); for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v < 0.5 ? 20 : 255; d.data[i + 3] = Math.abs(v - 0.5) * 34; } c.putImageData(d, 0, 0); return k; });
    return L;
  }

  /* ------------------------------------------------ props. 0,0 = middle of the base; h = standing height */
  const P = {
    hydrant: { w: 66, h: 98, cover: [58, 98], box: [-60, -124, 60, 20] },
    tunnel: { w: 226, h: 114, cover: [220, 114], box: [-140, -138, 140, 22] },
    doghouse: { w: 176, h: 172, cover: [170, 172], box: [-125, -215, 125, 22] },
    bench: { w: 214, h: 80, cover: null, box: [-130, -140, 130, 20] },
    tire: { w: 180, h: 208, cover: null, box: [-115, -240, 115, 20] },
    tower: { w: 170, h: 200, cover: [160, 200], box: [-115, -285, 115, 22] },
    hurdle: { w: 106, h: 66, cover: null, box: [-80, -100, 80, 20] },
    mess: { w: 66, h: 40, cover: null, box: [-60, -76, 60, 20] },
  };
  const plank = (c, r, x, y, w, h, col) => { blob(c, r, [[x, y], [x + w * 0.5, y + 1], [x + w, y], [x + w, y + h * 0.5], [x + w, y + h], [x + w * 0.5, y + h - 1], [x, y + h], [x, y + h * 0.5]], { fill: col, lw: 5, w: 1.4 }); };
  const box = (c, r, x, y, w, h, col, lw) => { c.beginPath(); const j = () => (r() - 0.5) * 2; c.moveTo(x + j(), y + j()); c.lineTo(x + w + j(), y + j()); c.lineTo(x + w + j(), y + h + j()); c.lineTo(x + j(), y + h + j()); c.closePath(); c.fillStyle = col; c.fill(); if (lw !== 0) { c.lineWidth = lw || 5; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); } };
  const grainy = (c, r, x, y, w, h, n) => { for (let i = 0; i < n; i++) { const X = x + r() * w * 0.8, Y = y + 4 + r() * (h - 8); line(c, r, [[X, Y], [X + 10 + r() * 16, Y + (r() - 0.5) * 3]], { lw: 2, ink: 'rgba(70,38,18,.5)' }); } };
  const art = {
    hydrant(c, r) {
      const R = '#d8432f', D = '#a42a1f';
      blob(c, r, [[-32, 4], [-34, -10], [34, -10], [32, 4]], { fill: D }); box(c, r, -23, -72, 46, 62, R);
      c.fillStyle = D; c.globalAlpha = 0.6; c.fillRect(8, -70, 13, 58); c.globalAlpha = 1; c.fillStyle = '#ff8a70'; c.globalAlpha = 0.7; c.fillRect(-18, -68, 7, 54); c.globalAlpha = 1;
      blob(c, r, [[-24, -74], [-20, -92], [0, -99], [20, -92], [24, -74]], { fill: R }); blob(c, r, [[-30, -70], [30, -70], [30, -78], [-30, -78]], { fill: '#f2c14b', lw: 4.6 });
      blob(c, r, [[-7, -97], [7, -97], [6, -106], [-6, -106]], { fill: '#f2c14b', lw: 4 });
      for (const s of [-1, 1]) blob(c, r, [[s * 22, -56], [s * 37, -58], [s * 39, -38], [s * 22, -38]], { fill: '#f2c14b', lw: 4.6 });
      oval(c, r, 0, -44, 13, 13, { fill: '#f2c14b', lw: 5 }); oval(c, r, 0, -44, 5, 5, { fill: INK, lw: 0 });
    },
    hurdle(c, r) { // the little agility jump
      for (const y of [-62, -34]) { box(c, r, -44, y, 88, 13, '#fff6d8'); for (let i = 0; i < 3; i++) box(c, r, -36 + i * 29, y, 15, 13, '#3f7fb0', 3); }
      for (const s of [-1, 1]) { box(c, r, s * 49 - 7, -80, 14, 82, '#d8432f'); box(c, r, s * 49 - 7, -56, 14, 16, '#fff6d8', 3); box(c, r, s * 49 - 7, -26, 14, 14, '#fff6d8', 3); box(c, r, s * 49 - 20, -4, 40, 9, '#8d2a21'); oval(c, r, s * 49, -84, 8, 8, { fill: '#f0c04c', lw: 4.4 }); }
    },
    mess(c, r) { // somebody did not clean up
      blob(c, r, [[-34, 2], [-29, -13], [0, -17], [29, -13], [34, 2], [18, 8], [-18, 8]], { fill: '#8a5a33', lw: 5 }); blob(c, r, [[-24, -14], [-18, -29], [0, -33], [18, -29], [24, -14], [10, -8], [-10, -8]], { fill: '#8a5a33', lw: 5 }); blob(c, r, [[-13, -30], [-6, -45], [8, -58], [7, -47], [14, -38], [12, -29], [0, -24]], { fill: '#8a5a33', lw: 5 });
      c.globalAlpha = 0.5; oval(c, r, -13, -22, 5, 3, { fill: '#c99663', lw: 0 }); c.globalAlpha = 1; for (const s of [-1, 1]) line(c, r, [[s * 30, -34], [s * 35, -44], [s * 29, -53], [s * 34, -63]], { lw: 4, ink: '#6f9a2c' });
    },
    tunnel(c, r) {
      const cols = ['#3f7fb0', '#f0c04c']; for (let i = 6; i >= 0; i--) { const x = -92 + i * 28; blob(c, r, [[x - 18, 2], [x - 22, -56], [x - 10, -108], [x + 12, -114], [x + 34, -106], [x + 42, -56], [x + 38, 2]], { fill: cols[i % 2], lw: 5 }); }
      c.globalAlpha = 0.25; c.fillStyle = '#10202c'; c.fillRect(-80, -30, 178, 30); c.globalAlpha = 0.4; c.fillStyle = '#fff'; c.fillRect(-60, -104, 140, 7); c.globalAlpha = 1;
      oval(c, r, -92, -54, 27, 56, { fill: '#e8603c', lw: 6 }); oval(c, r, -91, -52, 18, 45, { fill: '#2a1712', lw: 4 }); oval(c, r, -86, -46, 9, 32, { fill: '#130a08', lw: 0 });
    },
    doghouse(c, r) {
      box(c, r, -78, -112, 156, 116, '#c8834a'); for (let i = 0; i < 5; i++) { line(c, r, [[-76, -92 + i * 22], [76, -91 + i * 22]], { lw: 3, ink: 'rgba(70,36,16,.75)' }); } grainy(c, r, -72, -108, 140, 106, 14);
      c.beginPath(); c.moveTo(-34, 3); c.lineTo(-34, -48); c.bezierCurveTo(-34, -92, 34, -92, 34, -48); c.lineTo(34, 3); c.closePath(); c.fillStyle = '#23120d'; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
      c.globalAlpha = 0.9; for (const x of [-10, 12]) oval(c, r, x, -42, 6, 7, { fill: '#ffe89a', lw: 0 }); c.globalAlpha = 1; for (const x of [-9, 13]) oval(c, r, x, -41, 2.4, 4, { fill: INK, lw: 0 });
      c.beginPath(); c.moveTo(-98, -100); c.lineTo(-52, -172); c.lineTo(52, -172); c.lineTo(98, -100); c.closePath(); c.fillStyle = '#b5372b'; c.fill(); c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
      for (let k = 0; k < 3; k++) { const y = -154 + k * 19, w = 60 + k * 13; line(c, r, [[-w, y], [w, y]], { lw: 3.4, ink: 'rgba(60,14,10,.8)' }); for (let i = 0; i < 6; i++) { const x = -w + 14 + (k % 2) * 12 + i * (w / 3); if (x < w) line(c, r, [[x, y], [x - 3, y + 17]], { lw: 3, ink: 'rgba(60,14,10,.7)' }); } }
      box(c, r, -58, -180, 116, 12, '#8d2a21'); blob(c, r, [[-42, -106], [42, -106], [42, -84], [-42, -84]], { fill: '#f7e2ad', lw: 4 }); c.fillStyle = INK; c.font = '19px Ranchers, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BEWARE', 0, -94);
    },
    bench(c, r) {
      for (const x of [-82, 82]) { line(c, r, [[x, -78], [x - 6, 2]], { lw: 13 }); line(c, r, [[x, -78], [x + 8, -132]], { lw: 12 }); }
      for (let i = 0; i < 2; i++) plank(c, r, -108, -132 + i * 24, 216, 17, '#5f8a52'); plank(c, r, -112, -82, 224, 13, '#79a566'); plank(c, r, -112, -68, 224, 10, '#4f7745');
      grainy(c, r, -100, -132, 190, 42, 9);
    },
    tire(c, r) {
      for (const s of [-1, 1]) { box(c, r, s * 74 - 9, -200, 18, 204, '#f0c04c'); for (let i = 0; i < 4; i++) box(c, r, s * 74 - 9, -186 + i * 52, 18, 24, '#d8432f', 3); box(c, r, s * 74 - 26, -4, 52, 10, '#6d4a2e'); }
      box(c, r, -94, -210, 188, 18, '#f0c04c'); for (let i = 0; i < 4; i++) box(c, r, -78 + i * 46, -210, 22, 18, '#d8432f', 3);
      for (const s of [-1, 1]) line(c, r, [[s * 34, -192], [s * 30, -150]], { lw: 4 });
      oval(c, r, 0, -100, 58, 60, { lw: 30, n: 12 }); oval(c, r, 0, -100, 58, 60, { lw: 20, ink: '#4a4747', n: 12 }); oval(c, r, 0, -100, 62, 64, { lw: 4, ink: '#7f7b78', n: 12 });
    },
    tower(c, r) {
      box(c, r, -78, -186, 156, 190, '#b97a45'); for (let i = 0; i < 6; i++) line(c, r, [[-78 + i * 26, -184], [-78 + i * 26, 2]], { lw: 3.4, ink: 'rgba(60,30,14,.8)' });
      for (let i = 0; i < 12; i++) { const X = -70 + r() * 140, Y = -170 + r() * 150; line(c, r, [[X, Y], [X + 1, Y + 14 + r() * 14]], { lw: 2, ink: 'rgba(70,38,18,.5)' }); }
      for (const [x, y, k] of [[-50, -150, 0], [-8, -128, 1], [44, -152, 2], [-40, -90, 3], [22, -78, 0], [54, -100, 1], [-54, -38, 2], [4, -30, 3], [46, -44, 0]]) oval(c, r, x, y, 13, 10, { fill: ['#e8603c', '#3f7fb0', '#f0c04c', '#6fa84f'][k], lw: 4.4 });
      plank(c, r, -90, -204, 180, 18, '#d59a5c'); line(c, r, [[62, -204], [62, -272]], { lw: 8 });
      blob(c, r, [[62, -272], [18, -266], [30, -250], [16, -234], [62, -238]], { fill: '#b5372b', lw: 5 }); c.fillStyle = '#f7e2ad'; c.beginPath(); c.arc(45, -249, 5, 0, 7); c.fill(); for (const [a, b] of [[37, -256], [43, -260], [50, -259]]) { c.beginPath(); c.arc(a, b, 2.4, 0, 7); c.fill(); }
    },
  };
  const BIG = 1.08; const cels = {}; for (const k in P) cels[k] = new Cel('prop-' + k, P[k].box, art[k], { zoom: 1.08 });
  T3.bone = (c, r, col, lw) => { const p = [[-30, -7], [-44, -17], [-54, -7], [-46, 0], [-54, 7], [-44, 17], [-30, 7], [30, 7], [44, 17], [54, 7], [46, 0], [54, -7], [44, -17], [30, -7]]; blob(c, r, p, { fill: col || '#fbf1d8', lw: lw || 5, w: 1 }); };
  T3.Scene = { build, PROPS: P, drawProp: (c, k, i) => { c.save(); c.scale(BIG, BIG); cels[k].draw(c, i); c.restore(); }, wc, puffs };
})();
