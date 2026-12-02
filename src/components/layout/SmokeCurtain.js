/**
 * Grainy smoke curtain drawn on a low-resolution canvas and scaled up, so the
 * edge looks like dithered smoke rather than a clean circle.
 *
 *   const c = createSmoke(canvas);
 *   await c.cover(x, y);   // smoke grows from (x, y) until the screen is full
 *   await c.uncover();     // smoke breaks up in grainy patches and clears
 */
const SCALE = 4; // one smoke cell = 4×4 screen pixels

function fbm(w, h) {
  // cheap value-noise fbm: a few octaves of smoothed random grids
  const out = new Float32Array(w * h);
  for (const [cell, amp] of [[48, 0.55], [20, 0.28], [8, 0.17]]) {
    const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
    const g = new Float32Array(gw * gh).map(() => Math.random());
    for (let y = 0; y < h; y++) {
      const fy = y / cell, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < w; x++) {
        const fx = x / cell, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
        const a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c = g[(y0 + 1) * gw + x0], d = g[(y0 + 1) * gw + x0 + 1];
        out[y * w + x] += amp * ((a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy);
      }
    }
  }
  return out;
}

export function createSmoke(canvas) {
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, smoke = null, grain = null, img = null, raf = 0;
  let ox = 0, oy = 0;

  const resize = () => {
    w = Math.ceil(window.innerWidth / SCALE); h = Math.ceil(window.innerHeight / SCALE);
    canvas.width = w; canvas.height = h;
    smoke = fbm(w, h);
    grain = new Float32Array(w * h).map(() => Math.random());
    img = ctx.createImageData(w, h);
  };

  // progress p in [0,1]. "in": smoke grows from the centre to the edges.
  // "out": smoke clears from the centre outwards, so the new page opens from the middle.
  const draw = (p, mode) => {
    const maxD = Math.hypot(w / 2, h / 2);
    const d = img.data;
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        const s = smoke[i], g = grain[i];
        const r = Math.hypot(x - ox, y - oy) / maxD;          // 0 centre .. 1 corner
        const t = r * 0.74 + s * 0.18 + g * 0.08;              // ragged, grainy edge
        const a = mode === "in"
          ? Math.min(1, Math.max(0, (p * 1.1 - t) * 9))
          : Math.min(1, Math.max(0, (t - p * 1.1) * 9));
        // site palette: near-black ground (#0a0b0c → #030303), soft grey glow in the
        // middle like the page background, charcoal smoke, rare silver specks
        let l = 4 + s * 20 + (1 - Math.min(1, r * 1.3)) * 16 + g * 4;
        if (g > 0.992) l = 150;
        d[i * 4] = l; d[i * 4 + 1] = l + 1; d[i * 4 + 2] = l + 3; d[i * 4 + 3] = a * 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  const run = (ms, mode) => new Promise((done) => {
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = mode === "in" ? 1 - Math.pow(1 - k, 2.4) : k * k * (3 - 2 * k);
      draw(e, mode);
      if (k < 1) raf = requestAnimationFrame(tick); else done();
    };
    raf = requestAnimationFrame(tick);
  });

  return {
    cover() {
      resize(); ox = w / 2; oy = h / 2;
      return run(620, "in");
    },
    uncover() { return run(700, "out"); },
    /** Start fully covered (first-visit loading screen). */
    fill() { resize(); ox = w / 2; oy = h / 2; draw(1, "in"); },
    clear() { cancelAnimationFrame(raf); ctx.clearRect(0, 0, w, h); },
  };
}
