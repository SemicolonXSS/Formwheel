'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.resolve(__dirname,'../assets/app.js'),'utf8');
const catalogue=src.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[0];
const labels=src.slice(src.indexOf('const categoryLabel ='),src.indexOf('/* ======================================================\n   RENDER'));
const helpers=src.slice(src.indexOf('const hubDurationGroups ='),src.indexOf('const durationFilter=document'));
const ctx=vm.createContext({});vm.runInContext(catalogue+'\n'+labels+'\n'+helpers+'\nglobalThis.api={projects,hubDuration,hubTokens,hubSearchMatches,hubControlHints,hubDurationLabels,hubConnectionLabel,hubConnectionMatches}',ctx);
const {projects,hubDuration,hubTokens,hubSearchMatches,hubControlHints,hubConnectionLabel,hubConnectionMatches}=ctx.api;
const active=projects.filter(p=>!p.mergedInto&&!p.retired),p=name=>active.find(p=>p.name===name);
test('catalogue retains 78 registered cards and old merge links',()=>{assert.equal(active.length,78);assert.equal(new Set(active.map(p=>p.name)).size,78);assert.equal(projects.find(p=>p.name==='Whiteboard').mergedInto,'Paint');assert.equal(projects.find(p=>p.name==='Atom').mergedInto,'EDU');assert.equal(p('FORM SLIDE').url,'https://semicolonxss.github.io/Formwheel/slide.html');assert.match(p('CODE').description,/블록 코딩/);assert.match(p('DAILY CHALLENGE').description,/Random Lab/);});
test('tokenized queries match each word anywhere, independent of order, whitespace, case and width',()=>{for(const q of ['미로 전략','전략 미로','  레이저   Grid  ','ＧＲＩＤ 센티널'])assert(hubSearchMatches(p('Grid'),hubTokens(q)),q);assert(hubSearchMatches(p('CODE'),hubTokens('코드 C++')));assert(hubSearchMatches(p('FORM LAW'),hubTokens('법칙 토큰')));assert(!hubSearchMatches(p('Grid'),hubTokens('레이저 스파이')));assert.equal(hubTokens('GRID grid').length,1);assert(hubSearchMatches(p('Grid'),hubTokens('')));});
test('all game estimates use stated buckets or explicit unclassified, non-games are free-use',()=>{for(const x of active)assert(['quick','short','long','free','unknown'].includes(hubDuration(x)));assert.equal(hubDuration(p('Reflex')),'quick');assert.equal(hubDuration(p('FORM PARKING')),'short');assert.equal(hubDuration(p('Sudoku')),'long');assert.equal(hubDuration(p('CODE')),'free');assert(active.filter(x=>hubDuration(x)==='quick').length>=3);});
test('control data uses supported labels and unlisted controls remain unknown',()=>{assert(hubControlHints.Grid.includes('키보드'));assert(hubControlHints.Reflex.includes('터치'));assert(!hubControlHints.PREDICT);assert(Object.keys(hubControlHints).every(n=>active.some(p=>p.name===n)));assert(Object.values(hubControlHints).flat().every(x=>['키보드','터치','마우스'].includes(x)));});

test('integrated routes stay in economy catalogue but are hidden from Hub cards',()=>{assert.equal(active.length,78);assert.equal(active.filter(p=>!p.hubHidden).length,74);assert.deepEqual(Array.from(active.filter(p=>p.hubHidden),p=>p.name).sort(),['DAILY CHALLENGE','Game Festival','PLAY PASSPORT','TIME CAPSULE'].sort());});

test('confirmed multiplayer modes and descriptions match published project entry points',()=>{
 for(const name of ['FORM PARKING','Grid','Maze','Optical Chaos','FORM ECHO','FORM LAW','DUAL ORBIT','Pulse','Territory','Scribble','Wheel','Quiz','Dice Duel','Fate','Balance','Vault','Risk','Check']){
   assert.equal(p(name).mode,'both',name);
   assert.equal(p(name).connection,'online',name);
 }
 assert.match(p('PREDICT').description,/프로젝트 경매/);
 assert.match(p('FORM GROUP').description,/친구 1명.*15개.*그룹을 열어 둔/);
 assert.match(p('Board').description,/11가지 모드/);
 assert.deepEqual(Array.from(hubControlHints.Board),['키보드','터치','마우스']);
});

test('online support preserves explicitly available offline and local play',()=>{
 for(const name of ['FORM PARKING','Grid','Maze','Optical Chaos','FORM ECHO','FORM LAW','DUAL ORBIT','Pulse','Territory','Fate','Balance']){
   assert(hubConnectionMatches(p(name),'online'),name);
   assert(hubConnectionMatches(p(name),'offline'),name);
   assert.equal(hubConnectionLabel(p(name)),'온라인 · 오프라인',name);
   assert(hubSearchMatches(p(name),hubTokens('오프라인')),name);
 }
 assert(!hubConnectionMatches(p('FORM GROUP'),'offline'));
 assert(!hubConnectionMatches(p('FORM SLIDE'),'online'));
});
