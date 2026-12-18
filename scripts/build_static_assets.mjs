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
    <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-family="${SANS}" font-size="44" font-weight="900" fill="${C.white}">+3</text>
    <text x="${cx}" y="${cy - 14}" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" letter-spacing="4" fill="${C.cyan}">UTC</text>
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

// ───────────────────────── social links ─────────────────────────

export const SOCIAL_LINKS = [
  {
    file: 'link-telegram.svg',
    name: 'Telegram',
    url: 'https://t.me/EvgeniyKasatkin',
    shown: '@EvgeniyKasatkin · t.me/EvgeniyKasatkin',
    rank: 'MAX',
    text: 'Главный канал связи. Пиши по работе, проектам и сотрудничеству.',
  },
  {
    file: 'link-pocket-secretary.svg',
    name: 'Карманный секретарь',
    url: 'https://pocketsecret-demo.vercel.app/app',
    shown: 'pocketsecret-demo.vercel.app/app',
    rank: 8,
    text: 'ИИ-планировщик с геймификацией. «Планируем человека, а не задачи». Победитель Demo Day Junior, финалист ASI.',
  },
  {
    file: 'link-geexxy.svg',
    name: 'GEEXXY',
    url: 'https://geexxy-site-kappa.vercel.app',
    shown: 'geexxy-site-kappa.vercel.app',
    rank: 5,
    text: 'Агентство, которое мы собрали с друзьями: сайты, боты, ИИ-агенты для бизнеса. Сайт агентства делал я.',
  },
  {
    file: 'link-graphway.svg',
    name: 'Graphway',
    url: 'https://graphway-game.ru',
    shown: 'graphway-game.ru',
    rank: 4,
    text: 'Образовательная игра для изучения математики.',
  },
  {
    file: 'link-github.svg',
    name: 'GitHub',
    url: 'https://github.com/Kasatken',
    shown: 'github.com/Kasatken',
    rank: 6,
    text: 'Пет-проекты. Почти всё закрыто, открыт MusicDownloader: загрузчик музыки и видео на Node.js с поддержкой Rutube.',
  },
  {
    file: 'link-youcreator.svg',
    name: 'YouCreator',
    url: 'https://edu.youcreator.ru',
    shown: 'edu.youcreator.ru',
    rank: 'MAX',
    done: true,
    text: 'Платформа с ИИ-агентами. Fullstack-разработчик с января 2024 по июль 2026.',
  },
];

function wrap(text, max) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && (line + ' ' + word).length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? line + ' ' + word : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function socialLink({ name, shown, rank, text, done }) {
  const max = rank === 'MAX';
  const level = max ? 10 : rank;
  const pips = Array.from({ length: 10 }, (_, i) => {
    const on = i < level;
    return `<rect x="${556 + i * 13}" y="16" width="9" height="14" fill="${on ? (max ? C.white : C.cyan) : C.deep}"${on ? '' : ` stroke="${C.cyan}" stroke-opacity="0.3"`}/>`;
  }).join('');
  const lines = wrap(text, 76)
    .map((l, i) => `<text x="138" y="${70 + i * 18}" font-family="${TEXT}" font-size="13" font-weight="500" fill="${C.white}" fill-opacity="0.88">${esc(l)}</text>`)
    .join('');
  const tag = done
    ? plate({ x: 360, y: 14, w: 124, h: 20, fill: C.violet, shadow: C.violet, shadowOpacity: 0.4 }) +
      `<text x="422" y="28" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="800" letter-spacing="2" fill="${C.white}">ARC COMPLETE</text>`
    : '';
  const body = `  <rect width="800" height="124" fill="url(#bg)"/>
  ${skewed(
    48,
    12,
    plate({ w: 110, h: 96, fill: max ? C.white : C.cyan, shadow: C.cyan, shadowOpacity: 0.4 }) +
      `<text x="55" y="28" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="800" letter-spacing="3" fill="${C.void}">RANK</text>` +
      `<text x="55" y="72" text-anchor="middle" font-family="${SANS}" font-size="${max ? 30 : 44}" font-weight="900" fill="${C.void}">${rank}</text>` +
      plate({ x: 110, w: 600, h: 96, fill: C.navy, stroke: C.cyan }) +
      `<text x="138" y="32" font-family="${SANS}" font-size="20" font-weight="900" fill="${C.white}">${esc(name)}</text>` +
      `<text x="138" y="50" font-family="${MONO}" font-size="12" font-weight="700" fill="${C.sky}">${esc(shown)}</text>` +
      pips +
      tag +
      lines,
  )}
  ${frame(800, 124, 0.25)}`;
  return svgDoc({
    width: 800,
    height: 124,
    title: `${name} — rank ${rank}`,
    desc: `${name}, ${shown}. ${text}`,
    defs: bgGradient(),
    body,
  });
}

// ───────────────────────── velvet room footer (stars only) ─────────────────────────

function velvetRoom() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 46 }, () => {
    const r = (rnd() * 1.4 + 0.5).toFixed(1);
    return `<circle cx="${(rnd() * 800).toFixed(0)}" cy="${(rnd() * 120).toFixed(0)}" r="${r}" fill="${rnd() > 0.5 ? C.white : C.sky}" opacity="${(rnd() * 0.5 + 0.2).toFixed(2)}"/>`;
  }).join('');
  const body = `  <rect width="800" height="120" fill="url(#bg)"/>
  ${stars}
  ${skewed(
    400 + 26,
    76,
    `<text x="5" y="5" text-anchor="middle" font-family="${SANS}" font-size="40" font-weight="900" fill="${C.cyan}" textLength="400" lengthAdjust="spacingAndGlyphs">TAKE YOUR TIME</text>` +
      `<text text-anchor="middle" font-family="${SANS}" font-size="40" font-weight="900" fill="${C.white}" textLength="400" lengthAdjust="spacingAndGlyphs">TAKE YOUR TIME</text>`,
  )}
  ${frame(800, 120)}`;
  return svgDoc({ width: 800, height: 120, title: 'Take your time', defs: bgGradient(), body });
}

// ───────────────────────── write ─────────────────────────

const files = {
  'divider.svg': divider(),
  'h-status.svg': header('01', 'STATUS SCREEN', 'PERSONA PROFILE'),
  'h-compendium.svg': header('02', 'COMPENDIUM', 'SOCIAL STATS & STACK'),
  'h-queue.svg': header('03', 'REQUESTS', 'ACTIVE QUEUE'),
  'h-social.svg': header('04', 'SOCIAL LINKS', 'BONDS & CONTACTS'),
  'h-telemetry.svg': header('05', 'TELEMETRY', 'LIVE LINK'),
  'h-battle.svg': header('06', 'BATTLE LOG', 'LATEST COMMIT'),
  'status.svg': statusCard(),
  'stats.svg': statBars(),
  'queue.svg': queue(),
  ...Object.fromEntries(SOCIAL_LINKS.map((l) => [l.file, socialLink(l)])),
  'velvet-room.svg': velvetRoom(),
};

await mkdir(OUT, { recursive: true });
for (const [name, svg] of Object.entries(files)) {
  await writeFile(path.join(OUT, name), svg);
  console.log('write assets/ui/' + name);
}
