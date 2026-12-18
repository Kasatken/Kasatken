#!/usr/bin/env node
// sync_persona.mjs — Persona 3 Reload profile sync.
//
// Regenerates, with zero npm dependencies:
//   assets/phase.svg      day-phase pill for UTC+5 (Tashkent)
//   assets/telemetry.svg  GitHub stats via GraphQL (repos / stars / contributions / streak),
//                         with a local-git fallback if the API is unavailable
//   README.md             the block between <!-- BATTLE_LOG:START --> and <!-- BATTLE_LOG:END -->
//
// Env:  GITHUB_REPOSITORY  "owner/repo" (falls back to the git origin remote when run locally)
//       GITHUB_TOKEN       token for the GraphQL API (optional; without it the fallback is used)
// Flags: --dry-run  print what would be written, change nothing

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
const README = path.join(ROOT, 'README.md');

const TZ_OFFSET_HOURS = 5; // UTC+5, Tashkent
const BOT_NAME = 'velvet-bot';
const HERO = 'Evgenii';

const C = {
  void: '#060c18',
  navy: '#091326',
  deep: '#0d1e3b',
  cyan: '#00D2FF',
  sky: '#38BDF8',
  white: '#FFFFFF',
  violet: '#7C3AED',
};
const SANS = "'Arial Black','Impact','Segoe UI',Arial,sans-serif";
const MONO = "ui-monospace,'SF Mono',Menlo,Consolas,monospace";

// ───────────────────────────── helpers ─────────────────────────────

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch]);

const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : String(n));

function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

/** Shift a Date into UTC+5 wall-clock; read the result with the getUTC* methods. */
const toLocal = (date) => new Date(date.getTime() + TZ_OFFSET_HOURS * 3600 * 1000);
const isoDay = (date) => toLocal(date).toISOString().slice(0, 10);

function resolveOwner() {
  const repo = process.env.GITHUB_REPOSITORY;
  if (repo && repo.includes('/')) return repo.split('/')[0];
  const m = git(['remote', 'get-url', 'origin']).match(/github\.com[:/]([^/]+)\/[^/]+?(?:\.git)?$/);
  if (m) return m[1];
  throw new Error('Cannot determine owner: set GITHUB_REPOSITORY=owner/repo');
}

// ───────────────────────────── phase ─────────────────────────────

export function phaseFor(date = new Date()) {
  const hour = toLocal(date).getUTCHours();
  if (hour < 6) return { name: 'DARK HOUR', color: C.violet, ink: C.white };
  if (hour < 18) return { name: 'DAYTIME', color: C.cyan, ink: C.void };
  return { name: 'EVENING', color: C.sky, ink: C.void };
}

export function phaseSvg(phase) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="250" height="44" viewBox="0 0 250 44" role="img" aria-label="Phase: ${esc(phase.name)} (UTC+5)">
  <title>PHASE // ${esc(phase.name)} · UTC+5</title>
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

// ───────────────────────────── telemetry ─────────────────────────────

const GQL_QUERY = `query($login: String!, $after: String) {
  user(login: $login) {
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100, after: $after) {
      totalCount
      nodes { stargazerCount }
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
  for (let page = 0; page < 20; page++) {
    const user = await gql(token, { login: owner, after });
    repos = user.repositories.totalCount;
    stars += user.repositories.nodes.reduce((sum, r) => sum + (r?.stargazerCount ?? 0), 0);
    calendar ??= user.contributionsCollection.contributionCalendar;
    if (!user.repositories.pageInfo.hasNextPage) break;
    after = user.repositories.pageInfo.endCursor;
  }
  const days = calendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));
  days.sort((a, b) => (a.date < b.date ? -1 : 1));
  return {
    mode: 'live',
    repos,
    stars,
    contrib: calendar.totalContributions,
    contribLabel: 'CONTRIBUTIONS / 1Y',
    streak: currentStreak(days),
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
  };
}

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
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.void}"/>
      <stop offset="0.6" stop-color="${C.navy}"/>
      <stop offset="1" stop-color="${C.deep}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="176" fill="url(#bg)"/>
  <polygon points="560,0 800,0 800,176 470,176" fill="${C.deep}" opacity="0.6"/>
  <g transform="translate(36 22) skewX(-12)">
    <rect x="4" y="4" width="300" height="24" fill="${headFill}" opacity="0.35"/>
    <rect width="300" height="24" fill="${headFill}"/>
    <text x="150" y="17" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="800" letter-spacing="2" fill="${headInk}">${headText}</text>
  </g>
  <text x="764" y="40" text-anchor="end" font-family="${MONO}" font-size="12" font-weight="700" letter-spacing="1" fill="${C.sky}">SYNC ${esc(dateISO)} · UTC+5</text>
${tileSvg}
  <text x="36" y="167" font-family="${MONO}" font-size="11" letter-spacing="1" fill="${live ? C.sky : C.violet}">${footText}</text>
  <rect x="1" y="1" width="798" height="174" fill="none" stroke="${C.cyan}" stroke-opacity="0.35" stroke-width="2"/>
</svg>
`;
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

  // 1. phase
  const phase = phaseFor(now);
  console.log(`phase: ${phase.name} (UTC+${TZ_OFFSET_HOURS})`);
  await write(path.join(ASSETS, 'phase.svg'), phaseSvg(phase), dryRun);

  // 2. telemetry (never fails the workflow)
  let stats;
  try {
    if (!token) throw new Error('GITHUB_TOKEN is not set');
    stats = await fetchLiveStats(owner, token);
    console.log('telemetry: live', stats);
  } catch (err) {
    console.warn(`telemetry: API unavailable (${err.message}) — writing fallback`);
    stats = fetchLocalStats(now);
  }
  stats.owner = owner;
  await write(path.join(ASSETS, 'telemetry.svg'), telemetrySvg(stats, isoDay(now)), dryRun);

  // 3. battle log
  await updateReadme(battleLogLine(lastHumanCommit(), isoDay(now)), dryRun);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
