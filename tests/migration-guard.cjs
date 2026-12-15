// FORM MIGRATION GUARD: execute actual legacy readers against synthetic storage.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const read = p => fs.readFileSync(p,'utf8');
const code = read('code.html');
const loop = read('loop.html');
const restore = code.match(/function restoreWorkspace\(\)\{[^\n]+\}/)?.[0];
const loopReader = loop.split('\n').find(l=>l.startsWith("try{const saved=JSON.parse(localStorage.getItem('formwheel-loop-v2'))"));
assert.ok(restore && loopReader,'Storage reader changed: review compatibility fixtures');
function workspace(raw){
 const ctx={localStorage:{getItem:()=>raw},language:{value:'fw'},current:-1,starters:{fw:'',python:''},problems:[{langs:['python']}],workspaceKey:'fw-code-workspace-v1'};
 vm.runInNewContext(restore+';restoreWorkspace()',ctx,{timeout:1000});
 return [ctx.language.value,ctx.current];
}
function rhythm(raw){
 const ctx={localStorage:{getItem:()=>raw},enabled:Array(16).fill(false),rhythmEnabled:[false,false],patterns:[0,1],bpm:120,volume:.7,$:()=>({})};
 vm.runInNewContext(loopReader,ctx,{timeout:1000});
 return ctx;
}
test('Code legacy workspace restores language and problem',()=>assert.deepEqual(workspace('{"language":"python","current":0}'),['python',0]));
test('Code invalid problem preserves default',()=>assert.deepEqual(workspace('{"language":"python","current":999}'),['python',-1]));
test('Code corrupt JSON preserves defaults',()=>assert.deepEqual(workspace('{'),['fw',-1]));
test('LOOP legacy save without rhythm or volume',()=>{const r=rhythm(JSON.stringify({enabled:Array(16).fill(true),bpm:90}));assert.equal(r.enabled.every(Boolean),true);assert.equal(r.bpm,90);assert.equal(r.volume,.7)});
test('LOOP malformed save preserves defaults',()=>{const r=rhythm('{');assert.equal(r.bpm,120);assert.equal(r.enabled.some(Boolean),false)});
test('LOOP clamps out-of-range settings',()=>{const r=rhythm(JSON.stringify({enabled:Array(16).fill(false),bpm:999,volume:2}));assert.equal(r.bpm,240);assert.equal(r.volume,1)});
