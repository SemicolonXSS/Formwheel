import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {STAGES,STAGE_COUNT,MAX_HP,startGame,nextAction,laserActive,laserWarning,monsterMoves,generateStage,readProgress,record,unlocked,selectedStage,saveSelectedStage,STAGE_KEY,SAVE_KEY,LEGACY_KEY} from '../assets/grid-expedition.mjs';
const routes=JSON.parse(fs.readFileSync(new URL('./grid-solutions.json',import.meta.url)));
const decode={U:'up',D:'down',L:'left',R:'right',W:'wait',P:'potion'};
const small={number:1,w:5,h:5,map:'#####'+'#...#'+'#...#'+'#...#'+'#####',start:6,exit:18,keys:[7],gates:[12],items:[11],traps:[16],lasers:[],foes:[],turnLimit:20,startHp:5,startPotions:1};
test('30 distinct reproducible stages, real foes and lasers scaled across 3 chapters',()=>{
 assert.equal(STAGES.length,STAGE_COUNT);assert.equal(new Set(STAGES.map(s=>s.map)).size,30);
 for(const [i,s] of STAGES.entries()){
  assert.deepEqual(s,generateStage(i,s.seed));assert.ok(s.foes.length>=Math.floor(i/10)+1);assert.ok(s.lasers.length>=Math.floor(i/10)+1);
  assert.equal(s.keys.length,s.gates.length);assert.ok(s.map[s.start]!== '#'&&s.map[s.exit]!=='#');
  assert.equal(new Set([s.start,s.exit,...s.keys,...s.gates,...s.items,...s.traps,...s.foes.map(f=>f.spawn)]).size,2+s.keys.length+s.gates.length+s.items.length+s.traps.length+s.foes.length);
 }
});
test('difficulty ramps from a forgiving opening to faster, more dangerous final stages',()=>{
 const early=STAGES.slice(0,7),late=STAGES.slice(25);
 for(const s of early){assert.equal(s.startPotions,2);assert.ok(s.foes.every(f=>f.damage===1&&f.cadence>=5&&f.range<=3));assert.ok(s.lasers.every(l=>l.damage===1&&l.period>=6))}
 for(const s of late){assert.equal(s.startHp,4);assert.equal(s.startPotions,1);assert.ok(s.foes.every(f=>f.damage===3&&f.cadence===2&&f.range>=7));assert.ok(s.lasers.every(l=>l.damage===2&&l.period===3));assert.equal(s.keys.length,2)}
});
test('selected stage survives reload and never unlocks a locked stage or alters records',()=>{
 const data=new Map([[LEGACY_KEY,'{"0":12,"1":20}']]),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const progress=readProgress(storage);assert.equal(selectedStage(progress,storage),0);
 assert.equal(saveSelectedStage(progress,2,storage),true);assert.equal(selectedStage(readProgress(storage),storage),2);
 assert.equal(saveSelectedStage(progress,3,storage),false);assert.equal(selectedStage(progress,storage),2);
 for(const raw of ['30','-1','3','2.5','oops','9999999999999999999999']){data.set(STAGE_KEY,raw);assert.equal(selectedStage(progress,storage),0)}
 assert.equal(data.get(LEGACY_KEY),'{"0":12,"1":20}');assert.equal(data.has(SAVE_KEY),false);
 const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 assert.equal(selectedStage(progress,blocked),0);assert.equal(saveSelectedStage(progress,2,blocked),false);
});
for(const [i,stage] of STAGES.entries())test('known valid action route clears stage '+stage.number+' using exact gameplay mechanics',()=>{
 let s=startGame(stage);
 for(const c of routes[i])s=nextAction(stage,s,decode[c]);
 assert.equal(s.outcome,'clear');assert.ok(s.hp>0);assert.ok(s.turn<=stage.turnLimit);assert.equal(s.gates,(1<<stage.gates.length)-1);if(i<7)assert.ok(s.hp>=4,'opening stage should have a forgiving clear route');
});
test('wall and locked door do not advance turns; key opens required gate; exit cannot be bypassed',()=>{
 const s=startGame(small);assert.equal(nextAction(small,s,'up').turn,0);
 const bypass={...s,pos:17};assert.equal(nextAction(small,bypass,'right').outcome,'playing');assert.equal(nextAction(small,bypass,'right').turn,0);
 let a=nextAction(small,s,'down');assert.equal(nextAction(small,a,'right').turn,a.turn);
 a=nextAction(small,s,'right');assert.equal(a.keyCount,1);a=nextAction(small,a,'down');assert.equal(a.keyCount,0);assert.equal(a.gates,1);
 a=nextAction(small,a,'right');a=nextAction(small,a,'down');assert.equal(a.outcome,'clear');
});
test('laser warns exactly one action before damage; waiting and moving can avoid a shot',()=>{
 const laser={cells:[7,8],orientation:'h',period:4,offset:2},stage={...small,lasers:[laser]};
 assert.ok(laserWarning(laser,0));assert.ok(laserActive(laser,1));
 const hit=nextAction(stage,startGame(stage),'right');assert.equal(hit.hp,3);
 let safe=nextAction(stage,startGame(stage),'wait');safe=nextAction(stage,safe,'right');assert.equal(safe.hp,5);
});
test('sensor monster chases, attacks at cadence and failure blocks more actions',()=>{
 const foe={spawn:8,cadence:1,range:5,offset:0,damage:3},stage={...small,foes:[foe]};
 assert.equal(monsterMoves(foe,1),true);
 let s=nextAction(stage,startGame(stage),'wait');assert.equal(s.foes[0],7);
 s=nextAction(stage,s,'wait');assert.equal(s.hp,2);assert.equal(s.foes[0],8);
 s=nextAction(stage,s,'wait');s=nextAction(stage,s,'wait');assert.equal(s.hp,0);assert.equal(s.outcome,'failed');assert.equal(nextAction(stage,s,'right'),s);
});
test('potions heal only 2 energy without consuming a turn; traps consume energy; turn deadline causes failure',()=>{
 const stage={...small,turnLimit:4};let s=nextAction(stage,startGame(stage),'down');assert.equal(s.potions,2);
 s=nextAction(stage,s,'down');assert.equal(s.hp,4);
 s=nextAction(stage,s,'potion');assert.equal(s.hp,5);assert.equal(s.potions,1);assert.equal(s.turn,2);
 s=nextAction(stage,s,'wait');assert.equal(s.turn,3);assert.equal(s.outcome,'playing');s=nextAction(stage,s,'wait');assert.equal(s.outcome,'failed');
});
test('potion pickup always stocks one without healing, including damaged and full-health players',()=>{
 const initial=startGame(small),hurt={...initial,hp:2};
 const stored=nextAction(small,hurt,'down');
 assert.equal(stored.hp,2);assert.equal(stored.potions,2);assert.equal(stored.turn,1);assert.match(stored.events.join(' '),/포션 \+1.*보관/);
 const full=nextAction(small,initial,'down');
 assert.equal(full.hp,5);assert.equal(full.potions,2);
 const returned=nextAction(small,nextAction(small,stored,'up'),'down');
 assert.equal(returned.hp,2);assert.equal(returned.potions,2);
 const manual=nextAction(small,stored,'potion');
 assert.equal(manual.hp,4);assert.equal(manual.potions,1);assert.equal(manual.turn,stored.turn);
 const capped=nextAction(small,manual,'potion');
 assert.equal(capped.hp,5);assert.equal(capped.potions,0);assert.equal(capped.turn,stored.turn);assert.match(capped.events.join(' '),/에너지 \+1/);
 const noNeed=nextAction(small,full,'potion');
 assert.equal(noNeed.hp,5);assert.equal(noNeed.turn,full.turn);assert.equal(noNeed.potions,2);
 const empty=nextAction(small,{...stored,potions:0},'potion');assert.equal(empty.turn,stored.turn);assert.equal(empty.hp,2);
 const dangerous={...small,lasers:[{cells:[11],orientation:'h',period:4,offset:2}]};
 const hit=nextAction(dangerous,{...initial,hp:4},'down');assert.equal(hit.hp,2);assert.equal(hit.potions,2);assert.match(hit.events.join(' '),/보관.*레이저 피격/);
});
test('manual potion never advances a hazard or enemy cycle even on the last turn',()=>{
 const stage={...small,turnLimit:2,lasers:[{cells:[6,7],orientation:'h',period:4,offset:1}],foes:[{spawn:7,cadence:1,range:4,offset:0,damage:2}]};
 const prior={...startGame(stage),hp:3,turn:1};
 assert.equal(laserWarning(stage.lasers[0],prior.turn),true);
 const healed=nextAction(stage,prior,'potion');
 assert.equal(healed.hp,5);assert.equal(healed.potions,0);assert.equal(healed.turn,prior.turn);
 assert.equal(healed.pos,prior.pos);assert.deepEqual(healed.foes,prior.foes);
 assert.equal(healed.outcome,'playing');assert.equal(laserWarning(stage.lasers[0],healed.turn),true);
 const waited=nextAction(stage,healed,'wait');assert.equal(waited.turn,2);assert.ok(waited.hp<5);assert.equal(waited.outcome,'failed');
 const failed={...prior,outcome:'failed',hp:0};assert.equal(nextAction(stage,failed,'potion'),failed);
});
test('legacy records preserved; campaign scores unlock and persist separately; failed attempts never save',()=>{
 const data=new Map([[LEGACY_KEY,'{"0":12,"1":20}']]),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const p=readProgress(storage);assert.equal(unlocked(p),2);assert.equal(record(p,2,{outcome:'failed',turn:2,hp:0},storage),false);
 assert.equal(record(p,2,{outcome:'clear',turn:15,hp:2},storage),true);assert.equal(unlocked(p),3);
 assert.equal(record(p,2,{outcome:'clear',turn:15,hp:1},storage),false);
 assert.equal(record(p,2,{outcome:'clear',turn:15,hp:3},storage),true);
 assert.equal(data.get(LEGACY_KEY),'{"0":12,"1":20}');assert.equal(JSON.parse(data.get(SAVE_KEY))['2'].hp,3);
 assert.deepEqual(readProgress(storage),p);
});
