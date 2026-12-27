'use strict';
// Verify the accessible keyboard skip link and focus target on each listed page.
// Static, dependency-free checks: no network calls or user data access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pages = [
  "404.html",
  "achievement.html",
  "anniversary-40-50.html",
  "atom.html",
  "beta-lab.html",
  "board/index.html",
  "calendar.html",
  "creators.html",
  "duck.html",
  "edu.html",
  "event-calendar.html",
  "explore.html",
  "factor-lab.html",
  "feedback.html",
  "festival.html",
  "find10-stats.html",
  "glitch-detector.html",
  "grid.html",
  "hall-of-fame.html",
  "id-center.html",
  "index.html",
  "maker/index.html",
  "more.html",
  "null.html",
  "offline.html",
  "optical-chaos-v2.html",
  "optical-chaos-v3.html",
  "optical-chaos-v4.html",
  "optical-chaos.html",
  "party.html",
  "pixel-war.html",
  "playtest.html",
  "profile.html",
  "predict.html",
  "project-rush.html",
  "quest.html",
  "random-lab.html",
  "random-mission.html",
  "rapid-2.html",
  "rapid-space.html",
  "secol-lab.html",
  "settings-2.html",
  "share.html",
  "sns.html",
  "sports/index.html",
  "sudoku.html",
  "text-sorter.html",
  "threads-code.html",
  "unite.html",
  "workshop/gallery.html",
  "workshop/index.html"
];
// A redirect has no separate main landmark. Verify its exact destination and
// keyboard-accessible fallback link instead of demanding a fake main landmark.
const aliases = {
  'event-calendar.html': './calendar.html?view=official#official',
  'factor-lab.html': 'https://semicolonxss.github.io/Formwheel_Tool/#factor',
  'festival.html': './party.html#game-festival',
  'optical-chaos-v2.html': './optical-chaos.html?chapter=2',
  'optical-chaos-v3.html': './optical-chaos.html?chapter=3',
  'optical-chaos-v4.html': './optical-chaos.html?chapter=4',
  'random-mission.html': './random-lab.html#random-mission',
  'text-sorter.html': 'https://semicolonxss.github.io/Formwheel_Tool/#text'
};
assert.equal(pages.length, 51, 'Expected exactly 51 checked pages');
assert.equal(new Set(pages).size, 51, 'Duplicate page in checklist');
for (const page of pages) {
  const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
  const prefix = page + ': ';
  if (Object.hasOwn(aliases, page)) {
    const target = aliases[page];
    assert(html.includes('<meta http-equiv="refresh" content="0;url=' + target + '">'), prefix + 'missing expected immediate redirect');
    const fallback = [...html.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].find(m => m[1] === target && m[2].trim());
    assert(fallback, prefix + 'missing usable fallback link');
    if (target.startsWith('./')) {
      const local = target.slice(2).split(/[?#]/)[0];
      assert(pages.includes(local), prefix + 'local redirect destination must be checked in this checklist');
    }
    continue;
  }
  // The Hub intentionally hides the old visible return button; its separate
  // keyboard-only link has the same main target without changing that design.
  const hub = page === 'index.html';
  const links = html.match(hub
    ? /<a id="fw-hub-keyboard-skip" href="#fw-main-content">주 콘텐츠로 건너뛰기<\/a>/g
    : /<a class="fw-skip-link" href="#fw-main-content">본문으로 바로가기<\/a>/g) || [];
  assert.equal(links.length, 1, prefix + 'expected one skip link');
  const main = html.match(/<main\b[^>]*\bid="fw-main-content"[^>]*>/i);
  assert(main, prefix + 'missing matching main landmark');
  assert(/\btabindex="-1"/.test(main[0]), prefix + 'main must be keyboard-focusable');
  assert.equal((html.match(hub ? /id="fw-hub-keyboard-skip-style"/g : /id="fw-skip-link-style"/g) || []).length, 1, prefix + 'missing or duplicate skip link styling');
  const bodyStart = html.search(/<body\b/i);
  const skipStart = html.indexOf(links[0]);
  const mainStart = html.indexOf(main[0]);
  assert(bodyStart >= 0 && bodyStart < skipStart && skipStart < mainStart, prefix + 'skip link must precede main inside body');
}
console.log('PASS: 43 document pages with keyboard skip navigation and 8 redirect aliases with fallback links (2 sibling destinations not inspected).');
