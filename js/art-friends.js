/* Cookie (dark mask, white coat, huge pink grin) and Peanut (apricot curls, long silky ears, pink collar).
   Both drawn facing left, head centred on 0,0. */
(function () {
  const { INK, blob, line, oval, fur, hair, Cel, trace, lerp, ease } = T3;
  const wash = (c, x, y, rx, ry, col, a, rot) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 7); c.fill(); c.globalAlpha = 1; };
  function eye(c, r, x, y, R, o) {
    if (o.dizzy) { oval(c, r, x, y, R + 3, R + 4, { fill: '#fff6df', lw: 5 }); const p = []; for (let k = 0; k < 20; k++) { const a = k * 0.62 + o.t * 9; p.push([x + Math.cos(a) * k * R * 0.045, y + Math.sin(a) * k * R * 0.045]); } line(c, r, p, { lw: 4, w: 0 }); return; }
    if (o.shut) { line(c, r, [[x - R, y - 3], [x, y + 7], [x + R, y - 3]], { lw: 7 }); line(c, r, [[x - R * 0.9, y - 12], [x, y - 2], [x + R * 0.9, y - 12]], { lw: 4 }); return; }
    oval(c, r, x, y, R + 3, R + 4, { fill: o.rim || '#fff6df', lw: 5, w: 1 });
    const lx = (o.lx || 0) * 3, ly = (o.ly || 0) * 3;
    c.fillStyle = o.iris; c.beginPath(); c.ellipse(x + lx, y + ly, R * 0.92, R, 0, 0, 7); c.fill();
    c.fillStyle = '#0d0807'; c.beginPath(); c.ellipse(x + lx, y + ly, R * 0.74, R * 0.8, 0, 0, 7); c.fill();
    c.fillStyle = '#fff6df'; c.beginPath(); c.moveTo(x + lx, y + ly); c.arc(x + lx, y + ly, R * 1.02, -2.3, -1.55); c.closePath(); c.fill();
    c.beginPath(); c.arc(x + lx + R * 0.36, y + ly + R * 0.38, R * 0.16, 0, 7); c.fill();
  }

  /* ---------------------------------------------------------------- Cookie */
  const K = { slate: '#5d5f6b', dark: '#33333d', mask: '#1f1d24', silver: '#9a9ca8', pale: '#c9c8cc', white: '#f7f2e6', shade: '#cfc8ba', collar: '#a5202c' };
  const CS = [[-22, -118], [44, -114], [98, -78], [120, -14], [112, 48], [76, 92], [14, 112], [-60, 106], [-112, 74], [-128, 34], [-116, -20], [-96, -68], [-62, -102]];
  const cHead = new Cel('ckHead', [-170, -170, 170, 170], (c, r) => {
    fur(c, r, CS, { step: 19, size: (x, y) => (y < -88 ? 15 : y > 40 ? 15 : 8), lean: (x) => (x > -20 ? 0.9 : -0.9), fill: K.slate, lw: 6 });
    c.save(); c.beginPath(); trace(c, CS, true); c.clip();
    wash(c, -30, 72, 104, 58, K.pale, 0.9); wash(c, -44, 104, 80, 34, K.white, 1); wash(c, 88, 30, 46, 80, K.dark, 0.6);
    for (let i = 0; i < 44; i++) { // silver parting that falls to both sides
      const u = i / 43 * 2 - 1, x = -24 + u * 24, y = -112 + r() * 26, a = Math.PI / 2 - u * 1.12 + (r() - 0.5) * 0.14;
      hair(c, x, y, a, 80 + r() * 44, 12, -u * 24, [K.slate, K.silver, '#7a7c89', K.dark, '#6b6d7a'][i % 5]);
    }
    wash(c, -76, -14, 40, 32, K.mask, 0.96, -0.2); wash(c, 16, -8, 46, 36, K.mask, 0.96, 0.25); wash(c, -30, -24, 34, 24, K.mask, 0.9);
    for (let i = 0; i < 9; i++) hair(c, -30 + i * 2.2, -64 + r() * 6, Math.PI / 2 + (i - 4) * 0.13, 34 + r() * 12, 8, (i - 4) * 1.5, i % 3 ? K.white : K.silver); // the white tuft between the eyes
    for (const s of [-1, 1]) for (let i = 0; i < 18; i++) hair(c, -46 + s * (24 + (i % 9) * 8), 26 + ((i / 9) | 0) * 22 + r() * 8, Math.PI / 2 - s * 0.62, 50 + r() * 22, 11, -s * 9, [K.pale, K.white, K.silver, K.slate, K.dark][(i + (s > 0 ? 2 : 0)) % 5]);
    c.restore();
    for (let i = 0; i < 8; i++) { const u = i / 7 * 2 - 1; hair(c, -24 + u * 34, -100 + u * u * 8, Math.PI / 2 - u * 1.1, 46, 3.4, -u * 10, i % 2 ? '#c5c7d2' : INK); }
  });
  const cEar = new Cel('ckEar', [-50, -30, 90, 200], (c, r) => {
    fur(c, r, [[-24, -10], [14, -18], [46, 14], [62, 74], [60, 132], [36, 160], [0, 154], [-22, 120], [-32, 54]], { step: 18, size: (x, y) => (y > 90 ? 16 : 5), lean: 0.5, fill: K.dark, lw: 6 });
    for (let i = 0; i < 18; i++) hair(c, -16 + (i % 9) * 7, 2 + ((i / 9) | 0) * 46 + r() * 10, 1.42 - (i % 9) * 0.02, 70 + r() * 20, 10, (i % 2 ? 9 : -9), [K.slate, K.dark, '#474854', '#25252d', '#72747f'][i % 5]);
  });
  const cBody = new Cel('ckBody', [-150, -20, 260, 330], (c, r) => {
    const P = [[-70, 30], [40, 10], [140, 40], [214, 110], [224, 220], [180, 300], [40, 310], [-70, 296], [-106, 220], [-100, 110]];
    fur(c, r, P, { step: 24, size: 13, lean: 0.4, fill: K.white, lw: 6 });
    c.save(); c.beginPath(); trace(c, P, true); c.clip();
    wash(c, 170, 200, 80, 130, K.shade, 0.7); wash(c, -60, 270, 80, 60, K.shade, 0.5);
    for (let i = 0; i < 70; i++) { const x = -90 + r() * 290, y = 50 + r() * 230, k = r() < 0.5 ? 1 : -1; hair(c, x, y, 1.57 + k * 0.5, 30 + r() * 14, 10, k * 14, ['#ffffff', '#fbf7ee', K.shade, '#dcd6ca', '#b9b5b0'][(r() * 5) | 0]); }
    c.restore();
    for (let i = 0; i < 13; i++) { const x = -60 + r() * 230, y = 140 + r() * 130; line(c, r, [[x, y], [x + 9, y + 9], [x + 3, y + 18]], { lw: 3, ink: '#8d877d' }); }
    // crimson collar with its lettering, black clip, chain and silver tag
    const col = [[-92, 118], [-40, 150], [30, 146], [104, 104], [136, 60]];
    line(c, r, col, { lw: 30, w: 0 }); line(c, r, col, { lw: 21, ink: K.collar, w: 0 });
    for (const [x, y, a] of [[34, 145, -0.35], [52, 137, -0.45], [70, 127, -0.5], [88, 115, -0.6], [104, 100, -0.75]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#f8e9d8'; c.fillRect(-5, -6, 4, 12); c.fillRect(-5, -6, 9, 3.4); c.fillRect(-5, 1, 8, 3); c.restore(); }
    blob(c, r, [[-48, 134], [-6, 138], [-6, 164], [-46, 160]], { fill: '#26242b', lw: 5 });
    for (const [x, y] of [[-16, 176], [-12, 196], [-16, 214]]) { oval(c, r, x, y, 9, 12, { lw: 9 }); oval(c, r, x, y, 9, 12, { lw: 4, ink: '#d6d3cc', w: 0.6 }); }
    oval(c, r, -14, 246, 18, 23, { fill: '#c9c4b9', lw: 5 }); oval(c, r, -18, 240, 6, 10, { fill: '#f6f3ea', lw: 0 });
  });

  function mouthOpen(c, r, x, y, w, h, o) {
    // a big soft U with lower canines and a tongue
    blob(c, r, [[x - w, y], [x - w * 0.4, y - 8], [x, y - 3], [x + w * 0.45, y - 8], [x + w, y - 2], [x + w * 0.84, y + h * 0.62], [x + w * 0.4, y + h], [x - w * 0.35, y + h], [x - w * 0.84, y + h * 0.62]], { fill: '#57151c', lw: 7 });
    blob(c, r, [[x - w * 0.56, y + h * 0.94], [x - w * 0.62, y + h * 0.42], [x - w * 0.2, y + h * 0.24], [x + w * 0.1, y + h * 0.3], [x + w * 0.4, y + h * 0.24], [x + w * 0.66, y + h * 0.46], [x + w * 0.52, y + h * 0.94]], { fill: o.tongue || '#e57f92', lw: 4.4 });
    line(c, r, [[x + w * 0.04, y + h * 0.36], [x, y + h * 0.84]], { lw: 3.6, ink: '#a94a63' });
    for (const s of [-0.62, 0.6]) blob(c, r, [[x + w * s - 7, y + h * 0.94], [x + w * s, y + h * 0.66], [x + w * s + 7, y + h * 0.94]], { fill: '#fffdf0', lw: 3.6, w: 0.6 });
    line(c, r, [[x - w * 0.62, y + h * 0.9], [x, y + h * 1.03], [x + w * 0.62, y + h * 0.9]], { lw: 9, ink: '#2a1a1d' });
  }
  function noseShape(c, r, x, y, w, h) {
    blob(c, r, [[x, y - h], [x + w * 0.8, y - h * 0.86], [x + w, y - h * 0.05], [x + w * 0.56, y + h * 0.74], [x, y + h], [x - w * 0.56, y + h * 0.74], [x - w, y - h * 0.05], [x - w * 0.8, y - h * 0.86]], { fill: '#262225', lw: 5 });
    for (const s of [-1, 1]) oval(c, r, x + s * w * 0.42, y + h * 0.18, w * 0.2, h * 0.27, { fill: '#0a0809', lw: 0, w: 0.6 });
    c.globalAlpha = 0.85; oval(c, r, x - w * 0.22, y - h * 0.55, w * 0.4, h * 0.18, { fill: '#a9a4a8', lw: 0, w: 0.6 }); c.globalAlpha = 1;
  }

  /* o: { i, t, mode: 'idle'|'inhale'|'blow', k 0..1 } */
  function cookie(c, o) {
    const i = o.i | 0, r = T3.rng(300 + i), t = o.t || 0, m = o.mode || 'idle', k = o.k || 0;
    c.save(); c.translate(30, 36); cBody.draw(c, i); c.restore();
    c.save(); c.rotate(m === 'inhale' ? 0.16 * ease.out(k) : m === 'blow' ? -0.12 : Math.sin(t * 5) * 0.035);
    const flap = m === 'blow' ? -0.55 + Math.sin(t * 40) * 0.08 : Math.sin(t * 5 + 1) * 0.07;
    c.save(); c.translate(-104, -46); c.scale(-0.7, 0.8); c.rotate(flap - 0.1); cEar.draw(c, i + 1); c.restore();
    const puff = m === 'inhale' ? ease.out(k) : 0;
    c.save(); c.scale(1 + puff * 0.1, 1 - puff * 0.03); cHead.draw(c, i); c.restore();
    c.save(); c.translate(98, -56); c.rotate(flap); cEar.draw(c, i); c.restore();
    eye(c, r, -76, -8, 17, { iris: '#3a2418', shut: m === 'blow', dizzy: m === 'dizzy', t, lx: -0.5, ly: 0.2 }); eye(c, r, 12, -4, 19, { iris: '#3a2418', shut: m === 'blow', dizzy: m === 'dizzy', t, lx: -0.5, ly: 0.2 });
    if (m === 'idle' || m === 'dizzy') mouthOpen(c, r, -24, 54, 66, 68 + Math.sin(t * 16) * 5, {});
    else if (m === 'inhale') {
      for (const s of [-1, 1]) { oval(c, r, -46 + s * 50, 62, 36 * (0.7 + puff * 0.5), 32 * (0.7 + puff * 0.5), { fill: s < 0 ? K.white : K.pale, lw: 5 }); c.globalAlpha = 0.55 * puff; oval(c, r, -46 + s * 54, 66, 24, 19, { fill: '#9cc93b', lw: 0 }); c.globalAlpha = 1; }
      oval(c, r, -46, 74, 13, 9, { fill: '#2a1a1d', lw: 5 });
    } else { oval(c, r, -52, 72, 36, 33, { fill: '#57151c', lw: 8 }); oval(c, r, -52, 80, 20, 18, { fill: '#7da32a', lw: 0 }); oval(c, r, -52, 72, 47, 43, { lw: 3.4, ink: '#6d6a70' }); }
    // whiskery muzzle top
    for (const s of [-1, 1]) for (let q = 0; q < 6; q++) hair(c, -50 + s * (8 + q * 7), 34 + q * 2, Math.PI / 2 - s * (0.55 + q * 0.1), 30, 9, -s * 6, [K.white, K.pale, K.silver][q % 3]);
    noseShape(c, r, -52, 28, 24, 19);
    c.restore();
  }

  /* ---------------------------------------------------------------- Peanut */
  const P = { base: '#e3b678', light: '#f6dfb4', pale: '#fbeecf', tan: '#cf9756', caramel: '#bd7f41', brown: '#96602e', pink: '#e9437f', pinkD: '#a92558' };
  const PS = [[-26, -112], [44, -114], [98, -84], [118, -26], [118, 40], [92, 88], [40, 112], [-26, 116], [-80, 100], [-112, 60], [-122, 4], [-112, -52], [-80, -92]];
  const pHead = new Cel('pnHead', [-180, -190, 180, 170], (c, r) => {
    fur(c, r, PS, { step: 18, size: (x, y) => (y < -60 ? 13 : y > 50 ? 14 : 8), lean: (x) => (x > -10 ? 0.8 : -0.8), fill: P.base, lw: 6 });
    c.save(); c.beginPath(); trace(c, PS, true); c.clip();
    wash(c, -24, 60, 74, 56, P.tan, 0.55); wash(c, -20, 104, 70, 26, P.caramel, 0.6);
    wash(c, 78, 26, 38, 62, P.pale, 0.75, -0.2); wash(c, -92, 40, 28, 56, P.pale, 0.75, 0.1);
    wash(c, -52, -52, 34, 26, P.caramel, 0.55); wash(c, 42, -58, 40, 26, P.caramel, 0.55);
    wash(c, 74, -44, 18, 12, P.pale, 0.9, 0.5);
    for (const s of [-1, 1]) for (let i = 0; i < 20; i++) hair(c, -12 + s * (28 + (i % 10) * 9), 16 + ((i / 10) | 0) * 34 + r() * 8, Math.PI / 2 - s * 0.36, 48 + r() * 18, 10, -s * 10, [P.pale, P.light, P.base, P.tan, P.light][i % 5]);
    c.beginPath(); c.moveTo(-12, -62); c.quadraticCurveTo(4, -40, 12, -16); c.quadraticCurveTo(-8, -26, -30, -14); c.quadraticCurveTo(-20, -42, -12, -62); c.fillStyle = P.pale; c.fill(); // pale blaze
    c.restore();
    // soft wavy crown: big loose waves, only a few flyaways
    c.save(); c.beginPath(); trace(c, PS.map((p) => [p[0] * 1.05, p[1] * 1.08]), true); c.clip();
    const cs = [P.light, P.base, P.pale, '#ecc88c', P.light, '#d8a863'];
    for (let q = 0; q < 34; q++) { const u = (q % 17) / 16 * 2 - 1, row = (q / 17) | 0; hair(c, -4 + u * (88 - row * 10), -62 + u * u * 26 - (1 - row) * 14, -Math.PI / 2 + u * 1.2 + (q % 2 ? 0.16 : -0.16), 54 + r() * 14, 21, (q % 2 ? 13 : -13), cs[(q * 5 + row) % 6]); }
    c.restore();
    const wave = (x, y, s, k) => line(c, r, [[x, y], [x + 7 * s, y - 13 * k], [x + 1 * s, y - 25 * k], [x + 9 * s, y - 37 * k]], { lw: 3.4, ink: '#9c6c37', w: 1.4 });
    [[-72, -66, -1, 0.8], [-44, -80, -1, 0.95], [-14, -84, -1, 1], [18, -84, 1, 1], [48, -80, 1, 0.95], [78, -66, 1, 0.8]].forEach((q) => wave(...q));
    // three little cowlicks, like the photo
    for (const [x, a, L, bd] of [[-30, -1.95, 34, -10], [0, -1.5, 42, 10], [30, -1.15, 32, 9]]) { const y = -110, tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L; c.beginPath(); c.moveTo(x - 13, y + 6); c.quadraticCurveTo(x - 8 + bd, y - L * 0.5, tx, ty); c.quadraticCurveTo(x + 10 + bd * 0.4, y - L * 0.4, x + 14, y + 6); c.fillStyle = P.light; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); }
  });
  const pEar = new Cel('pnEar', [-60, -30, 100, 260], (c, r) => {
    fur(c, r, [[-22, -12], [18, -16], [50, 26], [68, 100], [70, 176], [42, 212], [4, 208], [-22, 168], [-34, 80]], { step: 19, size: (x, y) => (y > 130 ? 20 : 5), lean: 0.5, fill: P.caramel, lw: 6 });
    for (let i = 0; i < 27; i++) hair(c, -20 + (i % 9) * 8.4, 2 + ((i / 9) | 0) * 52 + r() * 10, 1.46 - (i % 9) * 0.012, 86 + r() * 20, 10, (((i / 9) | 0) % 2 ? 12 : -12), [P.caramel, '#d49a58', P.brown, '#c98a49', '#e2b06f'][i % 5]);
    for (let i = 0; i < 4; i++) hair(c, -8 + i * 16, 60 + i * 14, 1.5, 80, 3.4, -9, '#5f3a18');
  });
  const pBody = new Cel('pnBody', [-150, -20, 260, 330], (c, r) => {
    const Q = [[-70, 30], [40, 10], [140, 40], [214, 110], [224, 220], [180, 300], [40, 310], [-70, 296], [-106, 220], [-100, 110]];
    fur(c, r, Q, { step: 22, size: 14, lean: (x) => Math.sin(x * 0.1), fill: P.light, lw: 6 });
    c.save(); c.beginPath(); trace(c, Q, true); c.clip(); wash(c, 170, 200, 90, 140, P.tan, 0.5);
    for (let i = 0; i < 70; i++) { const x = -90 + r() * 290, y = 50 + r() * 230, k = r() < 0.5 ? 1 : -1; hair(c, x, y, 1.57 + k * 0.6, 28 + r() * 14, 10, k * 16, [P.pale, P.light, P.base, '#ecc98f', P.tan][(r() * 5) | 0]); }
    c.restore();
    for (let i = 0; i < 14; i++) { const x = -60 + r() * 230, y = 140 + r() * 130; line(c, r, [[x, y], [x + 10, y + 6], [x + 5, y + 16], [x - 2, y + 10]], { lw: 3, ink: '#9c6c37' }); }
    const col = [[-96, 112], [-40, 142], [30, 140], [100, 106], [136, 66]];
    line(c, r, col, { lw: 33, w: 0 }); line(c, r, col, { lw: 23, ink: P.pink, w: 0 });
    c.setLineDash([8, 9]); for (const d of [-7, 7]) line(c, r, col.map((p) => [p[0] + d * 0.2, p[1] + d]), { lw: 3, ink: '#ffd9e6', w: 0 }); c.setLineDash([]);
    blob(c, r, [[-84, 104], [-50, 122], [-56, 150], [-90, 130]], { fill: '#26242b', lw: 5 });
    oval(c, r, -14, 166, 10, 13, { lw: 10 }); oval(c, r, -14, 166, 10, 13, { lw: 4.5, ink: '#d6d3cc', w: 0.6 });
    // the pink flower on her collar
    for (let i = 0; i < 5; i++) { const a = i * 1.257 - 0.6; oval(c, r, 92 + Math.cos(a) * 17, 100 + Math.sin(a) * 17, 13, 12, { fill: '#ff6aa0', lw: 4.6, w: 1 }); }
    oval(c, r, 92, 100, 9, 9, { fill: '#ffd36a', lw: 4 });
  });

  function peanut(c, o) {
    const i = o.i | 0, r = T3.rng(400 + i), t = o.t || 0, m = o.mode || 'idle', k = o.k || 0;
    c.save(); c.translate(30, 40); pBody.draw(c, i); c.restore();
    c.save(); c.rotate(m === 'inhale' ? 0.2 * ease.out(k) : m === 'blow' ? -0.1 + Math.sin(t * 60) * 0.02 : Math.sin(t * 4) * 0.04);
    const flap = m === 'blow' ? -1.0 + Math.sin(t * 46) * 0.1 : m === 'inhale' ? 0.12 * k : Math.sin(t * 4 + 1) * 0.06;
    c.save(); c.translate(-104, -40); c.scale(-0.8, 0.84); c.rotate(flap); pEar.draw(c, i + 1); c.restore();
    const puff = m === 'inhale' ? ease.out(k) : 0;
    c.save(); c.scale(1 + puff * 0.09, 1 + puff * 0.03); pHead.draw(c, i); c.restore();
    c.save(); c.translate(104, -52); c.rotate(flap); pEar.draw(c, i); c.restore();
    const e = { iris: '#4c2c1a', rim: '#2a1a14', shut: m === 'blow', dizzy: m === 'dizzy', t, lx: -0.4, ly: 0.1 };
    eye(c, r, -56, -22, 21, e); eye(c, r, 38, -28, 23, e);
    if (m !== 'blow') { line(c, r, [[-78, -56], [-56, -62], [-36, -54]], { lw: 5, ink: P.brown }); line(c, r, [[20, -62], [40, -68], [62, -58]], { lw: 5, ink: P.brown }); }
    if (m === 'blow') {
      mouthOpen(c, r, -24, 40, 62, 92, {});
      blob(c, r, [[-58, 42], [-52, 62], [-46, 42]], { fill: '#fffdf0', lw: 4 }); blob(c, r, [[2, 42], [8, 62], [14, 42]], { fill: '#fffdf0', lw: 4 });
    } else {
      // tidy closed mouth, white chin tuft, darker beard
      for (let q = 0; q < 13; q++) hair(c, -48 + q * 4, 66, Math.PI / 2 - (q - 6) * 0.05, 34, 9, 0, ['#fffaf0', P.pale, '#fff'][q % 3]);
      line(c, r, [[-70, 60], [-46, 70], [-24, 60], [-2, 69], [24, 57]], { lw: 5.5 });
    }
    noseShape(c, r, -24, 20, 30, 24); if (m !== 'blow') line(c, r, [[-24, 44], [-24, 60]], { lw: 5 });
    c.restore();
  }
  T3.Cookie = { draw: cookie }; T3.Peanut = { draw: peanut };
})();
