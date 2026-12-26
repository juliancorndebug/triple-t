/* Sebastian, the boss: a very wide, cream-and-tan loaf of a dog with an underbite. Drawn facing left. */
(function () {
  const { ease, INK, blob, line, oval, fur, hair, Cel, lerp, clamp, trace } = T3;
  const C = { cream: '#f0e1c0', white: '#fdf6e6', tan: '#d6b283', gold: '#c69a62', orange: '#cc9254', brown: '#8b6036', grey: '#a48d70', lip: '#33201c', collar: '#7c2f2a', lime: '#b5d455', limeD: '#7f9e34' };

  const SKULL = [[-10, -146], [66, -138], [128, -98], [163, -34], [166, 40], [136, 104], [70, 140], [-10, 148], [-88, 138], [-146, 98], [-170, 34], [-164, -38], [-126, -102], [-70, -138]];
  const skull = new Cel('sebSkull', [-215, -215, 215, 200], (c, r) => {
    const o = {
      step: 21, lean: (x) => (x > 0 ? 0.9 : -0.9), fill: C.cream, lw: 6,
      size: (x, y) => (y < -118 ? (Math.abs(x + 6) < 46 ? 30 : 15) : y > 60 ? 15 : 8),
    };
    fur(c, r, SKULL, o);
    c.save(); c.beginPath(); trace(c, SKULL.map((p) => [p[0] * 1.03, p[1] * 1.03]), true); c.clip();
    // tan mask between and under the eyes, darker jowls
    const wash = (x, y, rx, ry, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.globalAlpha = 1; };
    wash(-26, -44, 64, 50, C.tan, 0.55); wash(-22, -34, 26, 46, C.gold, 0.4);
    wash(-104, -4, 54, 40, C.tan, 0.6); wash(84, -2, 66, 42, C.tan, 0.6);
    wash(120, 70, 60, 90, C.tan, 0.45); wash(-20, 128, 130, 40, C.tan, 0.5); wash(40, 98, 46, 44, C.grey, 0.4);
    // white crown sprouting up from the brow
    for (let i = 0; i < 46; i++) {
      const u = i / 45 * 2 - 1, a = -Math.PI / 2 + u * 1.25 + (r() - 0.5) * 0.12, L = 78 + r() * 42 - Math.abs(u) * 14;
      const x = -14 + u * 62, y = -56 - (1 - u * u) * 12;
      hair(c, x, y, a, L, 13 + r() * 6, u * 26, r() < 0.62 ? C.white : r() < 0.5 ? C.cream : '#e3c896');
    }
    // brow curtains sweeping out and down past the eyes
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) {
      const x = -18 + s * (34 + i * 7.2), y = -84 + i * 3.6, a = s > 0 ? 0.32 + i * 0.062 : Math.PI - 0.32 - i * 0.062;
      hair(c, x, y, a, 58 + r() * 26, 13, s * 12, i % 3 === 1 ? '#e6cb98' : C.white);
    }
    // long cheek hair, falling and curving under
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) {
      const x = -18 + s * (66 + (i % 12) * 7.6 + r() * 6), y = 14 + (i > 11 ? 40 : 0) + r() * 16;
      hair(c, x, y, Math.PI / 2 - s * (0.02 - (i % 12) * 0.006), 66 + r() * 34, 12, s * -16, [C.white, C.white, C.cream, '#e2c99a', '#cbb089'][i % 5]);
    }
    c.restore();
    // ink fur ticks
    const tick = (x, y, a, L, b, col) => hair(c, x, y, a, L, 3.4, b, col || INK);
    for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; tick(-12 + u * 60, -92 + u * u * 16, -Math.PI / 2 + u * 0.95, 30 + r() * 20, u * 8, i % 2 ? '#7d5a38' : INK); }
    for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) tick(-14 + s * (112 + i * 7), 26 + i * 17, Math.PI / 2 + s * 0.12, 46, -s * 11, i % 2 ? '#7d5a38' : INK); }
    tick(-28, -52, Math.PI / 2, 26, 2, '#7d5a38'); tick(-14, -50, Math.PI / 2, 20, -2, '#7d5a38');
  });

  const ear = new Cel('sebEar', [-60, -40, 110, 190], (c, r) => {
    // pivot 0,0 at the root; hangs down and flicks out at the tip, like the right ear in the photo
    fur(c, r, [[-26, -14], [18, -16], [52, 24], [74, 78], [84, 122], [58, 128], [44, 150], [16, 146], [-10, 118], [-26, 60]], { step: 20, size: (x, y) => (y > 96 ? 16 : 5), lean: -0.6, fill: C.tan, lw: 6 });
    for (let i = 0; i < 16; i++) hair(c, -14 + i * 3.6 + r() * 4, 4 + (i % 4) * 12, 1.36 - i * 0.02, 74 + r() * 36, 11, -10, ['#e2be86', C.tan, '#b98650', '#ecd3a3'][i % 4]);
    for (let i = 0; i < 4; i++) hair(c, 0 + i * 13, 40 + i * 12, 1.3, 52, 3.4, -7, '#6d4826');
  });

  // Lower jaw: the underbite. 0,0 is the middle of the lower lip.
  const jaw = new Cel('sebJaw', [-120, -50, 120, 110], (c, r) => {
    fur(c, r, [[-66, -4], [-34, 6], [0, 9], [34, 6], [66, -4], [86, 22], [64, 62], [22, 80], [-22, 80], [-64, 62], [-86, 22]], { step: 18, size: (x, y) => (y > 30 ? 15 : 3), lean: (x) => (x > 0 ? 0.8 : -0.8), fill: '#e6d3ad', lw: 4, ink: '#5a3c26' });
    for (let i = 0; i < 20; i++) { const u = i / 19 * 2 - 1; hair(c, u * 58, 16 + r() * 10, Math.PI / 2 - u * 0.5, 44 + r() * 18, 11, u * 9, [C.cream, C.white, '#cdb187', '#b79a74'][i % 4]); }
    for (let i = 0; i < 5; i++) { const u = i / 4 * 2 - 1; hair(c, u * 44, 34, Math.PI / 2 - u * 0.4, 32, 3.2, u * 6, '#7d5a38'); }
    // dark lower lip
    blob(c, r, [[-68, -7], [-34, 3], [0, 6], [34, 3], [68, -7], [60, 12], [28, 20], [0, 22], [-28, 20], [-60, 12]], { fill: C.lip, lw: 4 });
    line(c, r, [[-30, 12], [0, 15], [30, 12]], { lw: 3, ink: '#7a5548' });
    // the teeth: small ones in the middle, a fang each side, all pointing up
    const tooth = (x, w, h, k) => blob(c, r, [[x - w / 2, 4], [x - w / 2 + 1, -h * 0.6], [x - w * 0.2 + k, -h], [x + w * 0.25 + k, -h * 0.96], [x + w / 2 - 1, -h * 0.55], [x + w / 2, 4]], { fill: '#fffdf0', lw: 3.6, w: 1 });
    tooth(-26, 15, 19, 0); tooth(-9, 16, 23, 1); tooth(9, 16, 21, -1); tooth(26, 15, 18, 1);
    const fang = (x, k) => blob(c, r, [[x - 11, 0], [x - 9, -20], [x + k, -38], [x + 9, -18], [x + 11, 0]], { fill: '#fffdf0', lw: 4, w: 1 });
    fang(-47, -3); fang(47, 3);
  });

  // Upper muzzle: moustache puffs under the nose
  const muzzle = new Cel('sebMuzzle', [-110, -50, 110, 70], (c, r) => {
    for (const s of [-1, 1]) {
      const p = [[0, -26], [s * 34, -28], [s * 72, -8], [s * 84, 22], [s * 58, 30], [s * 26, 26], [0, 14]];
      fur(c, r, p, { step: 17, size: (x, y) => (y > 6 ? 13 : 3), lean: s * 0.5, fill: C.white, lw: 0 });
      for (let i = 0; i < 12; i++) hair(c, s * (8 + i * 4.6), -20 + i * 1.5, Math.PI / 2 - s * (0.25 + i * 0.05), 36 + r() * 14, 10, -s * 7, [C.white, '#efe0c4', '#d9c3a0', C.white][i % 4]);
      for (let i = 0; i < 4; i++) hair(c, s * (20 + i * 13), -8 + i * 4, Math.PI / 2 - s * 0.5, 26, 3, -s * 5, i % 2 ? '#7d5a38' : INK);
      line(c, r, [[s * 2, 12], [s * 26, 25], [s * 58, 28], [s * 82, 18]], { lw: 5 });
    }
    line(c, r, [[0, -18], [-1, 14]], { lw: 5 });
  });

  const nose = new Cel('sebNose', [-50, -40, 50, 40], (c, r) => {
    blob(c, r, [[0, -24], [26, -20], [34, -2], [20, 16], [0, 22], [-20, 16], [-34, -2], [-26, -20]], { fill: '#2f2928', lw: 5 });
    oval(c, r, -13, 4, 6, 7, { fill: '#0f0b0a', lw: 0, w: 1 }); oval(c, r, 13, 4, 6, 7, { fill: '#0f0b0a', lw: 0, w: 1 });
    c.globalAlpha = 0.85; oval(c, r, -7, -13, 13, 4.5, { fill: '#a39c98', lw: 0, w: 1 }); c.globalAlpha = 1;
  });

  // Body: a 3/4 loaf, chest on the left, big tan rump on the right. 0,0 is on the ground.
  const BODY = [[-150, -258], [-60, -300], [70, -304], [190, -284], [286, -226], [334, -140], [322, -62], [264, -30], [110, -20], [-20, -22], [-128, -30], [-196, -70], [-222, -140], [-206, -212]];
  const body = new Cel('sebBody', [-270, -350, 390, 30], (c, r) => {
    fur(c, r, BODY, { step: 25, size: (x, y) => (y > -60 ? 15 : x < -150 ? 13 : 7), lean: (x, y) => (y > -60 ? -0.6 : 0.8), fill: C.tan, lw: 6.5 });
    c.save(); c.beginPath(); trace(c, BODY, true); c.clip();
    const wash = (x, y, rx, ry, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0.25, 0, 7); c.fill(); c.globalAlpha = 1; };
    wash(170, -210, 120, 70, C.orange, 0.42); wash(270, -120, 80, 90, C.gold, 0.35); wash(80, -280, 170, 40, '#ecd5a8', 0.7);
    // white belly and chest
    c.fillStyle = C.white; c.beginPath(); trace(c, [[-240, -290], [-80, -270], [0, -226], [26, -156], [80, -108], [180, -84], [290, -60], [260, 10], [-60, 20], [-250, -10]], true); c.fill();
    wash(40, -30, 190, 26, '#c9ae86', 0.7); wash(-10, -150, 26, 70, '#d9c19a', 0.6);
    for (let i = 0; i < 74; i++) { // coat texture following the barrel
      const u = r(), v = r(), x = 10 + u * 296, y = -290 + u * u * 120 + v * 170;
      hair(c, x, y, 0.5 + u * 0.9 + (r() - 0.5) * 0.25, 44 + r() * 26, 9, 7, ['#e3c698', '#cda26a', '#dfbf8e', '#bf9259', '#ecd6ae'][(r() * 5) | 0]);
    }
    for (let i = 0; i < 46; i++) { const x = -190 + r() * 190, y = -250 + r() * 190; hair(c, x, y, 1.5 + (r() - 0.5) * 0.4, 44 + r() * 22, 10, (r() - 0.5) * 20, ['#ffffff', C.white, '#efe2c8', '#e0ceac'][(r() * 4) | 0]); }
    for (let i = 0; i < 14; i++) { const x = 40 + i * 14; hair(c, x, -112 + i * 2.4 + r() * 10, 1.0, 40, 10, 6, i % 2 ? C.white : '#e8d4ae'); }
    c.restore();
    for (let i = 0; i < 9; i++) hair(c, 80 + i * 25, -272 + i * i * 1.9, 0.6 + i * 0.09, 40, 3.6, 6, i % 2 ? '#7d5a38' : INK);
    for (let i = 0; i < 6; i++) hair(c, -166 + i * 24, -130 + (i % 3) * 26, 1.5, 38, 3.2, i % 2 ? 5 : -5, '#a98a62');
    // haunch
    line(c, r, [[142, -40], [132, -106], [168, -160], [236, -166]], { lw: 5 });
  });
  const tail = new Cel('sebTail', [-30, -110, 120, 40], (c, r) => {
    fur(c, r, [[-14, 6], [8, -34], [44, -72], [80, -78], [84, -48], [58, -14], [18, 20]], { step: 17, size: 16, lean: 0.7, fill: '#e3c08a', lw: 6 });
    for (let i = 0; i < 12; i++) hair(c, 4 + i * 4, 4 - i * 5, -0.75 + (r() - 0.5) * 0.4, 48, 10, 9, [C.white, '#e6c793', '#c99a5f'][i % 3]);
  });
  const leg = new Cel('sebLeg', [-70, -110, 70, 24], (c, r) => {
    // stubby front leg; 0,0 on the ground under the paw
    fur(c, r, [[-34, -96], [34, -96], [36, -44], [50, -20], [46, 2], [0, 8], [-52, 4], [-56, -18], [-38, -44]], { step: 17, size: (x, y) => (y > -40 && y < 0 ? 9 : 4), lean: 0.5, fill: C.white, lw: 6 });
    for (let i = 0; i < 12; i++) hair(c, -26 + i * 4.8, -84 + (i % 3) * 14, 1.6 + (r() - 0.5) * 0.3, 44, 9, 3, ['#ffffff', '#efe2c8', '#dfcba6'][i % 3]);
    for (const x of [-26, -6, 15]) line(c, r, [[x, -14], [x - 3, -2], [x - 1, 5]], { lw: 4.4 });
  });
  const hind = new Cel('sebHind', [-110, -140, 100, 24], (c, r) => {
    fur(c, r, [[-28, -120], [40, -126], [72, -80], [56, -36], [22, -22], [6, 4], [-40, 8], [-86, 3], [-88, -18], [-52, -34], [-44, -76]], { step: 19, size: (x, y) => (y > -60 && y < 0 ? 10 : 5), lean: 0.6, fill: C.white, lw: 6 });
    for (let i = 0; i < 18; i++) hair(c, -30 + (i % 9) * 10, -108 + ((i / 9) | 0) * 34 + r() * 8, 1.75 + (r() - 0.5) * 0.3, 42, 10, 5, ['#ffffff', '#f0e2c6', '#e2cba2', '#d4b27c'][i % 4]);
    for (const x of [-68, -48, -27]) line(c, r, [[x, -14], [x - 4, -3], [x - 2, 4]], { lw: 4.4 });
  });

  const pie = (c, r, x, y, rx, ry, lx, ly) => {
    // black pie-cut eye with a warm brown rim
    oval(c, r, x, y, rx, ry, { fill: '#fff6df', lw: 5, w: 1.2 });
    c.save(); c.beginPath(); c.ellipse(x, y, rx - 1, ry - 1, 0, 0, 7); c.clip();
    const px = x + lx * rx * 0.34, py = y + ly * ry * 0.3, pr = rx * 0.8, ph = ry * 0.82;
    c.fillStyle = '#4a2a18'; c.beginPath(); c.ellipse(px, py, pr, ph, 0, 0, 7); c.fill();
    c.fillStyle = '#140c0a'; c.beginPath(); c.ellipse(px, py, pr * 0.84, ph * 0.84, 0, 0, 7); c.fill();
    c.fillStyle = '#fff6df'; c.beginPath(); c.moveTo(px, py); c.arc(px, py, Math.max(pr, ph) * 1.05, -2.35, -1.6); c.closePath(); c.fill();
    c.restore();
  };

  /* o: { t, i (boil), open 0..1, mad 0..1, lx, ly (look), yaw -1..1, sleep, dizzy, blink, chew, smile, lick 0..1, pant } */
  const tongueFill = { fill: '#e8808a', lw: 5, w: 1.4 };
  function head(c, o) {
    const i = o.i | 0, r = T3.rng(40 + i), op = o.open || 0, mad = o.mad == null ? 0.6 : o.mad, flop = o.flop || 0;
    c.save(); c.translate(-132, -52); c.scale(-1, 1); c.rotate(-0.1 - flop * 0.8); c.scale(0.86, 0.95); ear.draw(c, i + 1); c.restore();
    c.save(); c.translate(134, -58); c.rotate(-0.14 - flop); ear.draw(c, i); c.restore();
    skull.draw(c, i);
    const yaw = o.yaw || 0, nx = -32 + yaw * 30, ny = 22 - op * 16, jy = 70 + op * 104 - (o.smile ? 4 : 0);
    // mouth interior
    if (op > 0.02) {
      const w = 64 + op * 16;
      blob(c, r, [[nx - w, ny + 40], [nx, ny + 26], [nx + w, ny + 40], [nx + w * 1.02, (ny + jy) / 2 + 20], [nx + w * 0.8, jy + 6], [nx, jy + 16], [nx - w * 0.8, jy + 6], [nx - w * 1.02, (ny + jy) / 2 + 20]], { fill: '#5b1518', lw: 6 });
      c.fillStyle = '#2b080b'; c.beginPath(); c.ellipse(nx, ny + 52 + op * 18, w * 0.7, 12 + op * 22, 0, 0, 7); c.fill();
      blob(c, r, [[nx - w * 0.56, jy + 4], [nx - w * 0.5, jy - 22 * op - 8], [nx, jy - 34 * op - 8], [nx + w * 0.5, jy - 22 * op - 8], [nx + w * 0.56, jy + 4]], { fill: '#e0717a', lw: 4 });
      line(c, r, [[nx, jy - 30 * op - 4], [nx + 1, jy]], { lw: 3, ink: '#a83e4c' });
      if (op > 0.3) for (const s of [-1, 1]) blob(c, r, [[nx + s * 34, ny + 34], [nx + s * 41, ny + 62], [nx + s * 50, ny + 38]], { fill: '#fffdf0', lw: 4, w: 1 });
    } else { c.fillStyle = C.lip; c.beginPath(); c.ellipse(nx, 60, 66, 17, 0, 0, 7); c.fill(); }
    c.save(); c.translate(nx, ny + 14); muzzle.draw(c, i); c.restore();
    c.save(); c.translate(nx + (o.chew || 0) * 5, jy); c.scale(1 + op * 0.12, 1); jaw.draw(c, i); c.restore();
    if (o.smile) for (const s of [-1, 1]) { // corners of the mouth hitch up into the cheeks
      line(c, r, [[nx + s * 60, 62 + op * 20], [nx + s * 82, 52 + op * 14], [nx + s * 94, 32 + op * 10]], { lw: 7 });
      line(c, r, [[nx + s * 86, 26 + op * 8], [nx + s * 96, 31 + op * 8], [nx + s * 104, 42 + op * 8]], { lw: 4.5 });
      c.globalAlpha = 0.5; c.fillStyle = '#e79a78'; c.beginPath(); c.ellipse(nx + s * 108, 16, 20, 12, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    }
    if (o.pant) { // tongue lolling over the bottom teeth
      const k = Math.sin((o.t || 0) * 17), L = 74 + k * 9, sw = Math.sin((o.t || 0) * 8.5) * 5, tx = nx + 12;
      blob(c, r, [[tx - 24, jy - 22], [tx, jy - 28], [tx + 24, jy - 22], [tx + 28 + sw * 0.5, jy + L * 0.45], [tx + 22 + sw, jy + L * 0.85], [tx + sw, jy + L], [tx - 21 + sw, jy + L * 0.85], [tx - 26 + sw * 0.5, jy + L * 0.45]], tongueFill);
      line(c, r, [[tx, jy - 14], [tx + 1 + sw * 0.4, jy + L * 0.4], [tx + sw, jy + L * 0.72]], { lw: 3.4, ink: '#b0485a' });
      c.fillStyle = 'rgba(255,240,235,.75)'; c.beginPath(); c.ellipse(tx - 12 + sw * 0.6, jy + L * 0.6, 4, 12, 0.1, 0, 7); c.fill();
    }
    if (o.lick != null) { // a slow sweep of the top lip, corner to corner
      const a = lerp(-1.05, 1.05, ease.io(o.lick)), reach = 66 - Math.abs(a) * 4, bx = nx + a * 22, by = jy - 6, tx = nx + Math.sin(a) * reach * 1.15, ty = by - Math.cos(a) * reach + 4, px = Math.cos(a) * 17, py = Math.sin(a) * 17;
      blob(c, r, [[bx - px * 1.3, by + 4], [(bx + tx) / 2 - px * 1.2, (by + ty) / 2 - py * 1.2], [tx - px, ty - py], [tx + Math.sin(a) * 15, ty - Math.cos(a) * 15], [tx + px, ty + py], [(bx + tx) / 2 + px * 1.2, (by + ty) / 2 + py * 1.2], [bx + px * 1.3, by + 4]], tongueFill);
      line(c, r, [[bx, by - 4], [(bx + tx) / 2, (by + ty) / 2], [tx, ty]], { lw: 3.2, ink: '#b0485a' });
    }
    c.save(); c.translate(nx - 3, ny - 6); nose.draw(c, i); c.restore();
    // eyes
    const ey = -26 - op * 10, L = nx - 47 - yaw * 6, R = nx + 74 - yaw * 8;
    if (o.sleep) {
      for (const x of [L, R]) { line(c, r, [[x - 22, ey + 2], [x, ey + 13], [x + 22, ey + 2]], { lw: 7 }); for (const k of [-10, 2, 14]) line(c, r, [[x + k, ey + 11], [x + k + 2, ey + 20]], { lw: 4 }); }
    } else if (o.happy) { // squeezed-shut smiling eyes
      for (const x of [L, R]) { line(c, r, [[x - 24, ey + 8], [x - 12, ey - 10], [x, ey - 15], [x + 12, ey - 10], [x + 24, ey + 8]], { lw: 8 }); line(c, r, [[x - 18, ey + 18], [x, ey + 22], [x + 18, ey + 18]], { lw: 3.4, ink: '#8b6036' }); }
    } else if (o.dizzy) {
      for (const x of [L, R]) { oval(c, r, x, ey, 23, 25, { fill: '#fff6df', lw: 5 }); const p = []; for (let k = 0; k < 22; k++) { const a = k * 0.62 + (o.t || 0) * 9; p.push([x + Math.cos(a) * k * 0.9, ey + Math.sin(a) * k]); } line(c, r, p, { lw: 4, w: 0 }); }
    } else {
      const bl = o.blink ? 0.12 : 1;
      pie(c, r, L, ey, 21, 25 * bl, o.lx || 0, o.ly || 0); pie(c, r, R, ey, 23, 26 * bl, o.lx || 0, o.ly || 0);
      // heavy brow fur, tilting down with temper
      for (const [x, s] of [[L, -1], [R, 1]]) {
        c.save(); c.translate(x + s * 2, ey - 25 + mad * 8); c.scale(s, 1); c.rotate(0.3 - mad * 0.62);
        fur(c, r, [[-30, 4], [-22, -14], [4, -20], [34, -10], [46, 8], [20, 5], [-8, 6]], { step: 13, size: (x, y) => (y < 0 ? 8 : x > 26 ? 9 : 1), lean: 0.8, fill: '#fbf1da', lw: 0, w: 1 });
        for (let k = 0; k < 4; k++) hair(c, -20 + k * 13, 2, -0.75 + k * 0.16, 20, 3, 2, '#b28d5c');
        line(c, r, [[-31, 6], [-8, 7], [20, 6], [48, 13]], { lw: 5.5, w: 1.4 });
        c.restore();
      }
      c.globalAlpha = 0.6; for (const x of [L, R]) line(c, r, [[x - 17, ey + 31], [x, ey + 36], [x + 17, ey + 31]], { lw: 3, ink: '#8b6036' }); c.globalAlpha = 1;
    }
  }
  const HEAD = { x: -70, y: -306 };

  function leash(c, r, t, sway) {
    // lime leash trailing from the collar clip
    const p = [[-92, -138], [-104 + sway * 8, -98], [-84 + sway * 12, -56], [-120 + sway * 10, -14], [-190 + sway * 16, 0], [-262 + sway * 20, -10 + Math.sin(t * 6) * 4]];
    line(c, r, p, { lw: 19 }); line(c, r, p, { lw: 11, ink: C.lime, w: 0 });
    c.setLineDash([7, 9]); line(c, r, p, { lw: 2, ink: C.limeD, w: 0 }); c.setLineDash([]);
  }

  /* whole boss. o adds: walk (phase), moving, squash, headless, hx, hy (head offset) */
  function draw(c, o) {
    const i = o.i | 0, r = T3.rng(60 + i), ph = o.walk || 0, mv = o.moving ? 1 : 0, sq = o.squash || 0;
    const bob = mv * Math.abs(Math.sin(ph)) * 12, tilt = mv * Math.sin(ph) * 0.028;
    c.fillStyle = 'rgba(40,24,14,.28)'; c.beginPath(); c.ellipse(50, 6, 320, 22, 0, 0, 7); c.fill();
    const foot = (cel, x, p) => { const up = mv * Math.max(0, Math.sin(ph + p)) * 26, fw = mv * Math.cos(ph + p) * 22; c.save(); c.translate(x + fw, -up); c.rotate(-up * 0.006); cel.draw(c, i); c.restore(); };
    foot(leg, 6, Math.PI); // far front leg
    c.save(); c.scale(1 + sq * 0.12, 1 - sq * 0.16); c.translate(0, -bob); c.rotate(tilt);
    c.save(); c.translate(306, -190); c.rotate(Math.sin((o.t || 0) * (o.sleep ? 1.5 : 13)) * 0.24); tail.draw(c, i); c.restore();
    body.draw(c, i); c.restore();
    foot(hind, 232, 0.4); foot(leg, -140, 0);
    c.save(); c.scale(1 + sq * 0.12, 1 - sq * 0.16); c.translate(0, -bob); c.rotate(tilt);
    // collar
    line(c, r, [[-196, -176], [-130, -144], [-50, -138], [40, -156], [88, -190]], { lw: 30 }); line(c, r, [[-196, -176], [-130, -144], [-50, -138], [40, -156], [88, -190]], { lw: 21, ink: C.collar, w: 0 });
    leash(c, r, o.t || 0, Math.sin(ph) * mv);
    oval(c, r, -90, -130, 13, 15, { lw: 11 }); oval(c, r, -90, -130, 13, 15, { lw: 5, ink: '#d9d6cc', w: 1 });
    blob(c, r, [[-100, -118], [-82, -118], [-80, -92], [-91, -84], [-102, -92]], { fill: '#cfcabf', lw: 4 });
    if (!o.headless) { c.save(); c.translate(HEAD.x + (o.hx || 0), HEAD.y + (o.hy || 0)); c.rotate((o.tilt || 0) - tilt * 1.4); head(c, o); c.restore(); }
    c.restore();
  }
  /* stretched neck, from the shoulders (x0,y0) to the lunging head (x1,y1) */
  function neck(c, i, x0, y0, x1, y1, w) {
    const r = T3.rng(90 + i), a = Math.atan2(y1 - y0, x1 - x0), px = -Math.sin(a), py = Math.cos(a), at = (t, k) => [x0 + (x1 - x0) * t + px * w * k, y0 + (y1 - y0) * t + py * w * k];
    fur(c, r, [at(0, 1.05), at(0.33, 0.72), at(0.66, 0.66), at(1, 0.8), at(1, -0.8), at(0.66, -0.66), at(0.33, -0.72), at(0, -1.05)], { step: 26, size: 10, lean: 0.8, fill: '#e9d3a8', lw: 6 });
  }
  T3.Sebastian = { draw, head, neck, HEAD, pie };
})();
