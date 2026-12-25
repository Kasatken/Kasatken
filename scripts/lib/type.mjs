// Text as outlines. Glyph shapes and kerning come from scripts/glyphs/inter.json, so every
// device draws exactly the same letters and nothing depends on installed fonts.

import { readFileSync } from 'node:fs';

const FONT = JSON.parse(readFileSync(new URL('../glyphs/inter.json', import.meta.url), 'utf8'));
const STYLE_ID = { black: 'k', bold: 'b', text: 't' };

export const capHeight = (style, size) => (FONT[style].cap * size) / 1000;

/** Characters the outline set does not contain are dropped (emoji in commit messages and so on). */
export const clean = (text, style = 'text') =>
  [...String(text)].filter((ch) => FONT[style].glyphs[ch]).join('').replace(/\s+/g, ' ').trim();

/** Pen positions in font units (1000 per em). */
function shape(text, style, track = 0) {
  const { glyphs, kern } = FONT[style];
  const pens = [];
  let x = 0;
  let prev = '';
  for (const ch of text) {
    const glyph = glyphs[ch];
    if (!glyph) continue;
    x += kern[prev + ch] ?? 0;
    if (glyph[1]) pens.push([ch, x]);
    x += glyph[0] + track;
    prev = ch;
  }
  return { pens, width: Math.max(0, x - track) };
}

export const measure = (text, style, size, track = 0) => (shape(text, style, track).width * size) / 1000;

/** Largest size at which `text` still fits `width`, never above `max`. */
export const fit = (text, style, width, max, track = 0) => Math.min(max, (width / shape(text, style, track).width) * 1000);

export function truncate(text, style, size, width) {
  if (measure(text, style, size) <= width) return text;
  let cut = text;
  while (cut && measure(`${cut.trimEnd()}…`, style, size) > width) cut = cut.slice(0, -1);
  // Do not leave half a word behind when a word boundary is close.
  const space = cut.lastIndexOf(' ');
  if (space > cut.length * 0.7) cut = cut.slice(0, space);
  return `${cut.replace(/[\s,.:;—–-]+$/, '')}…`;
}

/** Greedy wrap. Short prepositions and numbers stay with the word that follows. */
export function wrap(text, style, size, width) {
  const words = text.replace(/(^|[\s(«])([А-Яа-яЁёA-Za-z]{1,2}) /g, '$1$2\u00a0').replace(/(\d) (?=[\dа-яё])/g, '$1\u00a0').split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next.replaceAll('\u00a0', ' '), style, size) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.map((l) => l.replaceAll('\u00a0', ' '));
}

/** Collects the glyphs one SVG uses and draws text as <use> references to them. */
export class Type {
  #used = new Map();

  text(str, { x = 0, y = 0, size, style = 'text', fill = '#fff', anchor = 'start', track = 0, skew = 0, opacity, id } = {}) {
    const { pens, width } = shape(str, style, track);
    const k = size / 1000;
    const dx = anchor === 'end' ? -width * k : anchor === 'middle' ? (-width * k) / 2 : 0;
    const uses = pens
      .map(([ch, px]) => {
        const gid = STYLE_ID[style] + ch.codePointAt(0).toString(36);
        this.#used.set(gid, FONT[style].glyphs[ch][1]);
        return `<use href="#${gid}" x="${Math.round(px)}"/>`;
      })
      .join('');
    const tf = `translate(${(x + dx).toFixed(1)} ${y.toFixed(1)})${skew ? ` skewX(${-skew})` : ''} scale(${k.toFixed(4)})`;
    return `<g${id ? ` id="${id}"` : ''} transform="${tf}" fill="${fill}"${opacity ? ` opacity="${opacity}"` : ''}>${uses}</g>`;
  }

  lines(rows, opts) {
    return rows.map((row, i) => this.text(row, { ...opts, y: opts.y + i * opts.leading })).join('');
  }

  defs() {
    return [...this.#used].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
  }
}
