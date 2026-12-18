#!/usr/bin/env node
// build_static_assets.mjs — writes the hand-designed (non-dynamic) P3R SVG blocks to assets/ui/.
// Run once after editing the content below:  node scripts/build_static_assets.mjs
// The dynamic assets (phase, calendar, telemetry, activity, languages) live in sync_persona.mjs.

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { C, SANS, TEXT, MONO, esc, skewed, plate, svgDoc, bgGradient, frame } from './lib/p3r.mjs';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'ui');

// ───────────────────────── section headers ─────────────────────────

function header(num, label, sub) {
  const titleW = label.length * 17 + 30;
  const body = `  <rect width="800" height="56" fill="url(#bg)"/>
  <polygon points="470,0 800,0 800,56 440,56" fill="${C.deep}" opacity="0.55"/>
  <rect y="54" width="800" height="2" fill="${C.cyan}" opacity="0.35"/>
  ${skewed(
    30,
    10,
    plate({ x: 56, w: titleW, h: 36, fill: C.white }) +
      plate({ w: 56, h: 36, fill: C.cyan, shadowOpacity: 0 }) +
      `<text x="28" y="26" text-anchor="middle" font-family="${SANS}" font-size="21" font-weight="900" fill="${C.void}">${esc(num)}</text>` +
      `<text x="71" y="26" font-family="${SANS}" font-size="20" font-weight="900" fill="${C.void}" textLength="${label.length * 17}" lengthAdjust="spacingAndGlyphs">${esc(label)}</text>`,
  )}
  <text x="772" y="33" text-anchor="end" font-family="${MONO}" font-size="12" font-weight="700" letter-spacing="2" fill="${C.sky}">${esc(sub)}</text>
  ${skewed(776, 20, `<rect width="6" height="20" fill="${C.cyan}"/><rect x="9" width="6" height="20" fill="${C.sky}" opacity="0.6"/>`)}`;
  return svgDoc({ width: 800, height: 56, title: `${label} — ${sub}`, defs: bgGradient(), body });
}

// ───────────────────────── divider ─────────────────────────

function divider() {
  const body = `  <rect x="0" y="7" width="800" height="2" fill="${C.cyan}" opacity="0.18"/>
  <rect x="0" y="7" width="330" height="2" fill="${C.cyan}" opacity="0.6"/>
  <rect x="470" y="7" width="330" height="2" fill="${C.cyan}" opacity="0.6"/>
  ${skewed(354, 0, `<rect width="22" height="16" fill="${C.cyan}"/><rect x="28" width="22" height="16" fill="${C.white}"/><rect x="56" width="22" height="16" fill="${C.sky}"/><rect x="84" width="22" height="16" fill="${C.violet}"/>`)}`;
  return svgDoc({ width: 800, height: 16, title: 'Divider', body });
}

// ───────────────────────── status screen ─────────────────────────

function statusCard() {
  const rows = [
    ['ROLE', 'Fullstack Developer'],
    ['INFRA', 'Self-Hosted'],
    ['FOCUS', 'Systems & DX'],
  ];
  const rowSvg = rows
    .map(([label, value], i) => {
      const y = 24 + i * 54;
      const tri = `<polygon points="34,${y + 8} 54,${y + 20} 34,${y + 32}" fill="${i === 0 ? C.cyan : C.sky}" opacity="${i === 0 ? 1 : 0.35}">${
        i === 0 ? '<animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite"/>' : ''
      }</polygon>`;
      return (
        tri +
        skewed(
          70,
          y,
          plate({ w: 150, h: 40, fill: C.cyan, shadow: C.white, shadowOpacity: 0.25 }) +
            `<text x="75" y="26" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="900" letter-spacing="3" fill="${C.void}">${label}</text>` +
            plate({ x: 150, w: 360, h: 40, fill: C.navy, stroke: C.cyan }) +
            `<text x="172" y="27" font-family="${TEXT}" font-size="21" font-weight="700" fill="${C.white}">${esc(value)}</text>`,
        )
      );
    })
    .join('\n  ');

  const cx = 690;
  const cy = 95;
  const ticks = Array.from({ length: 24 }, (_, k) => {
    const a = (k * 15 * Math.PI) / 180;
    const long = k % 6 === 0;
    const r1 = 76;
    const r2 = long ? 90 : 84;
    return `<line x1="${(cx + r1 * Math.sin(a)).toFixed(1)}" y1="${(cy - r1 * Math.cos(a)).toFixed(1)}" x2="${(cx + r2 * Math.sin(a)).toFixed(1)}" y2="${(cy - r2 * Math.cos(a)).toFixed(1)}" stroke="${long ? C.white : C.cyan}" stroke-width="${long ? 3 : 2}" opacity="${long ? 0.9 : 0.55}"/>`;
  }).join('');

  const body = `  <rect width="800" height="190" fill="url(#bg)"/>
  <polygon points="590,0 800,0 800,190 520,190" fill="${C.deep}" opacity="0.5"/>
  ${rowSvg}
  <g>
    <circle cx="${cx}" cy="${cy}" r="70" fill="${C.navy}" stroke="${C.cyan}" stroke-width="2" stroke-opacity="0.6"/>
    <circle cx="${cx}" cy="${cy}" r="58" fill="none" stroke="${C.sky}" stroke-width="2" stroke-dasharray="3 7" opacity="0.8">
      <animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="60s" repeatCount="indefinite"/>
    </circle>
    ${ticks}
    <text x="${cx}" y="${cy + 22}" text-anchor="middle" font-family="${SANS}" font-size="64" font-weight="900" fill="${C.white}">0</text>
    <text x="${cx}" y="${cy + 44}" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="700" letter-spacing="3" fill="${C.cyan}">THE FOOL</text>
  </g>
  ${frame(800, 190)}`;
  return svgDoc({
    width: 800,
    height: 190,
    title: 'Status screen',
    desc: 'Role: Fullstack Developer. Infra: Self-Hosted. Focus: Systems and DX.',
    defs: bgGradient(),
    body,
  });
}

// ───────────────────────── compendium stat bars ─────────────────────────

function statBars() {
  const stats = [
    ['KNOWLEDGE', 8],
    ['PROFICIENCY', 9],
    ['GUTS', 7],
    ['CHARM', 6],
  ];
  const rows = stats
    .map(([label, level], i) => {
      const y = 16 + i * 38;
      const segs = Array.from({ length: 10 }, (_, j) => {
        const on = j < level;
        const pulse = on && j === level - 1 ? '<animate attributeName="opacity" values="1;0.45;1" dur="2s" repeatCount="indefinite"/>' : '';
        return `<rect x="${190 + j * 40}" width="34" height="26" fill="${on ? (j % 2 ? C.sky : C.cyan) : C.deep}"${on ? '' : ` stroke="${C.cyan}" stroke-opacity="0.25"`}>${pulse}</rect>`;
      }).join('');
      return skewed(
        60,
        y,
        plate({ w: 170, h: 26, fill: C.white, shadowOpacity: 0.3 }) +
          `<text x="85" y="19" text-anchor="middle" font-family="${SANS}" font-size="13" font-weight="900" letter-spacing="2" fill="${C.void}">${label}</text>` +
          segs +
          `<text x="602" y="22" font-family="${SANS}" font-size="22" font-weight="900" fill="${C.white}">${level * 10}</text>`,
      );
    })
    .join('\n  ');
  const body = `  <rect width="800" height="172" fill="url(#bg)"/>
  ${rows}
  ${frame(800, 172, 0.25)}`;
  return svgDoc({
    width: 800,
    height: 172,
    title: 'Compendium stats',
    desc: 'Knowledge 80, Proficiency 90, Guts 70, Charm 60.',
    defs: bgGradient(),
    body,
  });
}

// ───────────────────────── request queue ─────────────────────────

function queue() {
  const items = ['Карманный секретарь', 'YouCreator', 'Home Lab (eugene-AM02)'];
  const rows = items
    .map((name, i) => {
      const y = 16 + i * 62;
      return skewed(
        56,
        y,
        plate({ w: 64, h: 46, fill: C.cyan, shadowOpacity: 0 }) +
          `<text x="32" y="32" text-anchor="middle" font-family="${SANS}" font-size="24" font-weight="900" fill="${C.void}">0${i + 1}</text>` +
          plate({ x: 64, w: 470, h: 46, fill: C.navy, stroke: C.cyan }) +
          `<text x="86" y="18" font-family="${MONO}" font-size="10" font-weight="700" letter-spacing="3" fill="${C.sky}">REQUEST</text>` +
          `<text x="86" y="38" font-family="${TEXT}" font-size="21" font-weight="800" fill="${C.white}">${esc(name)}</text>` +
          plate({ x: 550, w: 170, h: 46, fill: C.deep, stroke: C.sky, shadow: C.sky }) +
          `<circle cx="572" cy="23" r="5" fill="${C.cyan}"><animate attributeName="opacity" values="1;0.2;1" dur="2s" repeatCount="indefinite"/></circle>` +
          `<text x="586" y="28" font-family="${MONO}" font-size="13" font-weight="800" letter-spacing="1" fill="${C.white}">IN PROGRESS</text>`,
      );
    })
    .join('\n  ');
  const body = `  <rect width="800" height="206" fill="url(#bg)"/>
  <polygon points="620,0 800,0 800,206 540,206" fill="${C.deep}" opacity="0.45"/>
  ${rows}
  ${frame(800, 206, 0.25)}`;
  return svgDoc({
    width: 800,
    height: 206,
    title: 'Active queue',
    desc: items.join(', '),
    defs: bgGradient(),
    body,
  });
}

// ───────────────────────── persona fusion ─────────────────────────

function fusion() {
  const recipes = [
    ['TypeScript', 'React', 'Typed Interface', "UI that doesn't lie about its props"],
    ['NestJS', 'GraphQL + Prisma', 'Schema Reaper', 'one schema from DB to client'],
    ['Docker', 'Nginx + Linux', 'Fortress Node', 'reproducible, self-hosted, proxied'],
    ['Tailscale', 'Linux + Docker', 'Velvet Mesh', 'private network for the Home Lab'],
  ];
  const rows = recipes
    .map(([a, b, result, tagline], i) => {
      const y = 16 + i * 66;
      return skewed(
        60,
        y,
        plate({ w: 130, h: 46, fill: C.navy, stroke: C.sky, shadow: C.sky, shadowOpacity: 0.25 }) +
          `<text x="65" y="29" text-anchor="middle" font-family="${TEXT}" font-size="16" font-weight="800" fill="${C.white}">${esc(a)}</text>` +
          `<text x="147" y="32" text-anchor="middle" font-family="${SANS}" font-size="26" font-weight="900" fill="${C.cyan}">+</text>` +
          plate({ x: 164, w: 200, h: 46, fill: C.navy, stroke: C.sky, shadow: C.sky, shadowOpacity: 0.25 }) +
          `<text x="264" y="29" text-anchor="middle" font-family="${TEXT}" font-size="16" font-weight="800" fill="${C.white}">${esc(b)}</text>` +
          `<polygon points="374,15 392,15 392,8 406,23 392,38 392,31 374,31" fill="${C.cyan}"/>` +
          plate({ x: 414, w: 300, h: 46, fill: C.cyan, shadow: C.white, shadowOpacity: 0.25 }) +
          `<text x="432" y="21" font-family="${SANS}" font-size="16" font-weight="900" letter-spacing="1" fill="${C.void}">${esc(result.toUpperCase())}</text>` +
          `<text x="432" y="38" font-family="${TEXT}" font-size="12" font-weight="600" fill="${C.navy}">${esc(tagline)}</text>`,
      );
    })
    .join('\n  ');
  const body = `  <rect width="800" height="282" fill="url(#bg)"/>
  <polygon points="640,0 800,0 800,282 560,282" fill="${C.deep}" opacity="0.45"/>
  ${rows}
  ${frame(800, 282, 0.25)}`;
  return svgDoc({
    width: 800,
    height: 282,
    title: 'Persona fusion',
    desc: recipes.map(([a, b, r]) => `${a} + ${b} = ${r}`).join('. '),
    defs: bgGradient(),
    body,
  });
}

// ───────────────────────── velvet room footer ─────────────────────────

function velvetRoom() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 36 }, () => {
    const r = (rnd() * 1.4 + 0.5).toFixed(1);
    return `<circle cx="${(rnd() * 800).toFixed(0)}" cy="${(rnd() * 150).toFixed(0)}" r="${r}" fill="${rnd() > 0.5 ? C.white : C.sky}" opacity="${(rnd() * 0.5 + 0.2).toFixed(2)}"/>`;
  }).join('');
  const body = `  <rect width="800" height="150" fill="url(#bg)"/>
  ${stars}
  <g transform="translate(72 82) rotate(-24)">
    <circle r="26" fill="none" stroke="${C.cyan}" stroke-width="7"/>
    <circle r="9" fill="${C.cyan}" opacity="0.35"/>
    <rect x="26" y="-3.5" width="112" height="7" fill="${C.cyan}"/>
    <rect x="102" y="3.5" width="7" height="16" fill="${C.cyan}"/>
    <rect x="118" y="3.5" width="7" height="11" fill="${C.cyan}"/>
    <animateTransform attributeName="transform" type="rotate" values="-24 0 0;-20 0 0;-24 0 0" dur="6s" repeatCount="indefinite" additive="sum"/>
  </g>
  ${skewed(
    300,
    84,
    `<text x="5" y="5" font-family="${SANS}" font-size="52" font-weight="900" fill="${C.cyan}" textLength="420" lengthAdjust="spacingAndGlyphs">VELVET ROOM</text>` +
      `<text font-family="${SANS}" font-size="52" font-weight="900" fill="${C.white}" textLength="420" lengthAdjust="spacingAndGlyphs">VELVET ROOM</text>`,
  )}
  ${skewed(
    300,
    98,
    plate({ w: 400, h: 24, fill: C.deep, stroke: C.cyan, shadowOpacity: 0.3 }) +
      `<text x="200" y="17" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" letter-spacing="2" fill="${C.sky}">THE CONTRACT IS SIGNED // TAKE YOUR TIME</text>`,
  )}
  ${frame(800, 150)}`;
  return svgDoc({ width: 800, height: 150, title: 'Velvet Room', desc: 'The contract is signed. Take your time.', defs: bgGradient(), body });
}

// ───────────────────────── write ─────────────────────────

const files = {
  'divider.svg': divider(),
  'h-status.svg': header('01', 'STATUS SCREEN', 'PERSONA PROFILE'),
  'h-compendium.svg': header('02', 'COMPENDIUM', 'SOCIAL STATS & STACK'),
  'h-queue.svg': header('03', 'REQUESTS', 'ACTIVE QUEUE'),
  'h-fusion.svg': header('04', 'PERSONA FUSION', 'STACK RECIPES'),
  'h-telemetry.svg': header('05', 'TELEMETRY', 'LIVE LINK'),
  'h-battle.svg': header('06', 'BATTLE LOG', 'LATEST COMMIT'),
  'status.svg': statusCard(),
  'stats.svg': statBars(),
  'queue.svg': queue(),
  'fusion.svg': fusion(),
  'velvet-room.svg': velvetRoom(),
};

await mkdir(OUT, { recursive: true });
for (const [name, svg] of Object.entries(files)) {
  await writeFile(path.join(OUT, name), svg);
  console.log('write assets/ui/' + name);
}
