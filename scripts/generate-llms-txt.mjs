#!/usr/bin/env node
// Generates public/llms.txt (https://llmstxt.org) so AI agents can find their
// way around the site. Runs as part of `pnpm build`, alongside the sitemap.
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const BASE_URL = 'https://victoriafestivalofauthors.ca';
const API_ROOT = 'https://api.victoriafestivalofauthors.ca/wp-json';
const API_BASE = `${API_ROOT}/wp/v2`;

const FETCH_HEADERS = { 'User-Agent': 'VFA-LLMs-Txt-Generator/1.0' };

const KEY_PAGES = [
  { path: '/', title: 'Home', desc: 'Festival overview, featured events, and latest news' },
  {
    path: '/events',
    title: 'Events',
    desc: 'Full festival schedule with dates, venues, and tickets',
  },
  {
    path: '/authors',
    title: 'Authors',
    desc: 'Authors, moderators, and other festival participants',
  },
  { path: '/books', title: 'Books', desc: 'Books by festival authors' },
  { path: '/interviews', title: 'Interviews', desc: 'Q&A interviews with festival authors' },
  { path: '/venues', title: 'Venues', desc: 'Festival venues with addresses and maps' },
  {
    path: '/kidsfest2026',
    title: 'KidsFest 2026',
    desc: 'Programming for young readers and families',
  },
  {
    path: '/vfa-accessibility-info',
    title: 'Accessibility',
    desc: 'Venue accessibility and accommodations',
  },
];

const ABOUT_PAGES = [
  { path: '/who-we-are', title: 'Who We Are', desc: 'Staff, board, and organization' },
  { path: '/what-we-do', title: 'What We Do', desc: 'Mission and programs' },
  { path: '/history', title: 'History', desc: 'History of the festival' },
  { path: '/strategic-plan', title: 'Strategic Plan', desc: 'Organizational strategic plan' },
  { path: '/contact-us', title: 'Contact Us', desc: 'How to reach the festival' },
  { path: '/become-a-volunteer', title: 'Volunteer', desc: 'Volunteer opportunities' },
  { path: '/sponsor-us', title: 'Sponsor Us', desc: 'Sponsorship information' },
  { path: '/archives', title: 'Archives', desc: 'Past festival content' },
];

const COLLECTIONS = [
  { endpoint: 'festival_events', route: 'events', heading: 'Events' },
  { endpoint: 'people', route: 'people', heading: 'People' },
  { endpoint: 'books', route: 'books', heading: 'Books' },
  { endpoint: 'interviews', route: 'interviews', heading: 'Interviews' },
  { endpoint: 'venues', route: 'venues', heading: 'Venues' },
];

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeTitle(html) {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-z]+);/gi, (m, name) => NAMED_ENTITIES[name.toLowerCase()] ?? m)
    .replace(/[[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchAll(endpoint) {
  const seen = new Map();
  let page = 1;
  while (true) {
    const url = `${API_BASE}/${endpoint}?per_page=100&page=${page}&_fields=slug,title`;
    const res = await fetch(url, { headers: FETCH_HEADERS });
    if (!res.ok) throw new Error(`${endpoint} page ${page}: HTTP ${res.status}`);
    const items = await res.json();
    if (!Array.isArray(items) || !items.length) break;
    for (const item of items) {
      if (item.slug && !seen.has(item.slug)) {
        seen.set(item.slug, decodeTitle(item.title?.rendered ?? '') || item.slug);
      }
    }
    const total = parseInt(res.headers.get('X-WP-TotalPages') ?? '1', 10);
    if (page >= total) break;
    page++;
  }
  return [...seen].map(([slug, title]) => ({ slug, title }));
}

const pageLink = ({ path, title, desc }) => `- [${title}](${BASE_URL}${path}): ${desc}`;

async function main() {
  console.log('Generating llms.txt...');

  const results = await Promise.all(COLLECTIONS.map((c) => fetchAll(c.endpoint)));
  console.log(`  ${COLLECTIONS.map((c, i) => `${results[i].length} ${c.route}`).join(', ')}`);

  const collectionSections = COLLECTIONS.map((c, i) =>
    [
      `## ${c.heading}`,
      '',
      ...results[i].map(({ slug, title }) => `- [${title}](${BASE_URL}/${c.route}/${slug})`),
    ].join('\n'),
  );

  const txt = `# Victoria Festival of Authors

> An annual literary festival in Victoria, British Columbia, Canada, featuring readings, workshops, and conversations with Canadian and international authors. Run by a Canadian non-profit.

This site is a client-rendered single-page app: fetching a page URL without running JavaScript returns an empty shell. For machine-readable content, use the public WordPress REST API that powers the site (see "Data API" below). Page URLs follow these patterns:

- \`/events/{slug}\` — a festival event
- \`/people/{slug}\` — an author, moderator, or other participant
- \`/books/{slug}\` — a book
- \`/interviews/{slug}\` — an author interview
- \`/venues/{slug}\` — a venue

## Key pages

${KEY_PAGES.map(pageLink).join('\n')}

## Data API

- [REST API root](${API_ROOT}/): WordPress REST API index
- [Events](${API_BASE}/festival_events): Festival events (\`?slug={slug}\` to fetch one)
- [People](${API_BASE}/people): Authors and participants
- [Books](${API_BASE}/books): Books
- [Interviews](${API_BASE}/interviews): Author interviews
- [Venues](${API_BASE}/venues): Venues
- [Sitemap](${BASE_URL}/sitemap.xml): Every public URL on the site

${collectionSections.join('\n\n')}

## Optional

${ABOUT_PAGES.map(pageLink).join('\n')}
`;

  const outPath = join(__dirname, '../public/llms.txt');
  writeFileSync(outPath, txt, 'utf-8');
  console.log('llms.txt written to public/llms.txt');
}

main().catch((err) => {
  console.error('llms.txt generation failed:', err.message);
  process.exit(1);
});
