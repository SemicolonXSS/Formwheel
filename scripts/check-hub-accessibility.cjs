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
assert.equal(pages.length, 50, 'Expected exactly 50 checked pages');
assert.equal(new Set(pages).size, 50, 'Duplicate page in checklist');
for (const page of pages) {
  const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
  const prefix = page + ': ';
  const redirect=html.match(/<meta\b[^>]*http-equiv=["']refresh["'][^>]*content=["']0;url=([^"']+)["']/i);
  if(redirect){
    const target=new URL(redirect[1],'https://semicolonxss.github.io/Formwheel/'+page);
    assert.equal(target.origin,'https://semicolonxss.github.io',prefix+'redirect must remain on this site');
    if(!target.pathname.startsWith('/Formwheel/')){assert(/^\/Formwheel_[A-Za-z0-9_-]+\//.test(target.pathname),prefix+'unexpected external project');continue;}
    const destination=path.resolve(__dirname,'..',target.pathname.replace(/^\/Formwheel\//,''));
    assert(destination.startsWith(path.resolve(__dirname,'..')+path.sep)&&fs.existsSync(destination),prefix+'missing redirect destination');
    assert(/<a\b[^>]*href=/.test(html),prefix+'redirect needs a manual fallback link');
    continue;
  }
  const links = html.match(/<a class="fw-skip-link" href="#fw-main-content">본문으로 바로가기<\/a>/g) || [];
  assert.equal(links.length, 1, prefix + 'expected one skip link');
  const main = html.match(/<main\b[^>]*\bid="fw-main-content"[^>]*>/i);
  assert(main, prefix + 'missing matching main landmark');
  assert(/\btabindex="-1"/.test(main[0]), prefix + 'main must be keyboard-focusable');
  assert.equal((html.match(/id="fw-skip-link-style"/g) || []).length, 1, prefix + 'missing or duplicate skip link styling');
  const bodyStart = html.search(/<body\b/i);
  const skipStart = html.indexOf(links[0]);
  const mainStart = html.indexOf(main[0]);
  assert(bodyStart >= 0 && bodyStart < skipStart && skipStart < mainStart, prefix + 'skip link must precede main inside body');
}
console.log('PASS: 50 routes checked for keyboard skip navigation or valid immediate redirects.');
