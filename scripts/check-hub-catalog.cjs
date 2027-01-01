'use strict';
// Hub release guard: validate the project catalog, local game URLs, and sitemap.
// Pure Node.js built-ins; no network requests or Firebase access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
const match = source.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/);
assert(match, 'Could not extract the Hub projects array');

const projects = vm.runInNewContext(match[1], Object.create(null), { timeout: 1000 });
assert(Array.isArray(projects) && projects.length > 0, 'Hub projects list is empty');

const usedNames = new Set();
const usedUrls = new Set();
// The production catalog and its filter UI use game/tool/create.
const validCategories = new Set(['game', 'tool', 'create']);
const validModes = new Set(['solo', 'multi', 'both']);
const validConnections = new Set(['online', 'offline']);
const validDifficulties = new Set(['쉬움', '보통', '어려움']);

function localFileForUrl(url) {
  if (url.hostname !== 'semicolonxss.github.io' || !url.pathname.startsWith('/Formwheel/')) return null;
  let relative = decodeURIComponent(url.pathname.slice('/Formwheel/'.length));
  if (!relative || relative.endsWith('/')) relative += 'index.html';
  const local = path.resolve(root, relative);
  assert(local.startsWith(root + path.sep), 'Invalid local route: ' + url.href);
  return local;
}

// Public sitemap generation covers sibling repositories on the same owner
// origin and excludes redirect aliases. Only this checkout's local paths can
// be verified here; never treat the existence of a sibling URL as proven.
function localRedirectTarget(file, href) {
  const html = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = Object.create(null);
    for (const a of match[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4];
    }
    if ((attrs['http-equiv'] || '').trim().toLowerCase() !== 'refresh') continue;
    const target = (attrs.content || '').match(/^\s*0\s*;\s*url\s*=\s*(.*?)\s*$/i)?.[1];
    if (!target) return null;
    let resolved;
    try { resolved = new URL(target, href); } catch { return null; }
    if (resolved.origin !== 'https://semicolonxss.github.io' || resolved.username || resolved.password) return null;
    const local = localFileForUrl(resolved);
    return local && local !== file && fs.existsSync(local) ? local : null;
  }
  return null;
}

for (const [index, project] of projects.entries()) {
  const prefix = 'project #' + (index + 1) + ' (' + String(project.name) + '): ';
  assert(typeof project.name === 'string' && project.name.trim(), prefix + 'missing name');
  assert(!usedNames.has(project.name), prefix + 'duplicate name');
  usedNames.add(project.name);
  assert(validCategories.has(project.category), prefix + 'invalid category');
  assert(validModes.has(project.mode), prefix + 'invalid mode');
  assert(validConnections.has(project.connection), prefix + 'invalid connection');
  assert(validDifficulties.has(project.difficulty), prefix + 'invalid difficulty');
  assert(typeof project.description === 'string' && project.description.trim(), prefix + 'missing description');
  assert(typeof project.addedAt === 'string' && Number.isFinite(Date.parse(project.addedAt)), prefix + 'invalid addedAt');
  assert(typeof project.recent === 'boolean', prefix + 'recent must be boolean');
  let url;
  try { url = new URL(project.url); }
  catch { assert.fail(prefix + 'invalid URL'); }
  assert(url.origin === 'https://semicolonxss.github.io' && !url.username && !url.password, prefix + 'unexpected URL origin');
  assert(!url.hash && [...url.searchParams.keys()].every(key => key === 'v'), prefix + 'unexpected URL parameters');
  assert(!usedUrls.has(url.href), prefix + 'duplicate URL');
  usedUrls.add(url.href);
  const file = localFileForUrl(url);
  if (file) assert(fs.existsSync(file), prefix + 'local project file missing: ' + path.relative(root, file));
}

// This live standalone page was previously missing despite being in the sitemap.
const restored = ['holdem.html','predict.html'];
const fallbackCatalog = fs.readFileSync(path.join(root, 'catalogue.html'), 'utf8');
for (const route of restored) {
  const href = 'https://semicolonxss.github.io/Formwheel/' + route;
  const project = projects.find(p => p.url === href);
  assert(project && !project.mergedInto, 'Standalone public project missing from Hub: ' + route);
  assert(project.rankExcluded !== true, 'Standalone public project must join the rank catalog: ' + route);
  assert(fallbackCatalog.includes('href="' + href + '"'), 'Fallback catalog missing: ' + route);
}
// Independent public Hub links must also be discoverable without JavaScript.
const hubHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
const publicLinks = new Set();
for (const tag of hubHtml.matchAll(/<a\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)) {
  const attrs = Object.fromEntries([...tag[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m => [m[1].toLowerCase(), m[2] ?? m[3]]));
  if (attrs['data-fw-project-entry'] && attrs.href) publicLinks.add(new URL(attrs.href, 'https://semicolonxss.github.io/Formwheel/').href);
}
for (const project of projects.filter(p => p.hubCommon && !p.mergedInto && !p.retired)) publicLinks.add(project.url);
for (const href of publicLinks) assert(fallbackCatalog.includes('href="' + href + '"'), 'Independent Hub entry missing in fallback catalog: ' + href);
const boardModes = JSON.parse(fs.readFileSync(path.join(root, 'board/online-modes.json'), 'utf8'));
const board = projects.find(p => p.name === 'Board');
assert(board && board.description.includes(boardModes.length + '가지 모드'), 'Board card mode count differs from the online registry');
assert(fallbackCatalog.includes(board.description), 'Board fallback description is stale');
// The owner confirmed Duck is retired; a surviving historical page is not an active project.
assert(!projects.some(p => /\/duck\.html$/i.test(p.url)), 'Retired Duck must not reappear in the Hub');
assert(!fallbackCatalog.includes('href="https://semicolonxss.github.io/Formwheel/duck.html"'), 'Retired Duck must not reappear in the fallback catalog');
assert(!projects.some(p => /\/quest\.html$/i.test(p.url) && !p.mergedInto), 'Quest is integrated into AQS');
assert(!projects.some(p => /\/(?:maker\/|world\.html)$/i.test(p.url) && !p.mergedInto), 'Do not duplicate existing Workshop or FORM WORLD discovery');
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
assert(sitemapUrls.length > 0, 'Empty sitemap');
const indexed = new Set();
for (const href of sitemapUrls) {
  const url = new URL(href);
  assert(url.origin === 'https://semicolonxss.github.io' && !url.username && !url.password && !url.search && !url.hash, 'Sitemap URL is outside the public owner origin or non-canonical: ' + href);
  assert(!indexed.has(href), 'Duplicate sitemap URL: ' + href);
  indexed.add(href);
  const local = localFileForUrl(url);
  if (local) assert(fs.existsSync(local), 'Missing sitemap file: ' + href);
}
assert(indexed.has('https://semicolonxss.github.io/Formwheel/'), 'Homepage missing from sitemap');
for (const href of usedUrls) {
  if (href.startsWith('https://semicolonxss.github.io/Formwheel/')) {
    const url = new URL(href);
    const file = localFileForUrl(url);
    url.search = '';
    const canonical = url.href.replace(/\/index\.html?$/i, '/');
    assert(indexed.has(canonical) || localRedirectTarget(file, href) || (projects.some(p=>p.hubCommon&&p.url===href) && /<meta name="robots" content="noindex">/.test(fs.readFileSync(file,"utf8"))), 'Hub-hosted project missing from sitemap: ' + href);
  }
}
console.log('PASS Hub catalog: ' + projects.length + ' projects, ' + sitemapUrls.length + ' sitemap URLs; no duplicate names, broken local routes, or missing metadata; sibling URLs not fetched.');
