// Palette, page geometry and small drawing helpers shared by every slab.

export const C = {
  ink: '#060B2E',
  deep: '#0A1F8F',
  azure: '#1450F5',
  cyan: '#74E4FF',
  foam: '#EFFBFF',
  white: '#FFFFFF',
  red: '#E5143C',
};

/** Seams between slabs climb 6 units per 100. Titles and drawings share the same angle. */
export const RISE = 0.06;
export const ANGLE = (Math.atan(RISE) * 180) / Math.PI;
/** Slant of display type and of every bar, card and tile. */
export const SLANT = 10;

export const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
export const n = (v) => String(+v.toFixed(1));

/** Small deterministic random generator: the same drawing on every run, so no noise commits. */
export function random(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Slanted bar or card. */
export const card = (x, y, w, h, attrs) => {
  const s = h * Math.tan((SLANT * Math.PI) / 180);
  return `<path d="M${n(x + s)} ${n(y)}h${n(w)}L${n(x + w)} ${n(y + h)}h${n(-w)}z" ${attrs}/>`;
};

/** Everything inside runs parallel to the seams. */
export const tilt = (x, y, inner) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${(-ANGLE).toFixed(3)})">${inner}</g>`;

const lerp = (a, b, t) => a + (b - a) * t;

function valueNoise(seed) {
  const rnd = random(seed);
  const size = 64;
  const grid = Array.from({ length: size * size }, () => rnd() * 2 - 1);
  const at = (x, y) => grid[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  const ease = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const tx = ease(x - x0);
    const ty = ease(y - y0);
    return lerp(lerp(at(x0, y0), at(x0 + 1, y0), tx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), tx), ty);
  };
}

/** Light on water: zero contour of warped noise, traced with marching squares. */
export function caustics({ x0, y0, w, h, step = 7, scale = 60, squash = 0.42, seed = 11 }) {
  const a = valueNoise(seed);
  const b = valueNoise(seed + 90);
  const f = (x, y) => {
    const u = x / scale;
    const v = y / (scale * squash);
    return a(u + b(u * 0.7, v * 0.7) * 0.9, v + b(u * 0.7 + 9, v * 0.7) * 0.9);
  };
  const cols = Math.ceil(w / step);
  const rows = Math.ceil(h / (step * squash * 1.4));
  const sy = h / rows;
  const val = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => f(i * step, j * sy)));
  const next = new Map();
  const key = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const link = (p, q) => {
    for (const [s, t] of [[p, q], [q, p]]) {
      const k = key(s);
      if (!next.has(k)) next.set(k, { p: s, to: [] });
      next.get(k).to.push(key(t));
    }
  };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const [tl, tr, br, bl] = [val[j][i], val[j][i + 1], val[j + 1][i + 1], val[j + 1][i]];
      const X = x0 + i * step;
      const Y = y0 + j * sy;
      const cuts = [];
      if (tl > 0 !== tr > 0) cuts.push([X + (step * tl) / (tl - tr), Y]);
      if (tr > 0 !== br > 0) cuts.push([X + step, Y + (sy * tr) / (tr - br)]);
      if (bl > 0 !== br > 0) cuts.push([X + (step * bl) / (bl - br), Y + sy]);
      if (tl > 0 !== bl > 0) cuts.push([X, Y + (sy * tl) / (tl - bl)]);
      for (let c = 0; c + 1 < cuts.length; c += 2) link(cuts[c], cuts[c + 1]);
    }
  }
  const seen = new Set();
  const lines = [];
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const walk = (k) => {
      const pts = [];
      for (let cur = k; cur; cur = next.get(cur).to.find((t) => !seen.has(t))) {
        seen.add(cur);
        pts.push(next.get(cur).p);
      }
      return pts;
    };
    const forward = walk(start);
    const rest = next.get(start).to.find((t) => !seen.has(t));
    lines.push(rest ? [...walk(rest).reverse(), ...forward] : forward);
  }
  return lines
    .filter((l) => l.length > 5)
    .map((l) => {
      const p = l.filter((_, i) => i % 2 === 0 || i === l.length - 1);
      let d = `M${n(p[0][0])} ${n(p[0][1])}`;
      for (let i = 1; i < p.length - 1; i++) d += `Q${n(p[i][0])} ${n(p[i][1])} ${n((p[i][0] + p[i + 1][0]) / 2)} ${n((p[i][1] + p[i + 1][1]) / 2)}`;
      return d;
    })
    .join('');
}
