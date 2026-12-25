// The page is one continuous sheet cut into images, so every part can be its own link.
// Each image ends with a wedge in the colour of the next one: that wedge is the diagonal seam.

import { Type, capHeight, clean, fit, measure, truncate, wrap } from './lib/type.mjs';
import { C, RISE, SLANT, card, caustics, esc, n, random, tilt } from './lib/draw.mjs';

const TONE = {
  ink: { bg: C.ink, title: C.white, text: '#BCD3FF', accent: C.cyan },
  deep: { bg: C.deep, title: C.white, text: '#CFE0FF', accent: C.cyan },
  azure: { bg: C.azure, title: C.white, text: '#E2EEFF', accent: C.cyan },
  cyan: { bg: C.cyan, title: C.ink, text: '#0B1C5C', accent: '#0B3AD0' },
  foam: { bg: C.foam, title: C.ink, text: '#26356F', accent: C.azure },
  red: { bg: C.red, title: C.white, text: C.white, accent: C.white },
};

/** README column on github.com: 846 px from 1280 px windows up, about 308 px on a phone.
 *  Heights are rounded so that every image takes whole pixels there. */
const COLUMN = { false: 846, true: 308 };
const whole = (H, W, mobile) => {
  const k = COLUMN[mobile] / W;
  return +(Math.round(H * k) / k).toFixed(3);
};

const layout = (mobile) => (mobile ? { mobile, W: 400, pad: 24 } : { mobile, W: 800, pad: 38 });

function svg({ W, H, label, body, type, css = '', defs = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">
<style>${css}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs>${defs}${type.defs()}</defs>
${body}
</svg>
`;
}

/** Background plus the wedge that hands over to the next slab. Without `next` the sheet ends here.
 *  Paint runs 4 units past the edges: browsers round image boxes to whole pixels, and without the
 *  overlap a hairline of page background shows through between two slabs. */
function sheet(W, H, bg, next) {
  const cut = W * RISE;
  const o = 4;
  return next
    ? `<path d="M${-o} ${-o}H${W + o}V${H + o}H${-o}z" fill="${bg}"/><path d="M${-o} ${n(H + o * RISE)}L${W + o} ${n(H - cut - o * RISE)}V${H + o}H${-o}z" fill="${next}"/>`
    : `<path d="M${-o} ${-o}H${W + o}V${n(H - cut - o * RISE)}L${-o} ${n(H + o * RISE)}z" fill="${bg}"/>`;
}

const site = (url) => url.replace(/^https:\/\//, '').replace(/\/$/, '');

// ───────────────────────────── hero: the name at the waterline ─────────────────────────────

export function hero({ name, role, line }, next, mobile) {
  const { W, pad } = layout(mobile);
  const type = new Type();
  const H = whole(mobile ? 350 : 456, W, mobile);
  const top = W * RISE;

  const size = fit(name, 'black', W - pad * 1.2 - (mobile ? 14 : 26), 400, -22);
  const cap = capHeight('black', size);
  const x = pad * 0.45;
  const base = (mobile ? 46 : 52) + cap;
  const water = base - cap * 0.47;
  const stretch = 1.3;
  const depth = (base - water) * stretch;

  const word = (fill, id) => type.text(name, { x, y: base, size, style: 'black', fill, track: -22, skew: SLANT, id });

  // Refraction: the submerged half is cut into strips, each one sways a little later than the one above.
  const step = mobile ? 1.8 : 2.2;
  const strips = Math.ceil((depth + 4) / step);
  let clips = '';
  let sunk = '';
  for (let i = 0; i < strips; i++) {
    const sway = (mobile ? 1 : 1.6) + (i / strips) * (mobile ? 3 : 6);
    clips += `<clipPath id="s${i}"><path d="M-40 ${n(water + i * step)}h${W + 80}v${step + 0.4}h${-W - 80}z"/></clipPath>`;
    sunk += `<g clip-path="url(#s${i})"><use href="#sunk" class="sway" style="--a:${n(sway)}px;animation-delay:${(-i * step * 0.046).toFixed(2)}s"/></g>`;
  }

  const waveLength = mobile ? 100 : 160;
  const amp = mobile ? 3 : 4.5;
  const crest = (y) => {
    let d = `M${-waveLength} ${n(y)}`;
    for (let u = -waveLength; u < W + waveLength; u += waveLength / 2) {
      const sign = Math.round(u / (waveLength / 2)) % 2 ? 1 : -1;
      d += `q${waveLength / 4} ${sign * amp * 2} ${waveLength / 2} 0`;
    }
    return d;
  };
  const body = (y) => `${crest(y)}V${H + top}H${-waveLength}z`;

  const light = (seed, scale) => caustics({ x0: -60, y0: water + 6, w: W + 120, h: H - water - 40, scale, seed });
  const infoY = water + depth + (mobile ? 48 : 66);
  const lineRows = wrap(line, 'text', mobile ? 17 : 20, W - pad * 2);

  const defs = `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.foam}"/><stop offset="1" stop-color="${C.cyan}"/></linearGradient>
<linearGradient id="sea" gradientUnits="userSpaceOnUse" x1="0" y1="${n(water)}" x2="0" y2="${n(H - top * 1.6)}"><stop offset="0" stop-color="#2E7BFF"/><stop offset=".3" stop-color="${C.azure}"/><stop offset=".68" stop-color="${C.deep}"/><stop offset="1" stop-color="${next}"/></linearGradient>
<linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1="${n(water)}" x2="0" y2="${n(H - top * 2)}"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#777"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="deep"><path d="M-80 ${n(water)}H${W + 80}V${H}H-80z" fill="url(#fade)"/></mask>
<clipPath id="page"><path d="M-4 ${n(top + 4 * RISE)}L${W + 4} ${n(-4 * RISE)}V${H + 4}H-4z"/></clipPath>${clips}
<g id="sunk"><g transform="translate(0 ${n(water)}) scale(1 ${stretch}) translate(0 ${n(-water)})">${word(C.white)}</g></g>`;

  const art = `<g clip-path="url(#page)"><path d="M-4 ${n(H / 2)}H${W + 4}V${H + 4}H-4z" fill="${next}"/>${tilt(
    0,
    top,
    `<path d="M-20 -60H${W + 40}V${n(water + 10)}H-20z" fill="url(#sky)"/>
${word(C.ink)}
<path class="wave slow" d="${body(water - amp * 0.9)}" fill="#B9F2FF"/>
<path class="wave" d="${body(water)}" fill="url(#sea)"/>
<g mask="url(#deep)" fill="none" stroke="${C.cyan}" stroke-linejoin="round"><path class="drift" d="${light(11, mobile ? 44 : 62)}" stroke-width="2.2" opacity=".5"/><path class="drift back" d="${light(37, mobile ? 70 : 104)}" stroke-width="5" opacity=".2"/></g>
${sunk}
${type.text(role, { x: pad, y: infoY, size: mobile ? 22 : 33, style: 'bold', fill: C.white, track: -12 })}
${type.lines(lineRows, { x: pad, y: infoY + (mobile ? 30 : 36), leading: 24, size: mobile ? 17 : 20, fill: '#D5EBFF' })}`,
  )}</g>`;

  const css = `.sway{animation:sway 2.6s ease-in-out infinite alternate}@keyframes sway{from{transform:translateX(calc(var(--a)*-1))}to{transform:translateX(var(--a))}}
.wave{animation:wave 7s linear infinite}.slow{animation-duration:11s;animation-direction:reverse}@keyframes wave{to{transform:translateX(${waveLength}px)}}
.drift{animation:drift 13s ease-in-out infinite alternate}.back{animation-duration:19s;animation-direction:alternate-reverse}@keyframes drift{from{transform:translate(-22px,-3px)}to{transform:translate(22px,5px)}}`;

  return svg({ W, H, label: `${name}. ${role}. ${line}`, type, defs, css, body: art });
}

// ───────────────────────────── drawings, one per project (box 280 × 134) ─────────────────────────────

const ART = {
  /** A planet crosses the star, the light curve below dips at the same moment. */
  transit(type, tone) {
    const rnd = random(23);
    const dip = (t) => Math.max(0, Math.min(1, (0.09 - Math.abs(t - 0.5)) / 0.025));
    let dots = '';
    for (let i = 0; i <= 92; i++) {
      const t = i / 92;
      const d = dip(t);
      dots += `<circle cx="${n(t * 280)}" cy="${n(92 + d * 26 + (rnd() - 0.5) * 9)}" r="1.9" fill="${d > 0.5 ? tone.accent : '#7F9BE0'}"/>`;
    }
    return {
      css: `.tr{animation:tr 9s linear infinite}@keyframes tr{from{transform:translateX(-190px)}to{transform:translateX(190px)}}
.sc{animation:sc 9s linear infinite}@keyframes sc{from{transform:translateX(-140px)}to{transform:translateX(140px)}}
.dp{animation:dp 9s linear infinite}@keyframes dp{0%,41%{transform:translateY(-26px)}43.5%,56.5%{transform:none}59%,100%{transform:translateY(-26px)}}`,
      defs: `<radialGradient id="star"><stop offset="0" stop-color="#fff"/><stop offset=".72" stop-color="#E9FAFF"/><stop offset="1" stop-color="${C.cyan}"/></radialGradient><clipPath id="disc"><circle cx="140" cy="34" r="33"/></clipPath>`,
      body: `<circle cx="140" cy="34" r="33" fill="url(#star)"/><g clip-path="url(#disc)"><circle class="tr" cx="140" cy="38" r="7.5" fill="${tone.bg}"/></g>${dots}<g class="sc"><circle class="dp" cx="140" cy="118" r="6" fill="${tone.bg}" stroke="#fff" stroke-width="3"/></g>`,
    };
  },

  /** Ten picks a month: how many land in the top for the model and for pure chance. */
  citations(type, tone) {
    const row = (y, value, text, label, fill) => {
      let out = type.text(text, { x: 0, y: y + 40, size: 44, style: 'black', fill, track: -30, skew: SLANT });
      for (let i = 0; i < 10; i++) {
        const x = 82 + i * 19.2;
        const part = Math.max(0, Math.min(1, value - i));
        out += card(x, y + 4, 13, 36, `fill="${C.azure}" opacity=".16"`);
        if (part) out += card(x, y + 4, 13 * part, 36, `fill="${fill}"`);
      }
      return out + type.text(label, { x: 82, y: y + 58, size: 14, fill: tone.text });
    };
    return { body: row(0, 6.2, '6,2', 'из 10 угадывает модель', tone.accent) + row(74, 1.1, '1,1', 'из 10 при выборе наугад', C.ink) };
  },

  /** One hundred people. 23 are recognisable for sure, 11 more depending on the run. */
  crowd(type, tone) {
    let out = type.text('23–34 из 100', { x: 0, y: 27, size: 36, style: 'black', fill: tone.title, track: -25, skew: SLANT });
    for (let i = 0; i < 100; i++) {
      const x = (i % 20) * 14;
      const y = 42 + Math.floor(i / 20) * 14;
      out += card(x, y, 9, 10, i < 23 ? 'fill="#fff"' : i < 34 ? `class="maybe" style="animation-delay:${n(-(i % 5) * 0.5)}s" fill="${C.cyan}"` : `fill="${C.ink}" opacity=".34"`);
    }
    return {
      css: `.maybe{animation:maybe 2.8s ease-in-out infinite alternate}@keyframes maybe{to{opacity:.35}}`,
      body: out + type.text('узнаваемы по девяти деталям', { x: 0, y: 131, size: 14.5, fill: tone.text }),
    };
  },

  /** Pixel rain over the first year in the archive. */
  pixels(type, tone) {
    const glyphs = {
      1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
      9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
      4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
      0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    };
    const u = 11;
    const topY = 57;
    const roof = Array(26).fill(134);
    let digits = '';
    [...'1940'].forEach((ch, k) =>
      glyphs[ch].forEach((bits, r) =>
        [...bits].forEach((bit, c) => {
          if (bit === '0') return;
          const col = k * 7 + c - (k > 0 ? 1 : 0);
          const y = topY + r * u;
          roof[col] = Math.min(roof[col] ?? 134, y);
          digits += `M${col * u} ${y}h${u - 1}v${u - 1}h${1 - u}z`;
        }),
      ),
    );
    const rnd = random(5);
    let rain = '';
    for (let col = 0; col < 26; col++) {
      const floor = Math.floor((roof[col] + 11) / u);
      for (let k = 0; k < (col % 3 === 0 ? 2 : 1); k++) {
        const rest = Math.floor(rnd() * floor);
        const time = 0.11 * floor + rnd() * 0.5;
        rain += `<path class="drop" style="--a:${-rest * u}px;--b:${(floor - rest) * u}px;animation-duration:${n(time * 1.6)}s;animation-delay:${n(-rnd() * 4)}s;animation-timing-function:steps(${floor})" d="M${col * u + 3} ${rest * u - 11}h4v${u - 1}h-4z"/>`;
      }
    }
    return {
      css: `.drop{animation:drop 1s infinite}@keyframes drop{from{transform:translateY(var(--a))}to{transform:translateY(var(--b))}}`,
      defs: `<clipPath id="box"><path d="M-4 -11H290V134H-4z"/></clipPath>`,
      body: `<g clip-path="url(#box)" fill="${tone.accent}">${rain}</g><path d="${digits}" fill="${tone.title}"/>`,
    };
  },

  /** Response time above, one bar per check below. The outage is visible in both. */
  uptime(type, tone) {
    const rnd = random(91);
    const alarm = '#FF7A90';
    let bars = '';
    let d = '';
    for (let i = 0; i < 38; i++) {
      const down = i === 24 || i === 25;
      const slow = i === 23 || i === 26 || i === 9;
      const x = i * 7.3;
      bars += card(x - 9, 72, 4.6, 60, `fill="${down ? alarm : tone.accent}" opacity="${down ? 1 : slow ? 0.5 : 0.92}"${i === 37 ? ' class="beat"' : ''}`);
      const y = 44 - rnd() * 12 - (down ? 32 : slow ? 14 : 0);
      d += `${i ? 'L' : 'M'}${n(x + 3)} ${n(y)}`;
    }
    return {
      css: `.beat{animation:beat 1.1s ease-in-out infinite alternate}@keyframes beat{to{opacity:.2}}.trace{stroke-dasharray:460;animation:trace 7s ease-out infinite}@keyframes trace{from{stroke-dashoffset:460}45%,100%{stroke-dashoffset:0}}`,
      body: `<path class="trace" d="${d}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>${bars}`,
    };
  },

  /** A marker finds the quote inside the paperwork. */
  quote(type, tone) {
    const dim = `fill="${C.azure}" opacity=".18"`;
    const marks = { size: 74, style: 'black', fill: C.azure, skew: SLANT };
    return {
      css: `.mark{transform-origin:34px 0;animation:mark 7s cubic-bezier(.6,0,.2,1) infinite}@keyframes mark{0%,8%{transform:scaleX(0)}34%,100%{transform:none}}`,
      body: `${card(10, 0, 250, 9, dim)}${card(8, 18, 206, 9, dim)}<g class="mark">${card(34, 38, 212, 56, `fill="${C.cyan}"`)}</g>${card(52, 50, 176, 10, `fill="${C.ink}"`)}${card(48, 72, 118, 10, `fill="${C.ink}"`)}${type.text('«', { ...marks, x: -14, y: 90 })}${type.text('»', { ...marks, x: 229, y: 90 })}${card(4, 106, 228, 9, dim)}${card(2, 124, 160, 9, dim)}`,
    };
  },

  /** Tasks get ticked off, the level bar grows with each of them. */
  planner(type, tone) {
    let out = '';
    let css = `.lvl{transform-origin:0 0;animation:lvl 9s ease-out infinite}@keyframes lvl{0%,6%{transform:scaleX(.08)}14%,26%{transform:scaleX(.36)}34%,46%{transform:scaleX(.66)}54%,100%{transform:none}}`;
    [178, 214, 142, 190].forEach((w, i) => {
      const y = i * 27;
      const done = i < 3;
      out += card(0, y, 19, 19, `fill="${done ? '#fff' : 'none'}" stroke="#fff" stroke-width="2.4"`);
      out += card(36, y + 4, w, 11, `fill="#fff" opacity="${done ? 0.95 : 0.4}"`);
      if (done) {
        out += `<path class="ck c${i}" d="M7 ${y + 10}l5 5 9 -12" fill="none" stroke="${C.azure}" stroke-width="3.6"/>`;
        css += `.c${i}{animation:c${i} 9s infinite}@keyframes c${i}{0%,${8 + i * 20}%{stroke-dashoffset:24}${13 + i * 20}%,100%{stroke-dashoffset:0}}`;
      }
    });
    css += '.ck{stroke-dasharray:24}';
    return {
      css,
      body: `${out}${card(0, 116, 268, 14, `fill="${C.ink}" opacity=".35"`)}<g class="lvl">${card(0, 116, 206, 14, `fill="${C.cyan}"`)}</g>`,
    };
  },
};

// ───────────────────────────── project slab ─────────────────────────────

export function project({ title, text, url, art, tone: toneName }, next, mobile) {
  const { W, pad } = layout(mobile);
  const tone = TONE[toneName];
  const type = new Type();
  const names = [title].flat();
  const col = mobile ? W - pad * 2 : 408;

  const size = Math.min(...names.map((t) => fit(t, 'black', col - 14, mobile ? 62 : 74, -28)));
  const cap = capHeight('black', size);
  const lead = cap * 1.24;
  let y = (mobile ? 40 : 44) + cap;
  let left = type.lines(names, { x: 0, y, leading: lead, size, style: 'black', fill: tone.title, track: -28, skew: SLANT });
  y += (names.length - 1) * lead + 38;

  const rows = wrap(text, 'text', 17.5, col);
  left += type.lines(rows, { x: 0, y, leading: 25, size: 17.5, fill: tone.text });
  y += (rows.length - 1) * 25;
  if (!url.startsWith('https://github.com/')) {
    y += 33;
    left += type.text(site(url), { x: 0, y, size: 17.5, style: 'bold', fill: tone.accent });
  }

  const drawing = ART[art](type, tone);
  const scale = mobile ? (W - pad * 2) / 292 : 1;
  const artX = mobile ? pad + 8 : W - pad - 280;
  const artY = mobile ? y + 34 : Math.max(58, (y + 24 - 134) / 2 + 12);
  const bottom = mobile ? artY + 134 * scale : Math.max(y, artY + 134);
  const H = whole(bottom + (mobile ? 40 : 46), W, mobile);

  return svg({
    W,
    H,
    label: `${names.join(' ')}. ${text}`,
    type,
    css: drawing.css,
    defs: drawing.defs,
    body: `${sheet(W, H, tone.bg, next)}${tilt(0, 0, `<g transform="translate(${pad} 0)">${left}</g><g transform="translate(${n(artX)} ${n(artY)}) scale(${scale.toFixed(3)})">${drawing.body}</g>`)}`,
  });
}

// ───────────────────────────── one-line slab: work and new repositories ─────────────────────────────

export function strip({ title, text, tone: toneName }, next, mobile) {
  const { W, pad } = layout(mobile);
  const tone = TONE[toneName];
  const type = new Type();
  const col = mobile ? W - pad * 2 : 330;
  const size = fit(title, 'black', col - 12, mobile ? 52 : 56, -28);
  const cap = capHeight('black', size);
  const measureCol = mobile ? col : 356;
  const all = wrap(clean(text), 'text', 17.5, measureCol);
  const rows = all.length > 4 ? [...all.slice(0, 3), truncate(all.slice(3).join(' '), 'text', 17.5, measureCol)] : all;
  const textX = mobile ? pad : W - pad - 356;

  const height = mobile ? cap + 34 + rows.length * 25 : Math.max(cap, rows.length * 25);
  const H = whole(height + (mobile ? 66 : 78), W, mobile);
  const titleY = mobile ? 34 + cap : H / 2 + cap / 2;
  const textY = mobile ? titleY + 34 : H / 2 - (rows.length * 25) / 2 + 19;

  return svg({
    W,
    H,
    label: `${title}. ${text}`,
    type,
    body: `${sheet(W, H, tone.bg, next)}${tilt(0, 0, `${type.text(title, { x: pad, y: titleY, size, style: 'black', fill: tone.title, track: -28, skew: SLANT })}${type.lines(rows, { x: textX, y: textY, leading: 25, size: 17.5, fill: tone.text })}`)}`,
  });
}

// ───────────────────────────── latest commits ─────────────────────────────

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const shortDate = (iso) => `${+iso.slice(8, 10)} ${MONTHS[+iso.slice(5, 7) - 1]}`;

export function commits(items, next, mobile) {
  const { W, pad } = layout(mobile);
  const tone = TONE.foam;
  const type = new Type();
  const title = 'Свежие коммиты';
  const right = W - pad;
  const size = fit(title, 'black', W - pad * 2 - 14, 52, -28);
  const cap = capHeight('black', size);
  let y = 42 + cap;
  let body = type.text(title, { x: pad, y, size, style: 'black', fill: tone.title, track: -28, skew: SLANT });
  y += mobile ? 42 : 46;
  for (const { name, message, date } of items) {
    const when = shortDate(date);
    body += type.text(when, { x: right, y, size: 17, fill: tone.accent, style: 'bold', anchor: 'end' });
    if (mobile) {
      body += type.text(truncate(name, 'bold', 17.5, W - pad * 2 - 80), { x: pad, y, size: 17.5, style: 'bold', fill: tone.title });
      body += type.text(truncate(clean(message), 'text', 16, W - pad * 2), { x: pad, y: y + 23, size: 16, fill: tone.text });
      y += 58;
    } else {
      body += type.text(truncate(name, 'bold', 17.5, 220), { x: pad, y, size: 17.5, style: 'bold', fill: tone.title });
      body += type.text(truncate(clean(message), 'text', 17, right - pad - 236 - 84), { x: pad + 236, y, size: 17, fill: tone.text });
      y += 35;
    }
  }
  const H = whole(y + (mobile ? 8 : 22), W, mobile);
  return svg({
    W,
    H,
    label: `${title}. ${items.map((i) => `${shortDate(i.date)}, ${i.name}: ${i.message}`).join('. ')}`,
    type,
    body: `${sheet(W, H, tone.bg, next)}${tilt(0, 0, body)}`,
  });
}

// ───────────────────────────── stack as a poster ─────────────────────────────

export function stack(rows, next, mobile) {
  const { W, pad } = layout(mobile);
  const tone = TONE.azure;
  const type = new Type();
  const words = rows.flat();
  const lines = mobile ? words.reduce((acc, w, i) => (i % 2 ? acc[acc.length - 1].push(w) : acc.push([w]), acc), []) : rows;
  const track = -28;
  const width = W - pad * 2 - 10;
  let y = mobile ? 34 : 40;
  let body = '';
  let k = 0;
  for (const line of lines) {
    const gap = 330; // font units between words
    const units = line.reduce((sum, w) => sum + measure(w, 'black', 1000, track), 0) + gap * (line.length - 1);
    const size = Math.min(mobile ? 62 : 90, (width / units) * 1000);
    const cap = capHeight('black', size);
    y += cap;
    let x = pad;
    for (const w of line) {
      body += type.text(w, { x, y, size, style: 'black', fill: k++ % 2 ? C.cyan : C.white, track, skew: SLANT });
      x += measure(w, 'black', size, track) + (gap * size) / 1000;
    }
    y += mobile ? 17 : 21;
  }
  const H = whole(y + (mobile ? 22 : 28), W, mobile);
  return svg({ W, H, label: `Стек: ${words.join(', ')}`, type, body: `${sheet(W, H, tone.bg, next)}${tilt(0, 0, body)}` });
}

// ───────────────────────────── contact ─────────────────────────────

export function contact({ title, text }, next, mobile) {
  const { W, pad } = layout(mobile);
  const tone = TONE.red;
  const type = new Type();
  const size = fit(title, 'black', W - pad * 2 - 20, mobile ? 90 : 104, -30);
  const cap = capHeight('black', size);
  const y = (mobile ? 42 : 50) + cap;
  const small = mobile ? 20 : 25;
  const H = whole(y + small + (mobile ? 58 : 78), W, mobile);
  return svg({
    W,
    H,
    label: `${title}. ${text}`,
    type,
    body: `${sheet(W, H, tone.bg, next)}${tilt(0, 0, `${type.text(title, { x: pad, y, size, style: 'black', fill: tone.title, track: -30, skew: SLANT })}${type.text(text, { x: pad, y: y + small + 18, size: small, style: 'bold', fill: tone.text })}`)}`,
  });
}

export const background = (toneName) => TONE[toneName].bg;
