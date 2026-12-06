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
const additionalPages = [
  "about-en.html",
  "about.html",
  "alarm.html",
  "catalogue.html",
  "code.html",
  "daily-challenge.html",
  "dual-orbit.html",
  "evolution-achievements.html",
  "fork-lab-participate.html",
  "fork-lab.html",
  "foundation.html",
  "history.html",
  "holdem.html",
  "impact-map.html",
  "play-polyrhythm.html",
  "polyrhythm.html",
  "pulse.html",
  "rapid-preview.html",
  "rapid-shop/refund-admin-demo.html",
  "secret/creator.html",
  "start-en.html",
  "start.html",
  "two.html",
  "typing.html",
  "youtube/index.html"
];
const checkedPages = [...pages, ...additionalPages];
assert.equal(new Set(checkedPages).size, checkedPages.length, 'Duplicate page in checklist');
for (const page of checkedPages) {
  const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
  const prefix = page + ': ';
  const links = html.match(/<a class="fw-skip-link" href="#fw-main-content">(?:본문으로 바로가기|Skip to main content)<\/a>/g) || [];
  assert.equal(links.length, 1, prefix + 'expected one skip link');
  const main = html.match(/<main\b[^>]*\bid="fw-main-content"[^>]*>/i);
  assert(main, prefix + 'missing matching main landmark');
  assert(/\btabindex="-1"/.test(main[0]), prefix + 'main must be keyboard-focusable');
  const styles = html.match(/id="fw-skip-link-style"|href="(?:\.\.?\/)?shared\/skip-navigation\.css"/g) || [];
  assert.equal(styles.length, 1, prefix + 'missing or duplicate skip link styling');
  const skipStart = html.indexOf(links[0]);
  const mainStart = html.indexOf(main[0]);
  assert(skipStart < mainStart, prefix + 'skip link must precede main');
}
console.log('PASS: keyboard skip navigation targets and styles on ' + checkedPages.length + ' pages.');
