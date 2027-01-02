'use strict';
// Independent test oracle: derive exact expectations from the canonical source
// roster, not from rendered DOM rows or Settings Lens implementation output.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.resolve(__dirname,'../../assets/app.js'),'utf8');
const literal=src.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)?.[1];
assert.ok(literal,'Canonical project roster not found');
const catalog=vm.runInNewContext(literal,Object.create(null),{timeout:1000});
function deriveCatalogExpectations(catalog){
 assert.ok(Array.isArray(catalog)&&catalog.length,'Empty canonical project roster');
 const active=catalog.filter(p=>!p.mergedInto&&!p.retired);
 assert.equal(new Set(active.map(p=>p.name)).size,active.length,'Every active project must have a unique name');
 const visible=active.filter(p=>!p.hubHidden);
 const settings=active.filter(p=>!p.hubHidden||['PLAY PASSPORT','TIME CAPSULE'].includes(p.name));
 for(const p of settings){
  const u=new URL(p.url,'https://semicolonxss.github.io/');
  assert.ok(u.origin==='https://semicolonxss.github.io'&&/^\/Formwheel(?:\/|_[A-Za-z0-9_-]+\/)/i.test(u.pathname),'Unexpected Settings Lens route '+p.name);
 }
 return Object.freeze({hubVisibleCount:visible.length,settingsCount:settings.length+1,expectedSettingsNames:Object.freeze(['HUB',...settings.map(p=>p.name)].sort())});
}
module.exports=Object.freeze({deriveCatalogExpectations,...deriveCatalogExpectations(catalog)});
