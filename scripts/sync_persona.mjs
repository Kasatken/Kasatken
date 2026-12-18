#!/usr/bin/env node
// sync_persona.mjs — Persona 3 Reload profile sync.
//
// Regenerates, with zero npm dependencies:
//   assets/phase.svg      day-phase pill for UTC+3
//   assets/calendar.svg   P3R-style date strip: weekday, date and moon phase (UTC+3)
//   assets/telemetry.svg  GitHub stats via GraphQL (repos / stars / contributions / streak)
//   assets/activity.svg   contribution heatmap, last 38 weeks
//   assets/languages.svg  top languages by code size across public repos
//   README.md             the block between <!-- BATTLE_LOG:START --> and <!-- BATTLE_LOG:END -->
//
// If the GraphQL API is unavailable, telemetry and activity fall back to local git history and
// languages keeps its previous file. The script never fails the workflow because of the API.
//
// Env:  GITHUB_REPOSITORY  "owner/repo" (falls back to the git origin remote when run locally)
//       GITHUB_TOKEN       token for the GraphQL API (optional; without it the fallback is used)
// Flags: --dry-run  print what would be written, change nothing

import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { C, SANS, MONO, esc, fmt, skewed, plate, svgDoc, bgGradient, frame } from './lib/p3r.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
const README = path.join(ROOT, 'README.md');

const TZ_OFFSET_HOURS = 3; // UTC+3
const TZ_LABEL = `UTC+${TZ_OFFSET_HOURS}`;
const BOT_NAME = 'velvet-bot';
const HERO = 'Evgenii';
const HEATMAP_WEEKS = 38;

// ───────────────────────────── helpers ─────────────────────────────

function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

/** Shift a Date into UTC+3 wall-clock; read the result with the getUTC* methods. */
const toLocal = (date) => new Date(date.getTime() + TZ_OFFSET_HOURS * 3600 * 1000);
const isoDay = (date) => toLocal(date).toISOString().slice(0, 10);

function resolveOwner() {
  const repo = process.env.GITHUB_REPOSITORY;
  if (repo && repo.includes('/')) return repo.split('/')[0];
  const m = git(['remote', 'get-url', 'origin']).match(/github\.com[:/]([^/]+)\/[^/]+?(?:\.git)?$/);
  if (m) return m[1];
  throw new Error('Cannot determine owner: set GITHUB_REPOSITORY=owner/repo');
}

const exists = (file) => access(file).then(() => true, () => false);

// ───────────────────────────── phase ─────────────────────────────

export function phaseFor(date = new Date()) {
  const hour = toLocal(date).getUTCHours();
  if (hour < 6) return { name: 'DARK HOUR', color: C.violet, ink: C.white };
  if (hour < 18) return { name: 'DAYTIME', color: C.cyan, ink: C.void };
  return { name: 'EVENING', color: C.sky, ink: C.void };
}

export function phaseSvg(phase) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="250" height="44" viewBox="0 0 250 44" role="img" aria-label="Phase: ${esc(phase.name)} (${TZ_LABEL})">
  <title>PHASE // ${esc(phase.name)} · ${TZ_LABEL}</title>
  <rect width="250" height="44" fill="${C.void}"/>
  <g transform="translate(14 6) skewX(-12)">
    <rect x="4" y="4" width="212" height="30" fill="${phase.color}" opacity="0.35"/>
    <rect width="66" height="30" fill="${C.deep}" stroke="${phase.color}" stroke-width="2"/>
    <text x="33" y="20" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" letter-spacing="2" fill="${phase.color}">PHASE</text>
    <rect x="66" width="146" height="30" fill="${phase.color}"/>
    <text x="139" y="21" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="900" letter-spacing="1" fill="${phase.ink}">${esc(phase.name)}</text>
  </g>
</svg>
`;
}

// ───────────────────────────── calendar + moon ─────────────────────────────

const SYNODIC_MONTH = 29.530588853;
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MOON_NAMES = [
  'NEW MOON',
  'WAXING CRESCENT',
  'FIRST QUARTER',
  'WAXING GIBBOUS',
  'FULL MOON',
  'WANING GIBBOUS',
  'LAST QUARTER',
  'WANING CRESCENT',
];

/** Moon age as a fraction of the synodic month: 0 = new, 0.5 = full. */
export function moonPhase(date) {
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000;
  return (((days / SYNODIC_MONTH) % 1) + 1) % 1;
}

export const moonName = (p) => MOON_NAMES[Math.floor(p * 8 + 0.5) % 8];

/** SVG path of the lit part of the moon disc (empty string for a new moon). */
export function moonLitPath(cx, cy, r, p) {
  const k = Math.cos(2 * Math.PI * p); // 1 new … -1 full
  const illum = (1 - k) / 2;
  if (illum < 0.02) return '';
  if (illum > 0.98) return `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} Z`;
  const waxing = p < 0.5;
  const outer = waxing ? 1 : 0;
  const term = waxing ? (k > 0 ? 0 : 1) : k > 0 ? 1 : 0;
  const rx = (Math.abs(k) * r).toFixed(2);
  return `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${outer} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${term} ${cx} ${cy - r} Z`;
}

export function calendarSvg(date = new Date()) {
  const local = toLocal(date);
  const day = WEEKDAYS[local.getUTCDay()];
  const md = `${String(local.getUTCMonth() + 1).padStart(2, '0')}/${String(local.getUTCDate()).padStart(2, '0')}`;
  const p = moonPhase(date);
  const name = moonName(p);
  const full = name === 'FULL MOON';
  const moonFill = full ? C.violet : C.deep;
  const ink = full ? C.white : C.sky;
  const lit = moonLitPath(0, 0, 10, p);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="372" height="44" viewBox="0 0 372 44" role="img" aria-label="${esc(`${day} ${md}, ${name}`)}">
  <title>${esc(`${day} ${md} (${TZ_LABEL}) // ${name}`)}</title>
  <rect width="372" height="44" fill="${C.void}"/>
  ${skewed(
    14,
    6,
    plate({ w: 64, h: 30, fill: C.deep, stroke: C.cyan, shadowOpacity: 0 }) +
      `<text x="32" y="21" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="800" letter-spacing="2" fill="${C.cyan}">${day}</text>` +
      plate({ x: 64, w: 112, h: 30, fill: C.cyan, shadow: C.cyan, shadowOpacity: 0 }) +
      `<text x="120" y="23" text-anchor="middle" font-family="${SANS}" font-size="22" font-weight="900" fill="${C.void}">${md}</text>` +
      plate({ x: 176, w: 172, h: 30, fill: moonFill, stroke: full ? C.white : C.sky, shadow: full ? C.violet : C.sky }) +
      `<g transform="translate(196 15) skewX(12)"><circle r="10" fill="${C.void}" stroke="${ink}" stroke-width="1.5"/>${lit ? `<path d="${lit}" fill="${full ? C.white : C.cyan}"/>` : ''}</g>` +
      `<text x="214" y="19" font-family="${MONO}" font-size="${name.length > 13 ? 10.5 : 11.5}" font-weight="800" letter-spacing="1" fill="${full ? C.white : C.sky}">${name}</text>`,
  )}
</svg>
`;
}

// ───────────────────────────── GitHub stats ─────────────────────────────

const GQL_QUERY = `query($login: String!, $after: String) {
  user(login: $login) {
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100, after: $after) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 6, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
      }
      pageInfo { hasNextPage endCursor }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

async function graphql(token, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'persona-sync',
    },
    body: JSON.stringify({ query: GQL_QUERY, variables }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(`GraphQL: ${json.errors.map((e) => e.message).join('; ')}`);
  if (!json.data?.user) throw new Error('GraphQL: user not found');
  return json.data.user;
}

/** Consecutive days with activity, counted back from the newest day.
 *  An empty newest day does not break the streak yet (the day is still in progress). */
export function currentStreak(days) {
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let streak = 0;
  for (; i >= 0 && days[i].count > 0; i--) streak++;
  return streak;
}

export async function fetchLiveStats(owner, token, gql = graphql) {
  let stars = 0;
  let repos = 0;
  let after = null;
  let calendar = null;
  const langSize = new Map();
  for (let page = 0; page < 20; page++) {
    const user = await gql(token, { login: owner, after });
    repos = user.repositories.totalCount;
    for (const repo of user.repositories.nodes) {
      stars += repo?.stargazerCount ?? 0;
      for (const edge of repo?.languages?.edges ?? []) {
        langSize.set(edge.node.name, (langSize.get(edge.node.name) ?? 0) + edge.size);
      }
    }
    calendar ??= user.contributionsCollection.contributionCalendar;
    if (!user.repositories.pageInfo.hasNextPage) break;
    after = user.repositories.pageInfo.endCursor;
  }
  const days = calendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));
  days.sort((a, b) => (a.date < b.date ? -1 : 1));
  const languages = [...langSize].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size);
  return {
    mode: 'live',
    repos,
    stars,
    contrib: calendar.totalContributions,
    contribLabel: 'CONTRIBUTIONS / 1Y',
    streak: currentStreak(days),
    days,
    languages,
  };
}

/** Fallback built from the local git history only. */
export function fetchLocalStats(now = new Date()) {
  const commits = Number.parseInt(git(['rev-list', '--count', 'HEAD']), 10);
  const perDay = new Map();
  for (const day of git(['log', '--format=%as']).split('\n').filter(Boolean)) {
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  const days = [];
  for (let back = 364; back >= 0; back--) {
    const day = isoDay(new Date(now.getTime() - back * 86_400_000));
    days.push({ date: day, count: perDay.get(day) ?? 0 });
  }
  return {
    mode: 'fallback',
    repos: '—',
    stars: '—',
    contrib: Number.isFinite(commits) ? commits : '—',
    contribLabel: 'LOCAL COMMITS',
    streak: currentStreak(days),
    days,
    languages: null,
  };
}

// ───────────────────────────── telemetry ─────────────────────────────

export function telemetrySvg(stats, dateISO) {
  const live = stats.mode === 'live';
  const tiles = [
    ['PUBLIC REPOS', stats.repos],
    ['STARS EARNED', stats.stars],
    [stats.contribLabel, stats.contrib],
    ['STREAK / DAYS', stats.streak],
  ];
  const tileSvg = tiles
    .map(([label, value], i) => {
      const x = 36 + i * 184;
      return `  <g transform="translate(${x} 66) skewX(-12)">
    <rect x="4" y="4" width="170" height="78" fill="${C.cyan}" opacity="0.3"/>
    <rect width="170" height="78" fill="${C.navy}" stroke="${C.cyan}" stroke-width="2"/>
    <rect width="6" height="78" fill="${i % 2 ? C.sky : C.cyan}"/>
    <text x="18" y="24" font-family="${MONO}" font-size="10" font-weight="700" letter-spacing="1" fill="${C.sky}">${esc(label)}</text>
    <text x="18" y="62" font-family="${SANS}" font-size="34" font-weight="900" fill="${C.white}">${esc(fmt(value))}</text>
  </g>`;
    })
    .join('\n');

  const headFill = live ? C.cyan : C.violet;
  const headInk = live ? C.void : C.white;
  const headText = live ? 'TELEMETRY // LIVE LINK' : 'TELEMETRY // SIGNAL LOST';
  const footText = live
    ? `SOURCE: GITHUB GRAPHQL API  ·  USER: ${esc(stats.owner ?? '')}`
    : 'SOURCE: LOCAL GIT (FALLBACK)  ·  API UNAVAILABLE';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="176" viewBox="0 0 800 176" role="img" aria-label="GitHub telemetry">
  <title>${headText}</title>
  <defs>${bgGradient()}</defs>
  <rect width="800" height="176" fill="url(#bg)"/>
  <polygon points="560,0 800,0 800,176 470,176" fill="${C.deep}" opacity="0.6"/>
  <g transform="translate(36 22) skewX(-12)">
    <rect x="4" y="4" width="300" height="24" fill="${headFill}" opacity="0.35"/>
    <rect width="300" height="24" fill="${headFill}"/>
    <text x="150" y="17" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="800" letter-spacing="2" fill="${headInk}">${headText}</text>
  </g>
  <text x="764" y="40" text-anchor="end" font-family="${MONO}" font-size="12" font-weight="700" letter-spacing="1" fill="${C.sky}">SYNC ${esc(dateISO)} · ${TZ_LABEL}</text>
${tileSvg}
  <text x="36" y="167" font-family="${MONO}" font-size="11" letter-spacing="1" fill="${live ? C.sky : C.violet}">${footText}</text>
  ${frame(800, 176)}
</svg>
`;
}

// ───────────────────────────── activity heatmap ─────────────────────────────

const HEAT = [C.deep, '#11466f', '#1a79b5', C.sky, C.cyan];

export function heatLevel(count, max) {
  if (count <= 0 || max <= 0) return 0;
  const r = count / max;
  return r <= 0.25 ? 1 : r <= 0.5 ? 2 : r <= 0.75 ? 3 : 4;
}

export function activitySvg(stats) {
  const live = stats.mode === 'live';
  const recent = stats.days.slice(-HEATMAP_WEEKS * 7);
  const max = Math.max(0, ...recent.map((d) => d.count));
  const total = recent.reduce((sum, d) => sum + d.count, 0);
  const pad = new Date(`${recent[0].date}T00:00:00Z`).getUTCDay(); // Sunday-first columns
  const cells = recent
    .map((d, i) => {
      const col = Math.floor((i + pad) / 7);
      const row = (i + pad) % 7;
      const level = heatLevel(d.count, max);
      return `<rect x="${col * 18}" y="${row * 18}" width="15" height="15" fill="${HEAT[level]}"${level === 0 ? ` stroke="${C.cyan}" stroke-opacity="0.15"` : ''}><title>${d.date}: ${d.count}</title></rect>`;
    })
    .join('');
  const legend = HEAT.map((c, i) => `<rect x="${i * 18}" width="14" height="14" fill="${c}"${i === 0 ? ` stroke="${C.cyan}" stroke-opacity="0.25"` : ''}/>`).join('');
  const head = live ? 'ACTIVITY // LAST 38 WEEKS' : 'ACTIVITY // LOCAL GIT';
  const body = `  <rect width="800" height="214" fill="url(#bg)"/>
  <polygon points="600,0 800,0 800,214 520,214" fill="${C.deep}" opacity="0.5"/>
  ${skewed(
    36,
    22,
    plate({ w: 300, h: 24, fill: live ? C.cyan : C.violet }) +
      `<text x="150" y="17" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="800" letter-spacing="2" fill="${live ? C.void : C.white}">${head}</text>`,
  )}
  <text x="764" y="40" text-anchor="end" font-family="${MONO}" font-size="12" font-weight="700" letter-spacing="1" fill="${C.sky}">${esc(fmt(total))} ${live ? 'CONTRIBUTIONS' : 'COMMITS'}</text>
  ${skewed(48, 64, cells)}
  <g transform="translate(560 198)" font-family="${MONO}" font-size="10" font-weight="700" letter-spacing="1" fill="${C.sky}">
    <text x="0" y="11" text-anchor="end" dx="-8">LESS</text>${legend}<text x="98" y="11">MORE</text>
  </g>`;
  return svgDoc({
    width: 800,
    height: 214,
    title: `${head}: ${total}`,
    desc: 'Contribution heatmap',
    defs: bgGradient(),
    body: `${body}\n  ${frame(800, 214)}`,
  });
}

// ───────────────────────────── languages ─────────────────────────────

const LANG_COLORS = [C.cyan, C.sky, C.white, C.violet, '#1a79b5'];

export function languagesSvg(languages) {
  const top = (languages ?? []).slice(0, 5);
  const total = (languages ?? []).reduce((s, l) => s + l.size, 0);
  let rows;
  if (!top.length || !total) {
    rows = `<text x="48" y="100" font-family="${MONO}" font-size="14" font-weight="700" letter-spacing="2" fill="${C.sky}">NO CODE DATA YET // WAITING FOR SYNC</text>`;
  } else {
    rows = top
      .map((l, i) => {
        const pct = (l.size / total) * 100;
        const y = 62 + i * 30;
        const color = LANG_COLORS[i % LANG_COLORS.length];
        const barW = Math.max(6, Math.round((pct / 100) * 430));
        return skewed(
          48,
          y,
          plate({ w: 150, h: 22, fill: C.navy, stroke: color, shadow: color, shadowOpacity: 0.25 }) +
            `<text x="12" y="16" font-family="${MONO}" font-size="12" font-weight="800" letter-spacing="1" fill="${C.white}">${esc(l.name.toUpperCase().slice(0, 14))}</text>` +
            `<rect x="162" width="430" height="22" fill="${C.deep}" stroke="${C.cyan}" stroke-opacity="0.2"/>` +
            `<rect x="162" width="${barW}" height="22" fill="${color}"/>` +
            `<text x="606" y="18" font-family="${SANS}" font-size="16" font-weight="900" fill="${C.white}">${pct.toFixed(1)}%</text>`,
        );
      })
      .join('\n  ');
  }
  const body = `  <rect width="800" height="220" fill="url(#bg)"/>
  <polygon points="620,0 800,0 800,220 540,220" fill="${C.deep}" opacity="0.5"/>
  ${skewed(
    36,
    22,
    plate({ w: 300, h: 24, fill: C.cyan }) +
      `<text x="150" y="17" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="800" letter-spacing="2" fill="${C.void}">SOCIAL LINK // LANGUAGES</text>`,
  )}
  <text x="764" y="40" text-anchor="end" font-family="${MONO}" font-size="12" font-weight="700" letter-spacing="1" fill="${C.sky}">BY CODE SIZE · PUBLIC REPOS</text>
  ${rows}
  ${frame(800, 220)}`;
  return svgDoc({
    width: 800,
    height: 220,
    title: 'Top languages',
    desc: top.map((l) => `${l.name} ${((l.size / total) * 100).toFixed(1)}%`).join(', '),
    defs: bgGradient(),
    body,
  });
}

// ───────────────────────────── battle log ─────────────────────────────

function lastHumanCommit() {
  const rows = git(['log', '-n', '50', '--format=%h|%cs|%an']).split('\n').filter(Boolean);
  const parsed = rows.map((r) => r.split('|'));
  return parsed.find(([, , author]) => author !== BOT_NAME) ?? parsed[0] ?? null;
}

export function battleLogLine(commit, fallbackDate) {
  if (!commit) return `> **${HERO}** used \`[git push]\` — 0 critical hits taken · ${fallbackDate}`;
  const [hash, date] = commit;
  return `> **${HERO}** used \`[git push]\` — 0 critical hits taken · \`${hash}\` · ${date}`;
}

async function updateReadme(line, dryRun) {
  let src;
  try {
    src = await readFile(README, 'utf8');
  } catch {
    console.warn('README.md not found — battle log skipped');
    return;
  }
  const re = /(<!-- BATTLE_LOG:START -->)[\s\S]*?(<!-- BATTLE_LOG:END -->)/;
  if (!re.test(src)) {
    console.warn('BATTLE_LOG markers not found in README.md — battle log skipped');
    return;
  }
  const next = src.replace(re, (_, start, end) => `${start}\n${line}\n${end}`);
  if (!dryRun && next !== src) await writeFile(README, next);
  console.log('battle log:', line);
}

// ───────────────────────────── main ─────────────────────────────

async function write(file, content, dryRun) {
  console.log(`${dryRun ? '[dry-run] would write' : 'write'} ${path.relative(ROOT, file)} (${content.length} bytes)`);
  if (dryRun) return;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

export async function main(argv = process.argv.slice(2)) {
  const dryRun = argv.includes('--dry-run');
  const now = new Date();
  const owner = resolveOwner();
  const token = process.env.GITHUB_TOKEN;

  // 1. phase + calendar
  const phase = phaseFor(now);
  console.log(`phase: ${phase.name} (UTC+${TZ_OFFSET_HOURS}), moon: ${moonName(moonPhase(now))}`);
  await write(path.join(ASSETS, 'phase.svg'), phaseSvg(phase), dryRun);
  await write(path.join(ASSETS, 'calendar.svg'), calendarSvg(now), dryRun);

  // 2. GitHub stats (never fails the workflow)
  let stats;
  try {
    if (!token) throw new Error('GITHUB_TOKEN is not set');
    stats = await fetchLiveStats(owner, token);
    console.log('telemetry: live', { ...stats, days: `${stats.days.length} days`, languages: `${stats.languages.length} languages` });
  } catch (err) {
    console.warn(`telemetry: API unavailable (${err.message}) — writing fallback`);
    stats = fetchLocalStats(now);
  }
  stats.owner = owner;
  await write(path.join(ASSETS, 'telemetry.svg'), telemetrySvg(stats, isoDay(now)), dryRun);
  await write(path.join(ASSETS, 'activity.svg'), activitySvg(stats), dryRun);

  const langFile = path.join(ASSETS, 'languages.svg');
  if (stats.languages || !(await exists(langFile))) {
    await write(langFile, languagesSvg(stats.languages), dryRun);
  } else {
    console.log('languages: API unavailable — keeping previous assets/languages.svg');
  }

  // 3. battle log
  await updateReadme(battleLogLine(lastHumanCommit(), isoDay(now)), dryRun);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
