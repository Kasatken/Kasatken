#!/usr/bin/env node
// Builds the profile: reads public repositories, redraws every slab, rewrites the README block.
//
//   node scripts/build.mjs             fetch fresh data, then render
//   node scripts/build.mjs --offline   render from data/profile.json
//
// Data comes from GraphQL when GITHUB_TOKEN is set and from the public REST API otherwise.
// If neither answers, the last good data/profile.json is used, so the page never goes blank.

import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cfg from '../profile.config.mjs';
import * as draw from './slabs.mjs';
import { esc } from './lib/draw.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data', 'profile.json');
const OUT = path.join(ROOT, 'assets');
const README = path.join(ROOT, 'README.md');
const COMMITS = 5;

// ───────────────────────────── data ─────────────────────────────

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'User-Agent': 'profile-build', Accept: 'application/vnd.github+json', ...options.headers },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`${new URL(url).pathname}: HTTP ${res.status}`);
  return res.json();
}

const QUERY = `query($login: String!) {
  user(login: $login) {
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 50, orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes {
        name description url homepageUrl createdAt isArchived
        defaultBranchRef { target { ... on Commit { messageHeadline committedDate } } }
      }
    }
  }
}`;

async function fromGraphql(token) {
  const { data, errors } = await api('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: QUERY, variables: { login: cfg.user } }),
  });
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '));
  return data.user.repositories.nodes.map((r) => ({
    name: r.name,
    description: r.description ?? '',
    url: r.homepageUrl || r.url,
    created: r.createdAt,
    archived: r.isArchived,
    commit: r.defaultBranchRef && { message: r.defaultBranchRef.target.messageHeadline, date: r.defaultBranchRef.target.committedDate },
  }));
}

async function fromRest() {
  const repos = await api(`https://api.github.com/users/${cfg.user}/repos?per_page=50&sort=pushed`);
  return Promise.all(
    repos
      .filter((r) => !r.fork)
      .map(async (r) => {
        // 409 means an empty repository. Any other failure would silently drop a project, so let it throw.
        const last = await api(`https://api.github.com/repos/${r.full_name}/commits?per_page=1`).catch((err) => {
          if (err.message.endsWith('HTTP 409')) return [];
          throw err;
        });
        return {
          name: r.name,
          description: r.description ?? '',
          url: r.homepage || r.html_url,
          created: r.created_at,
          archived: r.archived,
          commit: last[0] && { message: last[0].commit.message.split('\n')[0], date: last[0].commit.committer.date },
        };
      }),
  );
}

/** Keeps only what is drawn, so the file changes when the page does and at no other time. */
function digest(repos) {
  const visible = repos.filter((r) => !r.archived && !cfg.hidden.includes(r.name));
  const titles = new Map(cfg.projects.map((p) => [p.repo, [p.title].flat().join(' ')]));
  return {
    commits: visible
      .filter((r) => r.commit)
      .sort((a, b) => b.commit.date.localeCompare(a.commit.date))
      .slice(0, COMMITS)
      .map((r) => ({ name: titles.get(r.name) ?? r.name, message: r.commit.message, date: r.commit.date })),
    fresh: visible
      .filter((r) => !titles.has(r.name) && r.description.trim())
      .sort((a, b) => b.created.localeCompare(a.created))
      .map((r) => ({ title: r.name, text: r.description.trim(), url: r.url })),
  };
}

async function load() {
  const saved = await readFile(DATA, 'utf8').then(JSON.parse, () => null);
  if (process.argv.includes('--offline') && saved) return saved;
  const token = process.env.GITHUB_TOKEN;
  for (const [label, source] of [['GraphQL', token && (() => fromGraphql(token))], ['REST', fromRest]]) {
    if (!source) continue;
    try {
      const data = digest(await source());
      if (!data.commits.length) throw new Error('no repositories returned');
      console.log(`${label}: ${data.commits.length} commits, ${data.fresh.length} new repositories`);
      return data;
    } catch (err) {
      console.log(`::warning::${label} is unavailable (${err.message})`);
    }
  }
  if (!saved) throw new Error('No data source answered and data/profile.json does not exist yet');
  console.log('Using the last saved data');
  return saved;
}

// ───────────────────────────── page ─────────────────────────────

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Every slab in page order. `tone` is what the previous slab paints its closing wedge with. */
function page(data) {
  const cycle = ['foam', 'azure', 'cyan', 'deep'];
  const list = [
    ...cfg.projects.map((p) => ({ file: slug(p.repo), tone: p.tone, url: p.url, alt: `${[p.title].flat().join(' ')}. ${p.text}`, render: (...a) => draw.project(p, ...a) })),
    ...data.fresh.map((r, i) => {
      const item = { ...r, tone: cycle[i % cycle.length] };
      return { file: `new-${slug(r.title) || i}`, tone: item.tone, url: r.url, alt: `${r.title}. ${r.text}`, render: (...a) => draw.strip(item, ...a) };
    }),
    ...cfg.work.map((w) => ({ file: slug(w.title), tone: w.tone, url: w.url, alt: `${w.title}. ${w.text}`, render: (...a) => draw.strip(w, ...a) })),
    { file: 'commits', tone: 'foam', url: `https://github.com/${cfg.user}?tab=repositories`, alt: `Свежие коммиты. ${data.commits.map((c) => `${c.name}: ${c.message}`).join('. ')}`, render: (...a) => draw.commits(data.commits, ...a) },
    { file: 'stack', tone: 'azure', url: `https://github.com/${cfg.user}?tab=repositories`, alt: `Стек: ${cfg.stack.flat().join(', ')}`, render: (...a) => draw.stack(cfg.stack, ...a) },
    { file: 'contact', tone: 'red', url: cfg.contact.url, alt: `${cfg.contact.title}. ${cfg.contact.text}`, render: (...a) => draw.contact(cfg.contact, ...a) },
  ];
  const { name, role, line } = cfg.hero;
  return [{ file: 'hero', url: `https://github.com/${cfg.user}`, alt: `${name}. ${role}. ${line}`, render: (...a) => draw.hero(cfg.hero, ...a) }, ...list];
}

// align="top" removes the line gap under inline images, so the slabs join without a seam.
const markup = ({ file, url, alt }) =>
  `<a href="${esc(url)}"><picture><source media="(max-width: 600px)" srcset="assets/${file}-m.svg"><img src="assets/${file}.svg" alt="${esc(alt)}" width="100%" align="top"></picture></a>`;

const data = await load();
const slabs = page(data);

await mkdir(OUT, { recursive: true });
await mkdir(path.dirname(DATA), { recursive: true });
await writeFile(DATA, `${JSON.stringify(data, null, 2)}\n`);

const written = new Set();
for (const [i, slab] of slabs.entries()) {
  const next = slabs[i + 1] && draw.background(slabs[i + 1].tone);
  for (const mobile of [false, true]) {
    const file = `${slab.file}${mobile ? '-m' : ''}.svg`;
    await writeFile(path.join(OUT, file), slab.render(next, mobile));
    written.add(file);
  }
}
for (const file of await readdir(OUT)) {
  if (file.endsWith('.svg') && !written.has(file)) await rm(path.join(OUT, file));
}

const START = '<!-- profile:start -->';
const END = '<!-- profile:end -->';
const block = `${START}\n<p>\n${slabs.map(markup).join('\n')}\n</p>\n${END}`;
const readme = await readFile(README, 'utf8').catch(() => '');
const from = readme.indexOf(START);
const to = readme.indexOf(END);
await writeFile(README, from >= 0 && to > from ? readme.slice(0, from) + block + readme.slice(to + END.length) : `${block}\n`);
console.log(`${written.size} images, ${slabs.length} slabs`);
