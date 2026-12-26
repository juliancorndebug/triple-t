/* ink.js: the hand-drawn look. Wobbly ink lines, fur, rubber-hose limbs and cached "cel" sprites. */
(function () {
  const T3 = (window.T3 = window.T3 || {});
  const INK = '#1d1310';

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = {
    out: (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3),
    in: (t) => Math.pow(clamp(t, 0, 1), 3),
    io: (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    back: (t) => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  };

  /* Catmull-Rom through points, as beziers. pts: [[x,y],...] */
  function trace(c, pts, closed) {
    const n = pts.length, at = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    if (closed) c.closePath();
  }
  const wob = (pts, r, a) => a ? pts.map((p) => [p[0] + (r() - 0.5) * a, p[1] + (r() - 0.5) * a]) : pts;

  function paint(c, o) {
    if (o.fill) { c.fillStyle = o.fill; c.fill(); }
    if (o.lw !== 0) {
      c.lineWidth = o.lw || 5; c.strokeStyle = o.ink || INK;
      c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
    }
  }
  function blob(c, r, pts, o) {
    o = o || {};
    c.beginPath(); trace(c, wob(pts, r, o.w == null ? 2 : o.w), o.open ? false : true); paint(c, o);
  }
  function line(c, r, pts, o) { blob(c, r, pts, Object.assign({ open: true }, o)); }
  function oval(c, r, x, y, rx, ry, o) {
    o = o || {}; const n = o.n || 8, pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (o.rot || 0); pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); }
    blob(c, r, pts, o);
  }

  /* sample a smooth closed curve into evenly spaced points */
  function sample(pts, closed, step) {
    const n = pts.length, out = [], at = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    let carry = 0, last = null;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      for (let k = 0; k < 24; k++) {
        const t = k / 24, t2 = t * t, t3 = t2 * t, q = [0, 1].map((d) => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3));
        if (last) { carry += Math.hypot(q[0] - last[0], q[1] - last[1]); }
        if (!last || carry >= step) { out.push(q); carry = 0; }
        last = q;
      }
    }
    return out;
  }

  /* A furry outline: pointed locks along a curve. o.size, o.step, o.lean (along the direction of travel) */
  function furPath(c, r, pts, o) {
    const s = sample(wob(pts, r, o.w == null ? 2 : o.w), !o.open, o.step || 22), n = s.length;
    const m = o.open ? n - 1 : n; let area = 0;
    for (let i = 0; i < n; i++) { const a = s[i], b = s[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const flip = (o.flip ? -1 : 1) * (area > 0 ? 1 : -1);
    c.moveTo(s[0][0], s[0][1]);
    for (let i = 0; i < m; i++) {
      const p = s[i], q = s[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
      const tx = dx / L, ty = dy / L, nx = ty * flip, ny = -tx * flip;
      const sz = (typeof o.size === 'function' ? o.size(p[0], p[1]) : o.size) * (0.65 + r() * 0.7);
      let ln = (typeof o.lean === 'function' ? o.lean(p[0], p[1]) : (o.lean || 0));
      const tipx = p[0] + dx * 0.55 + nx * sz + tx * ln * sz, tipy = p[1] + dy * 0.55 + ny * sz + ty * ln * sz;
      const g = ln >= 0 ? 1 : 0;
      c.quadraticCurveTo(p[0] + dx * (g ? 0.1 : -0.1) + nx * sz * 0.65, p[1] + dy * (g ? 0.1 : -0.1) + ny * sz * 0.65, tipx, tipy);
      c.quadraticCurveTo(q[0] - dx * (g ? -0.05 : 0.1) + nx * sz * 0.35, q[1] - dy * (g ? -0.05 : 0.1) + ny * sz * 0.35, q[0], q[1]);
    }
    if (!o.open) c.closePath();
  }
  function fur(c, r, pts, o) { c.beginPath(); furPath(c, r, pts, o); paint(c, o); }

  /* one tapered hair lock, from root to tip with a bend */
  function hair(c, x, y, ang, len, w, bend, fill) {
    const tx = x + Math.cos(ang) * len, ty = y + Math.sin(ang) * len, px = -Math.sin(ang), py = Math.cos(ang);
    const mx = x + Math.cos(ang) * len * 0.5 + px * bend, my = y + Math.sin(ang) * len * 0.5 + py * bend;
    c.beginPath(); c.moveTo(x - px * w * 0.5, y - py * w * 0.5);
    c.quadraticCurveTo(mx - px * w * 0.6, my - py * w * 0.6, tx, ty);
    c.quadraticCurveTo(mx + px * w * 0.6, my + py * w * 0.6, x + px * w * 0.5, y + py * w * 0.5);
    c.closePath(); c.fillStyle = fill; c.fill();
  }

  /* rubber-hose limb: quadratic from a to b bent through m */
  function hose(c, a, m, b, w, fill, lw) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]);
    c.strokeStyle = INK; c.lineWidth = w + (lw || 3.4) * 2; c.stroke();
    c.strokeStyle = fill; c.lineWidth = w; c.stroke();
  }

  /* Cached cels. Each sprite is inked three times with different wobble, and cycled ("line boil"). */
  const all = [];
  class Cel {
    constructor(name, box, draw, o) {
      this.name = name; this.box = box; this.fn = draw; this.v = (o && o.v) || 3; this.zoom = (o && o.zoom) || 1; this.c = []; all.push(this);
    }
    bake(scale) {
      const s = scale * this.zoom, [x0, y0, x1, y1] = this.box;
      this.s = s; this.c = [];
      for (let i = 0; i < this.v; i++) {
        const k = document.createElement('canvas'); k.width = Math.ceil((x1 - x0) * s); k.height = Math.ceil((y1 - y0) * s);
        const c = k.getContext('2d'); c.scale(s, s); c.translate(-x0, -y0);
        this.fn(c, rng(1000 + i * 77)); this.c.push(k);
      }
    }
    draw(c, i) {
      if (!this.c.length) this.bake(T3.scale || 1);
      const k = this.c[(i | 0) % this.v];
      c.drawImage(k, this.box[0], this.box[1], k.width / this.s, k.height / this.s);
    }
  }
  T3.bakeAll = (scale) => { T3.scale = scale; all.forEach((s) => s.bake(scale)); };
  T3.cels = all;
  Object.assign(T3, { INK, rng, lerp, clamp, ease, trace, blob, line, oval, fur, furPath, hair, hose, Cel, sample });
})();
