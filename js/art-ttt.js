/* Triple T: a wooden log with a face, bare limbs with ball joints, and a bat he hugs when he is nervous.
   Drawn 400 units tall facing left, then scaled down. Big eyes, worried brows: he is just a little guy. */
(function () {
  const { INK, blob, line, oval, hair, Cel, hose, lerp, clamp, trace, ease } = T3;
  const W = { top: '#f3bb55', hi: '#e79a42', mid: '#cf7529', lo: '#a34f1d', dark: '#6f3113', lip: '#e39a5f', brow: '#3b2a26', limb: '#de8f42', limbD: '#a9581f' };
  const LOG = [[-60, -374], [-42, -394], [6, -401], [50, -394], [69, -374], [72, -330], [73, -250], [71, -170], [66, -134], [2, -127], [-56, -134], [-63, -172], [-65, -206], [-72, -226], [-82, -250], [-76, -276], [-70, -290], [-76, -312], [-73, -340], [-62, -354]];
  const log = new Cel('tttLog', [-105, -420, 100, -108], (c, r) => {
    blob(c, r, LOG, { lw: 12, w: 1.6 });
    c.save(); c.beginPath(); trace(c, LOG, true); c.clip();
    let g = c.createLinearGradient(0, -401, 0, -128);
    g.addColorStop(0, W.top); g.addColorStop(0.3, W.hi); g.addColorStop(0.7, W.mid); g.addColorStop(1, W.lo);
    c.fillStyle = g; c.fillRect(-120, -430, 240, 330);
    g = c.createLinearGradient(-76, 0, 73, 0); g.addColorStop(0, 'rgba(255,220,140,.35)'); g.addColorStop(0.35, 'rgba(255,205,120,.1)'); g.addColorStop(0.72, 'rgba(110,40,10,.06)'); g.addColorStop(1, 'rgba(90,30,8,.45)');
    c.fillStyle = g; c.fillRect(-120, -430, 240, 330);
    c.globalAlpha = 0.75; c.fillStyle = '#fde09a'; c.beginPath(); c.ellipse(4, -393, 56, 11, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    for (const [x, y0, y1, k] of [[-28, -388, -362, 2], [6, -391, -364, -2], [36, -387, -360, 2], [60, -368, -300, 3], [-36, -172, -132, -2], [-8, -178, -130, 2], [22, -174, -132, 3], [46, -206, -134, -3], [61, -240, -146, 1]])
      line(c, r, [[x, y0], [x + k, (y0 + y1) / 2], [x - k * 0.5, y1]], { lw: 3, ink: 'rgba(100,42,12,.5)', w: 1.4 });
    oval(c, r, 40, -164, 7, 10, { fill: 'rgba(110,48,16,.4)', lw: 2.6, ink: '#7c3a14', w: 1 });
    // rosy cheeks
    for (const [x, y, rx, ry] of [[-60, -247, 17, 12], [46, -245, 20, 13]]) { const q = c.createRadialGradient(x, y, 2, x, y, rx); q.addColorStop(0, 'rgba(240,96,70,.75)'); q.addColorStop(1, 'rgba(240,96,70,0)'); c.fillStyle = q; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
    c.restore();
  }, { zoom: 0.62 });

  function eye(c, r, x, y, R, o) {
    const m = o.mood, wide = m === 'scared' ? 1.08 : 1, bl = o.blink ? 0.1 : 1; R *= wide;
    oval(c, r, x, y, R + 5.5, R + 6.5, { fill: '#a8562a', lw: 5, w: 1 });
    if (m === 'hurt') { oval(c, r, x, y, R, R + 1, { fill: '#e09a5c', lw: 4 }); const s = x < 0 ? 1 : -1; line(c, r, [[x - s * 13, y - 13], [x + s * 11, y], [x - s * 13, y + 13]], { lw: 7.5 }); return; }
    if (m === 'happy' || o.blink) { oval(c, r, x, y, R, R + 1, { fill: '#e8a562', lw: 3.4 }); line(c, r, m === 'happy' ? [[x - R * 0.7, y + 7], [x, y - 11], [x + R * 0.7, y + 7]] : [[x - R * 0.7, y + 2], [x, y + 9], [x + R * 0.7, y + 2]], { lw: 7.5 }); return; }
    oval(c, r, x, y, R, (R + 1.5) * bl, { fill: '#fffaf0', lw: 4.5, w: 0.8 });
    if (m === 'sick') { const p = []; for (let k = 0; k < 20; k++) { const a = k * 0.62 + (o.t || 0) * 7; p.push([x + Math.cos(a) * k * R * 0.044, y + Math.sin(a) * k * R * 0.044]); } line(c, r, p, { lw: 4.6, w: 0, ink: '#3e6b1f' }); return; }
    const q = R * (m === 'scared' ? 0.5 : 0.76), px = x + (o.lx || 0) * (R - q) * 0.9, py = y + (o.ly || 0) * (R - q) * 0.9 + 1;
    c.fillStyle = '#6b3a1d'; c.beginPath(); c.arc(px, py, q, 0, 7); c.fill();
    c.fillStyle = '#120a08'; c.beginPath(); c.arc(px, py - q * 0.04, q * 0.82, 0, 7); c.fill();
    c.fillStyle = 'rgba(214,132,66,.75)'; c.beginPath(); c.ellipse(px, py + q * 0.62, q * 0.5, q * 0.2, 0, 0, 7); c.fill();
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(px - q * 0.3, py - q * 0.36, q * 0.32, 0, 7); c.fill();
    c.beginPath(); c.arc(px + q * 0.38, py + q * 0.26, q * 0.15, 0, 7); c.fill();
  }

  /* moods: ok | fun | happy | scared | hurt | sick */
  function face(c, r, o) {
    const m = o.mood || 'ok', sick = m === 'sick';
    if (sick) { c.save(); c.beginPath(); trace(c, LOG, true); c.clip(); const g = c.createLinearGradient(0, -390, 0, -140); g.addColorStop(0, 'rgba(120,170,40,0)'); g.addColorStop(0.3, 'rgba(130,180,50,.72)'); g.addColorStop(0.7, 'rgba(130,180,50,.6)'); g.addColorStop(1, 'rgba(120,170,40,0)'); c.fillStyle = g; c.fillRect(-90, -410, 190, 290); c.restore(); }
    eye(c, r, -44, -298, 25, o); eye(c, r, 30, -300, 29, o);
    // thick dark brows, inner ends lifted: hopeful, a bit worried
    const w = m === 'fun' ? -4 : m === 'scared' || sick || m === 'hurt' ? -13 : m === 'happy' ? -2 : -7, up = m === 'scared' ? -7 : m === 'fun' ? -8 : m === 'happy' ? -5 : 0;
    const brow = (x, s, L) => blob(c, r, [[x - s * L, -334 - w * 0.55 + up], [x - s * L * 0.35, -349 + up], [x + s * L * 0.45, -350 + w * 0.6 + up], [x + s * L, -340 + w + up], [x + s * L * 0.86, -333 + w + up], [x + s * L * 0.3, -340 + w * 0.6 + up], [x - s * L * 0.4, -338 + up]], { fill: W.brow, lw: 4, w: 1 });
    brow(-46, 1, 25); brow(33, -1, 29);
    // his long nose, softened to a rounder tip
    c.beginPath(); trace(c, [[-12, -306], [-17, -278], [-28, -262], [-24, -248], [-9, -244], [7, -248], [10, -260], [0, -276], [-3, -306]], false);
    c.fillStyle = sick ? '#b8b14a' : '#f0ab5c'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
    c.fillStyle = 'rgba(255,240,195,.85)'; c.beginPath(); c.ellipse(-15, -264, 5, 7, 0.3, 0, 7); c.fill();
    // mouth
    if (m === 'hurt') { blob(c, r, [[-34, -212], [-16, -230], [10, -228], [24, -210], [8, -196], [-20, -196]], { fill: '#4a1512', lw: 5.5 }); blob(c, r, [[-14, -200], [-2, -208], [12, -202], [4, -197]], { fill: '#e07a72', lw: 0 }); }
    else if (sick) { line(c, r, [[-46, -214], [-32, -222], [-18, -212], [-4, -222], [10, -212], [26, -220]], { lw: 6.5 }); if (o.cough) blob(c, r, [[-30, -222], [-6, -230], [8, -214], [-6, -200], [-28, -204]], { fill: '#35120f', lw: 5.5 }); }
    else if (m === 'scared') { line(c, r, [[-34, -208], [-22, -218], [-10, -210], [2, -218], [16, -209]], { lw: 6.5 }); }
    else if (m === 'happy' || m === 'fun') { blob(c, r, [[-50, -230], [-10, -221], [36, -233], [26, -200], [-6, -186], [-38, -200]], { fill: '#5b1a18', lw: 6 }); blob(c, r, [[-28, -198], [-6, -207], [18, -200], [4, -190], [-14, -190]], { fill: '#e8807a', lw: 0 }); }
    else {
      line(c, r, [[-50, -232], [-32, -214], [-8, -207], [18, -213], [38, -234]], { lw: 7, w: 1 });
      line(c, r, [[-57, -234], [-50, -233], [-46, -226]], { lw: 5, w: 0.6 }); line(c, r, [[34, -229], [39, -235], [46, -235]], { lw: 5, w: 0.6 });
      line(c, r, [[-16, -196], [-6, -193], [6, -196]], { lw: 4, ink: '#8d431b', w: 0.8 });
    }
    if (m === 'scared' || o.sweat) { const k = ((o.t || 0) * 1.4) % 1; c.globalAlpha = 1 - k; blob(c, r, [[66, -352 + k * 40], [74, -336 + k * 40], [66, -326 + k * 40], [58, -336 + k * 40]], { fill: '#a9dcec', lw: 4 }); c.globalAlpha = 1; }
  }

  const batCel = new Cel('tttBat', [-30, -20, 30, 210], (c, r) => {
    // grip at 0,0; the barrel hangs down +y
    blob(c, r, [[-9, -12], [9, -12], [8, -4], [7, 40], [14, 110], [19, 170], [16, 190], [0, 197], [-16, 190], [-19, 170], [-14, 110], [-7, 40], [-8, -4]], { fill: '#c06a2a', lw: 8, w: 1 });
    c.globalAlpha = 0.8; blob(c, r, [[-10, 110], [-4, 60], [-6, 170], [-12, 176]], { fill: '#eaa257', lw: 0 }); c.globalAlpha = 1;
    line(c, r, [[6, 70], [9, 130], [10, 176]], { lw: 3, ink: '#7c3a14' });
    for (const y of [4, 14, 24]) line(c, r, [[-7, y], [7, y + 4]], { lw: 3.4, ink: '#5a2811' });
  }, { zoom: 0.62 });

  const foot = new Cel('tttFoot', [-90, -36, 40, 30], (c, r) => {
    // big bare foot, heel at 0,0, toes to the left
    blob(c, r, [[-6, -22], [12, -18], [18, 2], [10, 13], [-24, 14], [-56, 15], [-72, 10], [-72, 0], [-52, -9], [-26, -16]], { fill: W.limb, lw: 7, w: 1 });
    for (const [x, y, a] of [[-68, 6, 9], [-55, 9, 7], [-43, 11, 6.4], [-32, 12, 6]]) oval(c, r, x, y, a, a * 0.82, { fill: '#eaa458', lw: 4.4, w: 0.8 });
    c.globalAlpha = 0.7; line(c, r, [[-44, -8], [-22, -13], [-4, -16]], { lw: 4, ink: '#ffd08a' }); c.globalAlpha = 1;
  }, { zoom: 0.62 });

  function hand(c, r, x, y, a) {
    c.save(); c.translate(x, y); c.rotate(a);
    oval(c, r, 0, 3, 15, 16, { fill: W.limb, lw: 6.5, w: 0.8 });
    for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(k * 8, 12); c.lineTo(k * 9, 21); c.lineWidth = 16; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.lineWidth = 9; c.strokeStyle = W.limb; c.stroke(); }
    c.restore();
  }
  function limb(c, r, a, k, b, w) { // two-bone limb with the wooden ball joint
    hose(c, a, [(a[0] + k[0]) / 2, (a[1] + k[1]) / 2], k, w, W.limb, 6); hose(c, k, [(b[0] + k[0]) / 2, (b[1] + k[1]) / 2], b, w * 0.9, W.limb, 6);
    c.strokeStyle = W.limb; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(k[0], k[1]); c.stroke();
    oval(c, r, k[0], k[1], w * 0.72, w * 0.72, { fill: '#eeac62', lw: 4.4, w: 0.6 });
  }
  function joint(a, b, L, bend) { // where the knee or elbow goes
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy) || 1, L * 1.98), h = Math.sqrt(Math.max(0, L * L - d * d / 4)) * bend, q = Math.hypot(dx, dy) || 1;
    return [a[0] + dx / 2 - dy / q * h, a[1] + dy / 2 + dx / q * h];
  }

  /* pose: idle | hug | run | jump | fall | spin | swing (o.k 0..1) | hurt | cheer. 0,0 = between the feet. */
  function draw(c, o) {
    const i = o.i | 0, r = T3.rng(200 + i), t = o.t || 0, ph = o.walk || 0, pose = o.pose || 'idle', HIP = -140;
    let lean = 0, by = 0, sx = 1, sy = 1, near = false; // near: the near hand holds the bat, in front of him
    let fA = [-36, -8, 0], fB = [32, -8, 0], hA, hB, bat = 0.62;
    const sh = [[-60, -182], [66, -196]];
    if (pose === 'run') {
      const s = Math.sin(ph), k = Math.cos(ph), step = 64; lean = -0.11; by = -Math.abs(s) * 16 + 4;
      const f = (S, K) => [K * step - 4, -10 - Math.max(0, S) * 50, Math.max(0, S) * (K < 0 ? -0.5 : 0.7)];
      fA = f(s, -k); fB = f(-s, k); hA = [-86 - k * 34, -166 + s * 8]; hB = [96 + k * 32, -160 - s * 8]; bat = 2.6 + k * 0.16;
    } else if (pose === 'jump') { lean = -0.09; sy = 1.07; sx = 0.95; fA = [-46, -52, 0.35]; fB = [42, -14, 0.75]; hA = [-118, -240]; hB = [122, -262]; bat = 2.7; }
    else if (pose === 'fall') { lean = 0.05; fA = [-52, -26, -0.25]; fB = [48, -42, 0.2]; hA = [-126, -250 + Math.sin(t * 30) * 8]; hB = [128, -256 - Math.sin(t * 30) * 8]; bat = 2.9; }
    else if (pose === 'spin') { fA = [-40, -92, 0.6]; fB = [22, -86, 0.6]; hA = [-92, -186]; hB = [50, -146]; bat = 1.7; }
    else if (pose === 'swing') {
      // wind behind him, whip right round the front and follow through
      const k = o.k || 0, a = k < 0.18 ? lerp(-2.5, -2.9, k / 0.18) : lerp(-2.9, 2.6, ease.out((k - 0.18) / 0.6));
      near = true; lean = lerp(0.2, -0.24, ease.out(k * 1.6)); fA = [-60, -8, 0]; fB = [48, -10, 0.25];
      if (o.air) { fA = [-54, -40, 0.2]; fB = [46, -26, 0.7]; }
      hA = [Math.sin(a) * -66, -186 - Math.cos(a) * 44]; hB = [hA[0] + 10, hA[1] + 6]; bat = Math.PI + a * -1;
    }
    else if (pose === 'hurt') { lean = 0.3; fA = [-72, -52, -0.6]; fB = [18, -28, -0.3]; hA = [-126, -262]; hB = [110, -276]; bat = 4.2; }
    else if (pose === 'cheer') { const b = Math.abs(Math.sin(t * 7)); by = -b * 26; fA = [-40, -8 - b * 22, 0.1]; fB = [36, -8 - b * 22, 0.1]; hA = [-108, -330]; hB = [116, -324]; bat = 3.3; }
    else if (pose === 'hug') { // clutching the bat to his chest
      const b = Math.sin(t * 9); by = 5 + b * 1.6; lean = 0.03; near = true; hA = [-18, -146]; hB = [24, -176]; bat = 2.85; fA = [-22, -8, 0]; fB = [24, -8, 0]; sy = 0.975;
    } else { const b = Math.sin(t * 5.2); by = b * 4; sy = 1 - b * 0.016; sx = 1 + b * 0.016; hA = [-98, -140 + b * 3]; hB = [92, -138 + b * 3]; bat = 0.42; lean = b * 0.014; }
    if (o.mood === 'sick' && pose !== 'swing') hB = [-8, -204]; // hand to his mouth
    const rot = (p) => { const dx = p[0] * sx, dy = (p[1] - HIP) * sy, q = Math.cos(lean), s = Math.sin(lean); return [dx * q - dy * s, HIP + dx * s + dy * q + by]; };
    const leg = (hip, f) => { const an = [f[0] + 2, f[1] - 14], k = joint(hip, an, 64, -0.75); limb(c, r, hip, k, an, 22); c.save(); c.translate(f[0], f[1]); c.rotate(f[2]); foot.draw(c, i); c.restore(); };
    const drawBat = (h) => { c.save(); c.translate(h[0], h[1]); c.rotate(bat); if (o.batScale) c.scale(o.batScale, o.batScale); batCel.draw(c, i); c.restore(); };
    leg([-28, HIP + by + 4], fA); leg([32, HIP + by + 4], fB);
    const sA = rot(sh[0]), a0 = [hA[0], hA[1] + by], sB = rot(sh[1]), b0 = [hB[0], hB[1] + by];
    const armA = () => { limb(c, r, sA, joint(sA, a0, 52, near ? -0.5 : 0.6), a0, 19); };
    const armB = () => { limb(c, r, sB, joint(sB, b0, 52, near ? 0.5 : -0.7), b0, 19); };
    if (!near) { armA(); drawBat(a0); hand(c, r, a0[0], a0[1], bat + 0.3); }
    c.save(); c.translate(0, HIP + by); c.rotate(lean); c.scale(sx, sy); c.translate(0, -HIP); log.draw(c, i); face(c, r, o); c.restore();
    if (near) { armA(); armB(); drawBat(a0); hand(c, r, a0[0], a0[1], bat + 0.3); hand(c, r, b0[0], b0[1], bat + 0.3); }
    else { armB(); hand(c, r, b0[0], b0[1], pose === 'idle' || pose === 'run' ? 0.5 : 3); }
  }
  T3.TripleT = { draw, SCALE: 150 / 400 };
})();
