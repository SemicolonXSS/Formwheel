const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const real = require('../ctf-real/data.js');
const sum = s => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);

test('7 isolated virtual sites and 60 mock problems numbered 61-120', () => {
  assert.equal(real.sites.length, 7);
  assert.equal(real.problems.length, 60);
  assert.deepEqual(real.problems.map(p => p.number), Array.from({ length: 60 }, (_, i) => i + 61));
  assert.equal(new Set(real.problems.map(p => p.id)).size, 60);
  for (const s of real.sites) assert.ok(real.problems.filter(p => p.site === s.id).length >= 8, s.id);
  const counts = {};
  for (const p of real.problems) counts[p.difficulty] = (counts[p.difficulty] || 0) + 1;
  assert.deepEqual(counts, { EASY: 14, NORMAL: 15, HARD: 14, EXTREME: 10, IMPOSSIBLE: 7 });
});

test('every problem has hints, explanation, EDU topic and a plain lowercase answer', () => {
  const topics = ['binary','bits','shift','mask','strings','loops','condition','html','links','forms','dict','java','errors'];
  for (const p of real.problems) {
    for (const k of ['title', 'prompt', 'evidence', 'hint', 'hint2', 'explanation']) assert.ok(p[k] && p[k].length > 2, p.id + ' ' + k);
    assert.match(p.answer, /^[a-z0-9!&;-]+$/, p.id);
    assert.ok(topics.includes(p.topic), p.id + ' topic');
    assert.ok(real.kinds[p.kind], p.id + ' kind');
    assert.ok(real.eduTopic[p.site], p.id + ' edu');
  }
});

test('linked puzzles only depend on earlier problems and resolve once solved', () => {
  const answers = Object.fromEntries(real.problems.map(p => [p.number, p.answer]));
  let linked = 0;
  for (const p of real.problems) {
    const keys = real.keysOf(p);
    if (keys.length) linked++;
    for (const k of keys) assert.ok(k >= 61 && k < p.number, p.id + ' key ' + k);
    assert.ok(!/\{\{KEY/.test(real.resolve(p.evidence, answers)), p.id);
    if (keys.length) assert.match(real.resolve(p.evidence, {}), /해결 필요/);
  }
  assert.ok(linked >= 10);
});

test('independent solvers agree with computed answers', () => {
  const by = n => real.problems.find(p => p.number === n);
  assert.equal(String(sum('amount=100&order=o77&user=u12') % 100), by(67).answer);
  const lines = by(76).evidence.split('\n').map(l => { const [a, h] = l.split(' | '); return [a.replace(/^\d+ /, ''), Number(h)]; });
  let prev = 0, bad = 0;
  lines.forEach(([t, h], i) => { if ((prev + sum(t)) % 1000 !== h && !bad) bad = i + 1; prev = h; });
  assert.equal(String(bad), by(76).answer);
  assert.equal(String((50000 * 0.9 - 3000)), by(63).answer);
  const norm = (base, rel) => path.posix.normalize(path.posix.join(base, rel));
  const out = ['docs/a.txt', '../u31/b.txt', 'docs/../c.txt', 'docs/../../u12/d.txt', '../../etc/x'].map((r, i) => [i + 1, norm('/files/u12/', r)]).filter(([, p]) => !p.startsWith('/files/u12/')).map(([i]) => 'r' + i).join('');
  assert.equal(out, by(92).answer);
  const now = Date.UTC(2026, 11, 20, 12), H = 3600000;
  const links = { l1: [Date.UTC(2026, 11, 19, 12), 24 * H], l2: [Date.UTC(2026, 11, 20, 6), 12 * H], l3: [Date.UTC(2026, 11, 18, 9), 48 * H], l4: [Date.UTC(2026, 11, 20, 11), H], l5: [Date.UTC(2026, 11, 20, 0), 168 * H] };
  assert.equal(Object.keys(links).filter(k => links[k][0] + links[k][1] <= now).join(''), by(90).answer.replace(/(l\d)/g, '$1,').split(',').filter(Boolean).join(''));
  assert.equal(String(39900 + 11 + 12 + 21 + 8300 + 12), by(120).answer);
});

test('answer normalization accepts FW{} wrapper, spaces and commas but stays strict', () => {
  const n = real.normalize;
  assert.equal(n(' FW{AC} '), 'ac');
  assert.equal(n('a, c'), 'ac');
  assert.equal(n('A C'), 'ac');
  assert.notEqual(n('ab'), 'ac');
  const ctf = read('CTF.html');
  const fn = ctf.match(/function normalize\(value\)\{[^\n]+\}\n/)[0];
  const local = vm.runInNewContext(fn + ';normalize');
  assert.equal(local('FW{a, c}'), 'ac');
});

test('site pages stay offline and inert', () => {
  for (const s of real.sites) {
    const html = read('ctf-real/' + s.id + '.html');
    assert.match(html, /connect-src 'none'/);
    assert.match(html, /default-src 'none'/);
    assert.match(html, /form-action 'none'/);
    assert.match(html, /noindex,nofollow/);
    assert.match(html, new RegExp('data-site="' + s.id + '"'));
    assert.ok(!/<form|<iframe|https?:\/\/(?!www\.w3)/i.test(html.replace(/https?:\/\/[^"']*example/g, '')), s.id);
    assert.ok(!/<script(?![^>]*\bsrc=)/i.test(html), s.id + ' inline script');
  }
  for (const f of ['ctf-real/site.js', 'ctf-real/data.js']) {
    const code = read(f);
    assert.ok(!/\beval\s*\(|new Function|innerHTML|outerHTML|insertAdjacentHTML|document\.write|fetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(code), f);
  }
  assert.ok(!/firebase/i.test(read('ctf-real/data.js') + read('ctf-real/site.js')));
});

test('original 60 CTF problems are preserved and the page wires REAL WORLD data', () => {
  const ctf = read('CTF.html');
  const nums = JSON.parse(ctf.match(/const questionNumbers=(\{[^;]+\});/)[1]);
  assert.deepEqual(Object.values(nums).sort((a, b) => a - b), Array.from({ length: 60 }, (_, i) => i + 1));
  const raw = vm.runInNewContext(ctf.match(/const raw=(\[[\s\S]*?\n\]);/)[1]);
  assert.equal(raw.length, 60);
  assert.match(ctf, /ctf-real\/data\.js/);
  assert.match(ctf, /id="site"/);
  assert.match(ctf, /id="site-cards"/);
  assert.match(ctf, /REAL WORLD UPDATE/);
  assert.match(ctf, /hasOwnProperty\.call\(legacyQuestionNumbers/);
  assert.match(ctf, /originalTitles\[c\.id\]\|\|''/);
});
