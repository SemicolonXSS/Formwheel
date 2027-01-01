import test from 'node:test';import assert from 'node:assert/strict';
import {LEVELS,prepare,advance,solve,transform} from '../assets/slide-core.mjs';
test('80 original PDF stages and exact original minimum counts',()=>{assert.equal(LEVELS.length,80);for(const [i,l] of LEVELS.entries()){assert.equal(l.id,i+1);const m=prepare(l);const path=solve(m);assert.equal(path.length,l.best);let state=m.initial;let clear=false;for(const d of path){const r=advance(m,state,d);state=r.state;clear=r.clear}assert.equal(clear,true)}});
test('all 640 rotation and reflection variants preserve minimum distance',()=>{for(const l of LEVELS)for(let rot=0;rot<4;rot++)for(const flip of [true,false])assert.equal(solve(prepare(transform(l,rot,flip))).length,l.best)});

import fs from 'node:fs';
test('no gameplay hints, route solver or optimal move count before clear',()=>{const html=fs.readFileSync(new URL('../slide.html',import.meta.url),'utf8');const ui=fs.readFileSync(new URL('../assets/slide-ui.mjs',import.meta.url),'utf8');assert.doesNotMatch(html,/id=[\"'](?:hint|best)[\"']/);assert.doesNotMatch(ui,/\bsolve\s*\(|\$\(['\"](?:hint|best)['\"]\)/);assert.match(ui,/최적 경로 달성/);});
