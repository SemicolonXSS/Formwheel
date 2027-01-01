'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
const catalogPattern = /\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/;
const previewMatch = source.match(/const hubGamePreviews=Object\.freeze\((\{[\s\S]*?\})\);/);
assert(previewMatch, 'Cannot find Hub preview catalogue');
const previewMap = JSON.parse(previewMatch[1]);
assert(previewMap.Board && previewMap['PIXEL WAR']);
const origin = 'https://semicolonxss.github.io', base = origin + '/Formwheel/';
const mime = {'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};

const fixture = {
  name: 'ZZ THUMBNAIL FIXTURE', keywords: 'thumbnail test fixture', icon: '✦',
  className: 'blue', category: 'tool', mode: 'solo', connection: 'offline', difficulty: '쉬움',
  description: 'Synthetic thumbnail fixture (test only)', url: base + 'thumbnail-test-only.html',
  addedAt: '2027-01-01T00:00:00Z', recent: true, pickExcluded: true, rankExcluded: true
};

// Extract expectations independently from the canonical catalog, not the rendered
// cards or the preview map. Merged, retired and hidden entries must not appear.
function visibleNames(appSource) {
  const match = appSource.match(catalogPattern);
  assert(match, 'Cannot find canonical projects array');
  const catalog = vm.runInNewContext(match[1], Object.create(null), {timeout:1000});
  const names = Array.from(catalog.filter(p => !p.mergedInto && !p.retired && !p.hubHidden), p => p.name);
  assert(names.length > 0 && new Set(names).size === names.length, 'Invalid visible project catalogue');
  return names.sort();
}
const originalNames = visibleNames(source);
assert(!originalNames.includes(fixture.name) && !Object.hasOwn(previewMap, fixture.name));
const syntheticSource = source.replace(catalogPattern, (match, array) =>
  match.replace(array, array.slice(0, -1) + JSON.stringify(fixture) + ',\n]'));
const syntheticNames = visibleNames(syntheticSource);
assert.deepEqual(syntheticNames, [...originalNames, fixture.name].sort());

async function verify(browser, width, label, appSource, names, synthetic = false) {
  const expectedReady = names.filter(name => Object.hasOwn(previewMap, name));
  const expectedPending = names.filter(name => !Object.hasOwn(previewMap, name));
  const expectedURLs = new Set(expectedReady.map(name => '/Formwheel/assets/game-previews/' + previewMap[name] + '.webp'));
  const ctx = await browser.newContext({viewport:{width,height:844},locale:'ko-KR',isMobile:width<700,hasTouch:width<700,reducedMotion:'reduce',serviceWorkers:'block'});
  try {
    const requests = new Set();
    await ctx.route('**/*', r => {
      const u = new URL(r.request().url());
      if (r.request().method() !== 'GET' || u.origin !== origin || !u.pathname.startsWith('/Formwheel/')) return r.abort();
      let f = path.resolve(root, decodeURIComponent(u.pathname.slice('/Formwheel/'.length)) || 'index.html');
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f,'index.html');
      if (!f.startsWith(root+path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return r.abort();
      if (u.pathname.includes('/game-previews/')) requests.add(u.pathname);
      if (f === path.join(root,'assets/app.js')) return r.fulfill({body:appSource,contentType:mime['.js']});
      return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
    });
    const p = await ctx.newPage();
    await p.goto(base+'?utm_source=chatgpt',{waitUntil:'load'});
    await p.waitForFunction(() => document.querySelectorAll('#cards>.card').length > 0);
    await p.waitForTimeout(160);
    const initial = requests.size;
    const cards = p.locator('#cards>.card');
    assert.deepEqual(await cards.evaluateAll(els=>els.map(el=>el.dataset.discoveryName).sort()), names);
    assert(initial < 12, 'offscreen screens loaded early: ' + initial);
    // Static featured previews are intentionally independent of card rendering.
    for (const src of await p.locator('#fw4-featured img[data-fw-preview]').evaluateAll(els=>els.map(el=>el.dataset.fwPreview))) {
      expectedURLs.add(new URL(src,base).pathname);
    }
    // The full catalogue scroll is expensive. For the synthetic case, check
    // every card's initial classification, then exercise the new pending card
    // only; the canonical run already checks every real image.
    assert.deepEqual(await cards.evaluateAll(els=>els.filter(el=>el.querySelector('img[data-fw-preview]')).map(el=>el.dataset.discoveryName).sort()), expectedReady);
    assert.deepEqual(await cards.evaluateAll(els=>els.filter(el=>el.querySelector('[data-preview-status="pending"]')).map(el=>el.dataset.discoveryName).sort()), expectedPending);
    let pending = [], ready = [];
    const checkedCards = synthetic ? [p.locator('#cards>.card[data-discovery-name="ZZ THUMBNAIL FIXTURE"]')] : await cards.all();
    for (const card of checkedCards) {
      const name = await card.getAttribute('data-discovery-name'), box = card.locator('.fw-preview-box');
      await card.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
      if (!Object.hasOwn(previewMap, name)) {
        assert.equal(await box.getAttribute('data-preview-status'),'pending',name);
        assert.match(await box.innerText(),/썸네일 사진을 준비 중입니다/);
        assert.equal(await box.locator('img').count(),0,name+' must not show a fabricated actual image');
        pending.push(name);
        continue;
      }
      await box.locator('img').waitFor({state:'visible'});
      await box.evaluate(el=>{
        const i=el.querySelector('img');
        return new Promise((resolve,reject)=>{
          const until=Date.now()+4000;
          function tick(){
            if(el.dataset.previewStatus==='ready'&&i.complete&&i.naturalWidth>0)resolve();
            else if(Date.now()>until)reject(Error('thumbnail not loaded '+i.dataset.fwPreview));
            else setTimeout(tick,35);
          }
          tick();
        });
      });
      ready.push(name);
    }
    if (synthetic) {
      assert.deepEqual(pending, [fixture.name]);
      assert([...requests].every(url=>expectedURLs.has(url)), 'Unexpected image request for pending card');
    } else {
      assert.deepEqual(pending.sort(), expectedPending);
      assert.deepEqual(ready.sort(), expectedReady);
      assert.deepEqual([...requests].sort(), [...expectedURLs].sort());
    }
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),true);
    console.log('PASS',label,width,'initial image requests',initial,'actual',expectedReady.length,'pending',expectedPending.length,synthetic?'new-card check':'all lazy');

    const select = p.locator('#fw-hub-thumbnail-style');
    await select.evaluate(el=>{el.value='classic';el.dispatchEvent(new Event('change',{bubbles:true}));});
    const classic = '#cards>.card .fw-card-thumbnail img[src^="data:image/svg"]';
    await p.waitForFunction(({selector,n}) => document.querySelectorAll(selector).length===n,{selector:classic,n:names.length});
    assert.equal(await p.locator('#fw4-featured .fw-playfirst-art svg').count(),4);
    await p.reload({waitUntil:'load'});
    await p.waitForFunction(({selector,n}) => document.querySelectorAll(selector).length===n,{selector:classic,n:names.length});
    assert.equal(await select.inputValue(),'classic');
    await select.evaluate(el=>{el.value='actual';el.dispatchEvent(new Event('change',{bubbles:true}));});
    await p.waitForFunction(n => document.querySelectorAll('#cards>.card img[data-fw-preview]').length===n,expectedReady.length);
    assert.deepEqual(await p.locator('#cards>.card').evaluateAll(els=>els.map(el=>el.dataset.discoveryName).sort()),names);
    assert.deepEqual(await p.locator('#cards>.card').evaluateAll(els=>els.filter(el=>el.querySelector('.fw-preview-box[data-preview-status="pending"]')).map(el=>el.dataset.discoveryName).sort()),expectedPending);
    assert.equal(await p.locator('#fw4-featured .fw-playfirst-art img[data-fw-preview]').count(),4);
    console.log('PASS',label,width,'classic/actual switch and reload');
  } finally {
    await ctx.close();
  }
}

(async()=>{
  const browser = await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});
  try {
    for (const width of [390,1280]) {
      await verify(browser,width,'canonical',source,originalNames);
      await verify(browser,width,'new pending fixture',syntheticSource,syntheticNames,true);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
