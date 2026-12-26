/* art-fx.js: gusts, barks, stars, hearts and other loose cartoon bits. */
(function () {
  const { INK, blob, line, oval, hair, Cel, lerp, ease, rng } = T3;
  const fish = new Cel('fxFish', [-60, -34, 62, 34], (c, r) => {
    const b = { fill: '#f6f3dc', lw: 4.4, w: 1 };
    line(c, r, [[-22, 0], [38, 0]], { lw: 11 }); line(c, r, [[-22, 0], [38, 0]], { lw: 4.4, ink: '#f6f3dc', w: 0 });
    for (const [x, h] of [[-8, 17], [7, 14], [21, 10]]) { line(c, r, [[x + 5, -h], [x, 0], [x + 5, h]], { lw: 10 }); line(c, r, [[x + 5, -h], [x, 0], [x + 5, h]], { lw: 4, ink: '#f6f3dc', w: 0 }); }
    blob(c, r, [[34, 0], [54, -18], [49, 0], [54, 18]], b); blob(c, r, [[-54, 2], [-40, -17], [-20, -15], [-16, 0], [-20, 15], [-40, 17]], b);
    for (const s of [-1, 1]) line(c, r, [[-39 - 4, -4 - 4 * s], [-39 + 4, -4 + 4 * s]], { lw: 3.4, w: 0.4 });
  });
  const poop = new Cel('fxPoop', [-44, -52, 44, 36], (c, r) => {
    const f = { fill: '#8a5a33', lw: 5, w: 1.2 };
    blob(c, r, [[-36, 22], [-30, 6], [0, 2], [30, 6], [36, 22], [20, 30], [-20, 30]], f); blob(c, r, [[-26, 4], [-20, -12], [0, -16], [20, -12], [26, 4], [12, 11], [-12, 11]], f); blob(c, r, [[-15, -13], [-8, -30], [8, -46], [8, -34], [16, -24], [14, -12], [0, -6]], f);
    c.globalAlpha = 0.5; oval(c, r, -14, -4, 5, 3, { fill: '#c99663', lw: 0 }); c.globalAlpha = 1;
    for (const s of [-1, 1]) { oval(c, r, s * 10, 3, 6.4, 7.6, { fill: '#fffaf0', lw: 3, w: 0.6 }); oval(c, r, s * 10, 4, 2.8, 3.6, { fill: INK, lw: 0, w: 0.4 }); }
    line(c, r, [[-11, 16], [0, 22], [11, 16]], { lw: 4, w: 0.6 });
  });
  // Cookie's breath: a wobbling green stink-ball with her lunch still in it
  const ball = new Cel('fxBall', [-66, -66, 66, 66], (c, r) => {
    oval(c, r, 0, 0, 55, 55, { lw: 8, n: 12, fill: '#8fbf2f', ink: '#22330d', w: 3 });
    c.save(); c.beginPath(); c.arc(0, 0, 52, 0, 7); c.clip();
    let g = c.createRadialGradient(-16, -18, 4, 0, 0, 58); g.addColorStop(0, '#eef78e'); g.addColorStop(0.45, '#b2d643'); g.addColorStop(1, '#5c8d1f'); c.fillStyle = g; c.fillRect(-60, -60, 120, 120);
    for (const [x, y, R, a] of [[-26, -10, 22, 1], [20, 20, 24, 2.6], [22, -26, 17, 0.4], [-16, 30, 15, 4]]) { const q = []; for (let k = 0; k < 9; k++) { const b = a + k * 0.6; q.push([x + Math.cos(b) * R * (1 - k * 0.09), y + Math.sin(b) * R * (1 - k * 0.09)]); } line(c, r, q, { lw: 5, ink: 'rgba(60,96,20,.55)' }); }
    c.restore();
  });
  const tennis = new Cel('fxTennis', [-42, -42, 42, 42], (c, r) => {
    oval(c, r, 0, 0, 30, 30, { fill: '#d3e64a', lw: 6, n: 10, w: 1.4 }); c.save(); c.beginPath(); c.arc(0, 0, 27, 0, 7); c.clip(); c.globalAlpha = 0.35; oval(c, r, 8, 12, 26, 22, { fill: '#8ea31f', lw: 0 }); c.globalAlpha = 1;
    for (const s of [-1, 1]) line(c, r, [[s * 28, -22], [s * 11, -8], [s * 11, 10], [s * 28, 24]], { lw: 5, ink: '#fffbe6', w: 0.8 }); c.restore(); for (let i = 0; i < 9; i++) { const a = i * 0.7; line(c, r, [[Math.cos(a) * 29, Math.sin(a) * 29], [Math.cos(a + 0.12) * 35, Math.sin(a + 0.12) * 35]], { lw: 3 }); }
  });
  const frisbee = new Cel('fxFrisbee', [-62, -30, 62, 30], (c, r) => {
    blob(c, r, [[-50, 6], [-38, -9], [0, -15], [38, -9], [50, 6], [36, 14], [0, 17], [-36, 14]], { fill: '#e2503a', lw: 6, w: 1.2 }); blob(c, r, [[-30, -5], [0, -11], [30, -5], [0, 1]], { fill: '#ff8a6c', lw: 3.4, w: 1 });
    c.globalAlpha = 0.9; c.fillStyle = '#fff6d8'; for (const [x, y, q] of [[0, -4, 5], [-8, -7, 2.6], [0, -9, 2.6], [8, -7, 2.6]]) { c.beginPath(); c.ellipse(x, y, q * 1.4, q * 0.6, 0, 0, 7); c.fill(); } c.globalAlpha = 1; line(c, r, [[-44, 8], [0, 12], [44, 8]], { lw: 3.4, ink: '#8c2417', w: 0.8 });
  });
  T3.Fx = {
    ball(c, i, b, t) { // b: {r, vx, vy, a, sq, side}
      const s = b.r / 55, sp = Math.hypot(b.vx, b.vy) || 1;
      for (let k = 6; k > 0; k--) { const d = k * 20 * s; c.globalAlpha = 0.46 - k * 0.06; c.fillStyle = k % 2 ? '#a5cc3c' : '#7fae2c'; c.beginPath(); c.arc(-b.vx / sp * d + Math.sin(t * 9 + k) * 5, -b.vy / sp * d + Math.cos(t * 8 + k * 2) * 6, (46 - k * 5) * s, 0, 7); c.fill(); } c.globalAlpha = 1;
      c.save(); const q = b.sq * 0.36, st = Math.min(0.12, sp / 9000);
      if (b.side) c.scale(1 - q, 1 + q); else { c.translate(0, q * b.r * 0.7); c.scale(1 + q, 1 - q); }
      if (b.sq < 0.2) { const a = Math.atan2(b.vy, b.vx); c.rotate(a); c.scale(1 + st, 1 - st); c.rotate(-a); }
      c.scale(s, s); c.save(); c.rotate(b.a * 0.5); ball.draw(c, i);
      for (const [k, x, y, z, w] of [[fish, -14, -18, 0.6, 0.4], [poop, 16, 14, 0.62, -0.3], [fish, -14, 28, 0.42, -0.7]]) { c.save(); c.translate(x, y); c.rotate(w + Math.sin(t * 4 + x) * 0.25); c.scale(z, z); k.draw(c, i); c.restore(); }
      c.restore(); c.globalAlpha = 0.8; c.fillStyle = '#fbffd8'; c.beginPath(); c.ellipse(-22, -30, 14, 7, -0.6, 0, 7); c.fill(); c.globalAlpha = 1; c.restore();
      for (let k = 0; k < 3; k++) { const u = (t * 0.9 + k / 3) % 1; c.globalAlpha = 1 - u; line(c, rng(k + 3), [[-18 + k * 18, -b.r - 6 - u * 26], [-12 + k * 18, -b.r - 18 - u * 26], [-20 + k * 18, -b.r - 30 - u * 26]], { lw: 4.5, ink: '#7fae2c' }); } c.globalAlpha = 1;
    },
    tennis: (c, i) => tennis.draw(c, i), frisbee: (c, i) => frisbee.draw(c, i),
    // a lawn sprinkler: h = how high the water is right now
    sprinkler(c, i, h, t, warn) {
      const r = rng(600 + i % 3);
      if (h > 4) {
        const wob = (y, s) => s * (15 + Math.sin(y * 0.05 + t * 26) * 4 + (y / h) * 12); c.beginPath(); c.moveTo(-9, -16); for (let k = 1; k <= 8; k++) { const y = h * k / 8; c.lineTo(wob(y, -1), -16 - y); } c.quadraticCurveTo(-74, -h - 44, -62, -h + 22); c.quadraticCurveTo(-46, -h - 8, -20, -h + 6); c.lineTo(20, -h + 6); c.quadraticCurveTo(46, -h - 8, 62, -h + 22); c.quadraticCurveTo(74, -h - 44, wob(h, 1), -16 - h); for (let k = 8; k >= 1; k--) { const y = h * k / 8; c.lineTo(wob(y, 1), -16 - y); } c.lineTo(9, -16); c.closePath();
        c.fillStyle = '#8fd3f2'; c.fill(); c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); for (const s of [-6, 5]) line(c, r, [[s, -24], [s * 1.6 + 2, -h * 0.5], [s * 2, -h * 0.94]], { lw: 5, ink: '#e6f8ff' });
        for (let k = 0; k < 8; k++) { const u = (t * 2.2 + k * 0.29) % 1, a = (k % 2 ? 1 : -1) * (30 + (k * 37) % 60); oval(c, r, a * (0.5 + u), -h - 20 + u * u * 190, 6, 8, { fill: '#c5ecfb', lw: 3 }); }
      }
      c.save(); if (warn) c.translate(Math.sin(t * 70) * 3, Math.sin(t * 50) * 2);
      blob(c, r, [[-34, 4], [-28, -8], [28, -8], [34, 4]], { fill: '#4c7d3a', lw: 5 }); blob(c, r, [[-12, -6], [-10, -26], [10, -26], [12, -6]], { fill: '#d9b04a', lw: 5 }); blob(c, r, [[-19, -24], [19, -24], [15, -34], [-15, -34]], { fill: '#e8603c', lw: 4.6 });
      if (warn) for (let k = 0; k < 4; k++) { const u = (t * 3 + k * 0.25) % 1; oval(c, r, (k - 1.5) * 22 * (0.4 + u), -36 - Math.sin(u * 3.1) * 40, 5, 6.5, { fill: '#a9def5', lw: 3 }); }
      c.restore();
    },
    fish: (c, i) => fish.draw(c, i), poop: (c, i) => poop.draw(c, i),
    /* Peanut's bark: a solid shockwave travelling left with WOOF! riding behind it.
       Where a tall prop is in the way the wave is missing, and that gap is where you hide. */
    bark(c, i, b, t) {
      const r = rng(700 + i), n = b.blocked.length, sl = (b.half * 2) / n, bow = (y) => { const v = (y - b.y) / b.half; return Math.sqrt(Math.max(0, 1 - v * v * 0.9)) * 120; };
      c.save(); c.beginPath(); for (let j = 0; j < n; j++) if (b.blocked[j] <= 0) c.rect(b.x - 200, b.y - b.half + j * sl - (j ? 0 : 60), 1400, sl + (j ? 1 : 61) + (j === n - 1 ? 60 : 0)); c.clip();
      const band = (d0, d1, col, lw) => { c.beginPath(); for (let k = 0; k <= 20; k++) { const y = b.y - b.half + k / 20 * b.half * 2; c.lineTo(b.x + 120 - bow(y) + d0 + (k % 2 ? 7 : -7) * (lw ? 1 : 0.4) + (r() - 0.5) * 5, y); } for (let k = 20; k >= 0; k--) { const y = b.y - b.half + k / 20 * b.half * 2; c.lineTo(b.x + 120 - bow(y) * 0.82 + d1, y); } c.closePath(); c.fillStyle = col; c.fill(); if (lw) { c.lineWidth = lw; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); } };
      c.globalAlpha = 0.3; band(120, 420, '#fff0b8', 0); c.globalAlpha = 0.5; band(60, 200, '#ffd75e', 0); c.globalAlpha = 1;
      band(0, 74, '#ffb52e', 8); band(12, 40, '#fff3c4', 0);
      for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9, y = b.y - b.half + u * b.half * 2, x = b.x + 330 + r() * 60; line(c, r, [[x, y], [x + 110 + r() * 120, y + (u - 0.5) * 40]], { lw: 5, ink: 'rgba(29,19,16,.6)' }); }
      c.restore();
      const w = 1 + Math.sin(t * 60) * 0.05; 'WOOF!'.split('').forEach((ch, k) => { c.save(); c.translate(b.x + 172 + [0, 80, 146, 208, 254][k], b.y - 20 + Math.sin(t * 34 + k) * 9 - k * 5); c.rotate(-0.1 + Math.sin(t * 40 + k * 2) * 0.07); c.scale(w, w); T3.Fx.lettering(c, ch, 118 - k * 6, '#fff6d8', { edge: '#e2503a' }); c.restore(); });
    },
    star(c, r, R, col) { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, q = i % 2 ? R * 0.46 : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.fillStyle = col || '#ffd54a'; c.fill(); },
    burst(c, r, R, n, col, ink) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.283, q = (i % 2 ? 0.62 : 1) * R * (0.9 + r() * 0.2); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = ink || INK; c.stroke(); },
    heart(c, r, s, full, sad) {
      c.save(); c.scale(s, s); const p = [[0, 27], [-26, 3], [-29, -14], [-16, -25], [-3, -18], [0, -10], [3, -18], [16, -25], [29, -14], [26, 3]];
      blob(c, r, p, { fill: full ? '#e23d36' : '#6d5a4c', lw: 6.5, w: 1 });
      if (full) { oval(c, r, -14, -11, 6, 4.6, { fill: '#ffb3a4', lw: 0, rot: 0.5 }); for (const x of [-7, 7]) oval(c, r, x, -1, 2.4, 4, { fill: INK, lw: 0, w: 0 }); line(c, r, sad ? [[-6, 11], [0, 7], [6, 11]] : [[-7, 7], [0, 12], [7, 7]], { lw: 3, w: 0 }); }
      c.restore();
    },
    // Sebastian's steel food bowl, worn upside down as a helmet
    bowl(c, r, flip) {
      blob(c, r, [[-150, 26], [-116, -40], [-84, -78], [84, -78], [116, -40], [150, 26], [96, 38], [-96, 38]], { fill: '#b9c2c6', lw: 7 });
      c.globalAlpha = 0.85; blob(c, r, [[-112, -16], [-88, -62], [-62, -66], [-84, -12]], { fill: '#f4f8f8', lw: 0 }); c.globalAlpha = 0.5; blob(c, r, [[70, -66], [90, -60], [122, 14], [86, 18]], { fill: '#6c777c', lw: 0 }); c.globalAlpha = 1;
      blob(c, r, [[-162, 18], [0, 34], [162, 18], [166, 36], [0, 56], [-166, 36]], { fill: '#dfe5e6', lw: 6.5 });
      c.fillStyle = '#a5202c'; c.font = '46px Ranchers, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.scale(flip || 1, 1); c.fillText('SEB', 0, -20); c.restore();
    },
    puff(c, r, R, a, col) { c.globalAlpha = a; for (let i = 0; i < 6; i++) { const q = i * 1.047 + 0.3; oval(c, r, Math.cos(q) * R * 0.6, Math.sin(q) * R * 0.45, R * 0.5, R * 0.46, { fill: col || '#f4e6c4', lw: 4 }); } c.fillStyle = col || '#f4e6c4'; c.beginPath(); c.arc(0, 0, R * 0.62, 0, 7); c.fill(); c.globalAlpha = 1; },
    lettering(c, text, size, fill, o) { // chunky hand-lettered shout
      o = o || {}; c.font = size + 'px Ranchers, Impact, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = size * 0.3; c.strokeStyle = INK; c.strokeText(text, 0, size * 0.05); if (o.edge) { c.lineWidth = size * 0.13; c.strokeStyle = o.edge; c.strokeText(text, 0, 0); } c.fillStyle = fill; c.fillText(text, 0, 0);
    },
  };
})();
