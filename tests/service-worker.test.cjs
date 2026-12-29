'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
function harness(network, {cacheUnavailable = false} = {}) {
  const handlers = {}, saved = new Map();
  const key = request => typeof request === 'string' ? new URL(request, 'https://semicolonxss.github.io').href : request.url;
  const cache = {match: async r => saved.get(key(r)), put: async (r, response) => saved.set(key(r), response), addAll: async () => {}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8'), {
    self: {location: {origin: 'https://semicolonxss.github.io'}, addEventListener: (name, fn) => handlers[name] = fn, skipWaiting() {}, clients: {claim() {}}},
    caches: {open: async () => {if (cacheUnavailable) throw Error('storage unavailable'); return cache}, match: cache.match, keys: async () => []},
    fetch: network, URL, Response, Promise
  });
  async function request(route, mode = 'cors') {
    let response;
    const pending = [];
    handlers.fetch({request: {url: new URL(route, 'https://semicolonxss.github.io').href, method: 'GET', mode}, respondWith(p) {response = p}, waitUntil(p) {pending.push(p)}});
    const result = await response;
    await Promise.all(pending);
    return result;
  }
  return {request, saved};
}
test('versioned assets update online and use exact cached version offline', async () => {
  let online = true, body = 'v1';
  const h = harness(async () => {if (!online) throw Error('offline'); return new Response(body)});
  const route = '/Formwheel/assets/app.js?v=release';
  assert.equal(await (await h.request(route)).text(), 'v1');
  body = 'v2';
  assert.equal(await (await h.request(route)).text(), 'v2');
  online = false;
  assert.equal(await (await h.request(route)).text(), 'v2');
});
test('preloaded app shell supports versioned HTML references offline', async () => {
  const h = harness(async () => {throw Error('offline')});
  h.saved.set('https://semicolonxss.github.io/Formwheel/assets/app.js', new Response('shell'));
  assert.equal(await (await h.request('/Formwheel/assets/app.js?v=new')).text(), 'shell');
  assert.equal(await h.request('https://formwheel-default-rtdb.firebaseio.com/users.json'), undefined);
  assert.equal(await h.request('/Formwheel/api/private.json'), undefined);
});
test('unknown navigation gets connection guidance and not a fake home page', async () => {
  const h = harness(async () => {throw Error('offline')});
  const response = await h.request('/Formwheel/missing/', 'navigate');
  assert.equal(response.status, 503);
  assert.match(await response.text(), /인터넷 연결/);
});

test('query-string navigation reuses the saved page offline', async () => {
  const h = harness(async () => {throw Error('offline')});
  h.saved.set('https://semicolonxss.github.io/Formwheel/profile.html', new Response('saved profile'));
  assert.equal(await (await h.request('/Formwheel/profile.html?from=hub', 'navigate')).text(), 'saved profile');
});
test('storage failure preserves successful network navigation', async () => {
  const h = harness(async () => new Response('online page'), {cacheUnavailable: true});
  assert.equal(await (await h.request('/Formwheel/', 'navigate')).text(), 'online page');
});
test('offline guidance survives unavailable storage', async () => {
  const h = harness(async () => {throw Error('offline')}, {cacheUnavailable: true});
  const response = await h.request('/Formwheel/profile.html', 'navigate');
  assert.equal(response.status, 503);
  assert.match(await response.text(), /인터넷 연결/);
});

test('local versioned ES modules can be downloaded and replayed offline',async()=>{
 let online=true;
 const h=harness(async()=>{if(!online)throw Error('offline');return new Response('export const ready=true;')});
 const route='/Formwheel/assets/parking.mjs?v=1';
 assert.match(await (await h.request(route)).text(),/ready=true/);
 online=false;
 assert.match(await (await h.request(route)).text(),/ready=true/);
});

test('advertised offline games have their exact local script dependencies precached',()=>{
 const root=path.join(__dirname,'..'), source=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 const context={self:{addEventListener(){}},URL,Promise};
 vm.createContext(context);vm.runInContext(source,context);
 const games=vm.runInContext('OFFLINE_GAMES',context),assets=vm.runInContext('OFFLINE_ASSETS',context);
 const listing=fs.readFileSync(path.join(root,'offline.html'),'utf8');
 for(const game of games){
  assert.ok(listing.includes('data-offline-game="'+game.split('/').pop()+'"'),game+' not listed');
  const html=fs.readFileSync(path.join(root,game.replace('/Formwheel/','')),'utf8');
  for(const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)){
   const url=new URL(m[1],new URL(game,'https://semicolonxss.github.io'));
   if(url.origin==='https://semicolonxss.github.io')assert.ok(assets.includes(url.pathname+url.search),url.href+' not precached');
  }
 }
 for(const asset of assets)assert.ok(fs.existsSync(path.join(root,new URL(asset,'https://semicolonxss.github.io').pathname.replace('/Formwheel/',''))),asset);
});

test('offline Optical Chaos chapter 5 precaches dynamic import and its geometry dependency',()=>{
 const root=path.join(__dirname,'..'), source=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 const context={self:{addEventListener(){}},URL,Promise};vm.createContext(context);vm.runInContext(source,context);
 const assets=vm.runInContext('OFFLINE_ASSETS',context);
 const html=fs.readFileSync(path.join(root,'optical-chaos.html'),'utf8');
 const dynamic=html.match(/import\('(\.\/assets\/spectrum-split\.mjs\?v=\d+)'\)/);
 assert.ok(dynamic);assert.ok(assets.includes(new URL(dynamic[1],'https://semicolonxss.github.io/Formwheel/optical-chaos.html').pathname+new URL(dynamic[1],'https://semicolonxss.github.io/Formwheel/optical-chaos.html').search));
 const ui=fs.readFileSync(path.join(root,'assets/spectrum-split.mjs'),'utf8');
 assert.match(ui,/from '\.\.\/shared\/spectrum-split\.mjs'/);assert.ok(assets.includes('/Formwheel/shared/spectrum-split.mjs'));
});

test('offline GRID Signal Run includes both UI and the deterministic engine',()=>{
 const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 const context={self:{addEventListener(){}},URL,Promise};vm.createContext(context);vm.runInContext(source,context);
 const assets=vm.runInContext('OFFLINE_ASSETS',context);
 const html=fs.readFileSync(path.join(root,'grid.html'),'utf8');
 const ui=html.match(/src="(\.\/assets\/grid-signal-ui\.mjs\?v=[^"]+)"/);
 assert.ok(ui,'GRID must load a versioned UI module');
 const uiUrl=new URL(ui[1],'https://semicolonxss.github.io/Formwheel/grid.html');
 assert.ok(assets.includes(uiUrl.pathname+uiUrl.search));
 const engine=fs.readFileSync(path.join(root,'assets/grid-signal-ui.mjs'),'utf8').match(/from '(\.\/grid-expedition\.mjs\?v=[^']+)'/);
 assert.ok(engine,'GRID UI must import its versioned engine');
 const engineUrl=new URL(engine[1],uiUrl);
 assert.ok(assets.includes(engineUrl.pathname+engineUrl.search));
 const decoy=fs.readFileSync(path.join(root,'assets/grid-signal-ui.mjs'),'utf8').match(/from '(\.\/grid-decoy\.mjs\?v=[^']+)'/);
 assert.ok(decoy,'GRID UI must import its versioned signal mode');
 const decoyUrl=new URL(decoy[1],uiUrl);assert.ok(assets.includes(decoyUrl.pathname+decoyUrl.search));
 for(const m of fs.readFileSync(path.join(root,'assets/grid-decoy.mjs'),'utf8').matchAll(/from '(\.\/grid-[^']+)'/g)){const dependency=new URL(m[1],decoyUrl);assert.ok(assets.includes(dependency.pathname+dependency.search),dependency.href);}
});

test('A21 offline sharing precaches both shared link and result-image modules',()=>{const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'sw.js'),'utf8');const context={self:{addEventListener(){}},URL,Promise};vm.createContext(context);vm.runInContext(source,context);const assets=vm.runInContext('OFFLINE_ASSETS',context);for(const dep of ['stage-challenge.mjs?v=2','form-result-card.mjs?v=2'])assert.ok(assets.includes('/Formwheel/assets/'+dep));assert.ok(assets.includes('/Formwheel/shared/project-stay.mjs?v=20261229-a21'))});
