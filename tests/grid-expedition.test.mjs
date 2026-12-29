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


// Studio schema, deterministic proof and boss regression.
import {BOSSES,BOSS_KEY,DRAFT_KEY,blankDraft,demoDraft,buildCustom,exportDraft,importDraft,readDraft,saveDraft,readBossRuns,recordBoss,solveStage,bossNext} from '../assets/grid-lab.mjs';
test('custom editor JSON roundtrip and structural rejection are bounded and inert',()=>{
 const d=demoDraft();assert.deepEqual(importDraft(exportDraft(d)),d);
 const malicious=JSON.stringify({...d,extra:'<script>alert(1)</script>',__proto__:null});assert.deepEqual(importDraft(malicious),d);assert.throws(()=>importDraft('x'.repeat(8193)),/8KB/);
 assert.throws(()=>importDraft('{"schema":2}'),/지원하지/);assert.throws(()=>importDraft(JSON.stringify({...d,turnLimit:999})),/범위/);
 assert.throws(()=>buildCustom({...d,rows:d.rows.map((r,i)=>i===1?r.replace('S','.'):r)}),/시작/);
 assert.throws(()=>buildCustom({...d,rows:d.rows.map((r,i)=>i===0?'#.#######':r)}),/외곽/);
 assert.throws(()=>buildCustom({...d,rows:d.rows.map((r,i)=>i===7?r.replace('G','.'):r)}),/게이트/);
 assert.throws(()=>blankDraft(14));
});
test('studio validates actual action route including consumable and boss, does not invent a win',()=>{
 const stage=buildCustom(demoDraft()),result=solveStage(stage);
 assert.equal(result.status,'solved');let s=startGame(stage);for(const a of result.actions)s=nextAction(stage,s,a);
 assert.equal(s.outcome,'clear');assert.equal(s.turn,result.turns);assert.equal(s.hp,result.hp);assert.ok(s.gates);assert.ok(result.actions.includes('potion'));
 assert.equal(solveStage(stage,{limit:1}).status,'limited');
 const locked=blankDraft(7);locked.rows=['#######','#S#..E#','#######','#.....#','#.....#','#.....#','#######'];assert.equal(solveStage(buildCustom(locked)).status,'impossible');
});
for(const [i,b] of BOSSES.entries())test('boss '+(i+1)+' has a proven legal, nontrivial clear route',()=>{
 const r=solveStage(b.stage);assert.equal(r.status,'solved');assert.ok(r.turns>=14);assert.ok(r.hp>0);
 let s=startGame(b.stage);for(const a of r.actions)s=nextAction(b.stage,s,a);assert.equal(s.outcome,'clear');assert.equal(s.hp,r.hp);assert.equal(s.gates,(1<<b.stage.gates.length)-1);
 // All bosses occupy regular legal floor, and patrol loop is itself legal.
 for(const f of b.stage.foes){assert.equal(b.stage.map[f.spawn],'.');if(f.route)for(let j=0;j<f.route.length;j++){const a=f.route[j],c=f.route[(j+1)%f.route.length];assert.equal(Math.abs(a%b.stage.w-c%b.stage.w)+Math.abs(Math.floor(a/b.stage.w)-Math.floor(c/b.stage.w)),1);assert.equal(b.stage.map[c],'.');}}
});
test('patrol, charge and alternating ward patterns differ with identical turn semantics',()=>{
 const base={...small,keys:[],gates:[],items:[],traps:[],start:16,startHp:5,startPotions:0,exit:18};
 const f={spawn:6,cadence:1,range:9,offset:0,damage:2};
 let s=nextAction({...base,foes:[{...f,pattern:'patrol',route:[6,7,12,11]}]},startGame({...base,foes:[f]}),'wait');assert.equal(s.foes[0],7);
 const charge={...base,foes:[{...f,pattern:'charger'}]};s=nextAction(charge,startGame(charge),'wait');assert.equal(s.hp,3);assert.equal(s.foes[0],6);assert.equal(bossNext(charge.foes[0],1),'추격 최대 2칸');
 const ward={...base,foes:[{...f,pattern:'warden'}]};s=nextAction(ward,startGame(ward),'wait');assert.equal(s.foes[0],6);assert.equal(bossNext(ward.foes[0],1),'본거지 복귀');s=nextAction(ward,s,'wait');assert.equal(s.foes[0],11);s=nextAction(ward,s,'wait');assert.equal(s.foes[0],6);
});
test('studio and boss records never modify campaign save or selected stage',()=>{
 const data=new Map([[LEGACY_KEY,'{"0":12}'],[SAVE_KEY,'{"0":{"turns":21,"hp":4}}'],[STAGE_KEY,'1']]),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const before=[...data.entries()];assert.ok(saveDraft(storage,demoDraft()));assert.deepEqual(readDraft(storage),demoDraft());
 const boss=readBossRuns(storage);assert.ok(recordBoss(boss,0,{turn:18,hp:3,outcome:'clear'},storage));assert.deepEqual(readBossRuns(storage),boss);assert.ok(data.has(BOSS_KEY));assert.ok(data.has(DRAFT_KEY));
 for(const [k,v] of before)assert.equal(data.get(k),v);
 assert.equal(recordBoss(boss,0,{turn:17,hp:0,outcome:'failed'},storage),false);
});

// SIGNAL DECOY: exact engine replay of every handcrafted puzzle, with separate records.
import {decoyTargets,DECOY_TURNS,DECOY_RANGE} from '../assets/grid-expedition.mjs';
import {DECOY_STAGES,DECOY_SAVE_KEY,DECOY_STAGE_KEY,readDecoyRuns,recordDecoy,selectedDecoy,saveSelectedDecoy} from '../assets/grid-decoy.mjs';
const decoyRoutes=JSON.parse(fs.readFileSync(new URL('./grid-decoy-solutions.json',import.meta.url)));
test('placement is free, limited, local and attractive for exactly 3 advancing turns',()=>{
 const st={...small,start:16,keys:[],gates:[],items:[],traps:[],startDecoys:2,startHp:3,foes:[{spawn:6,range:1,cadence:1,offset:0,damage:1}]};
 const original=startGame(st);assert.equal(DECOY_TURNS,3);assert.equal(DECOY_RANGE,3);assert.ok(decoyTargets(st,original).includes(7));assert.ok(!decoyTargets(st,original).includes(6));assert.ok(!decoyTargets(st,original).includes(0));
 let s=nextAction(st,original,{type:'decoy',tile:7});assert.equal(s.turn,0);assert.equal(s.decoys,1);assert.deepEqual(s.decoy,{tile:7,remaining:3});assert.equal(original.decoy,null);
 assert.deepEqual(nextAction(st,s,{type:'decoy',tile:16}).decoy,s.decoy);
 s=nextAction(st,s,'potion');assert.equal(s.turn,0);assert.equal(s.decoy.remaining,3);
 s=nextAction(st,s,'left');assert.equal(s.turn,0);assert.equal(s.decoy.remaining,3);
 s=nextAction(st,s,'wait');assert.equal(s.foes[0],7);assert.equal(s.decoy.remaining,2);
 s=nextAction(st,s,'wait');assert.equal(s.foes[0],7);assert.equal(s.decoy.remaining,1);
 s=nextAction(st,s,'wait');assert.equal(s.foes[0],7);assert.equal(s.decoy,null);assert.match(s.events.join(' '),/신호 종료/);
 // After expiry the old detection range returns, and an adjacent collision still hurts.
 s=nextAction(st,s,'wait');assert.equal(s.foes[0],7);
 const nearby={...s,pos:12};const hit=nextAction(st,nearby,'wait');assert.equal(hit.hp,nearby.hp-1);
 const empty={...s,decoys:0};assert.deepEqual(decoyTargets(st,empty),[]);assert.equal(nextAction(st,empty,{type:'decoy',tile:16}).decoys,0);
});
test('no placement through closed gates, on nonfloor targets, invalid stage or old campaign',()=>{
 const corridor={...small,map:'#####'+'#...#'+'#####'+'#...#'+'#####',start:6,exit:16,keys:[],gates:[7],items:[],traps:[],startDecoys:1};
 const st=startGame(corridor);assert.deepEqual(decoyTargets(corridor,st),[6]);assert.equal(nextAction(corridor,st,{type:'decoy',tile:8}).decoys,1);
 const legacy=startGame(STAGES[0]);assert.deepEqual(decoyTargets(STAGES[0],legacy),[]);
 assert.equal(nextAction(STAGES[0],legacy,{type:'decoy',tile:legacy.pos}).decoy,undefined);
});
for(const [i,d] of DECOY_STAGES.entries())test('SIGNAL DECOY stage '+(i+1)+' clears by exact legal replay with real foe diversion',()=>{
 const stage=d.stage;let s=startGame(stage),control=startGame(stage),changed=false,placed=0,activeBefore=false;
 for(const a of decoyRoutes[i]){
  const old=s;s=nextAction(stage,s,a);
  if(typeof a==='object'){assert.equal(s.decoys,old.decoys-1);assert.equal(s.turn,old.turn);placed++;activeBefore=true;}
  else{control=nextAction(stage,control,a);if(activeBefore&&s.foes.join()!==control.foes.join())changed=true}
  assert.notEqual(s.outcome,'failed');
 }
 assert.equal(s.outcome,'clear');assert.ok(s.hp>0&&s.turn<=stage.turnLimit);assert.ok(placed>0&&placed<=stage.startDecoys);assert.ok(changed);
 assert.equal(s.gates,(1<<stage.gates.length)-1);
 if(i===2){assert.equal(s.hp,5);assert.equal(control.hp,2)}
});
test('decoy progress and selected stage persist without editing existing records',()=>{
 const data=new Map([[LEGACY_KEY,'{"0":12}'],[SAVE_KEY,'{"0":{"turns":21,"hp":4}}'],[STAGE_KEY,'1'],[BOSS_KEY,'{"0":{"turns":22,"hp":3}}']]),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const before=[...data.entries()],runs=readDecoyRuns(storage);assert.equal(selectedDecoy(storage),0);assert.ok(saveSelectedDecoy(storage,5));assert.equal(selectedDecoy(storage),5);assert.equal(saveSelectedDecoy(storage,6),false);
 assert.equal(recordDecoy(runs,0,{outcome:'failed',turn:10,hp:0},storage),false);
 assert.equal(recordDecoy(runs,0,{outcome:'clear',turn:12,hp:4},storage),true);
 assert.equal(recordDecoy(runs,0,{outcome:'clear',turn:13,hp:5},storage),false);
 assert.deepEqual(readDecoyRuns(storage),runs);for(const[k,v]of before)assert.equal(data.get(k),v);
 assert.ok(data.has(DECOY_SAVE_KEY)&&data.has(DECOY_STAGE_KEY));assert.equal(selectedDecoy({getItem(){throw Error('blocked')}}),0);
});

import {tileAt} from '../assets/grid-expedition.mjs';
function crowdedDraft(symbol){
 const rows=Array.from({length:13},(_,y)=>Array.from({length:13},(_,x)=>!x||!y||x===12||y===12?'#':symbol));
 rows[1][1]='S';rows[11][11]='E';
 return {schema:1,rows:rows.map(r=>r.join('')),turnLimit:180,startHp:5,startPotions:0};
}
function snakeActions(){const a=[];for(let y=1;y<=11;y++){for(let x=0;x<10;x++)a.push(y%2?'right':'left');if(y!==11)a.push('down')}return a}
test('119 potions are distinct, including indices 31, 32, 63, 64, 118; all can be collected and are not duplicated',()=>{
 const d=crowdedDraft('P'),stage=buildCustom(importDraft(exportDraft(d)));assert.equal(stage.items.length,119);
 let s=startGame(stage);for(const a of snakeActions())s=nextAction(stage,s,a);
 assert.equal(s.outcome,'clear');assert.equal(s.potions,119);assert.equal(s.items,(1n<<119n)-1n);
 for(const i of stage.items)assert.equal(tileAt(stage,s,i),'floor');
 const restart=startGame(stage);assert.equal(restart.items,0n);assert.equal(tileAt(stage,restart,stage.items[118]),'potion');
});
test('59+ traps and potions trigger separately in actual serpentine play, free healing and no repeat damage',()=>{
 const d=crowdedDraft('P'),rows=d.rows.map(r=>[...r]);for(let y=1;y<12;y++)for(let x=1;x<12;x++)if(rows[y][x]==='P'&&(x+y)%2===1)rows[y][x]='T';
 const stage=buildCustom({...d,rows:rows.map(r=>r.join('')),startPotions:3});assert.equal(stage.traps.length,60);assert.equal(stage.items.length,59);
 let s=startGame(stage);for(const a of snakeActions()){if(s.hp<=3)s=nextAction(stage,s,'potion');s=nextAction(stage,s,a)}
 assert.equal(s.outcome,'clear');assert.equal(s.traps,(1n<<60n)-1n);assert.equal(s.items,(1n<<59n)-1n);
 for(const i of [...stage.traps,...stage.items])assert.equal(tileAt(stage,s,i),'floor');
});
test('each object type occupies the physical maximum, and dense validation is bounded',()=>{
 const m=buildCustom(crowdedDraft('M')),l=buildCustom(crowdedDraft('L')),t=buildCustom(crowdedDraft('T'));assert.equal(m.foes.length,119);assert.equal(l.lasers.length,119);assert.equal(t.traps.length,119);
 const start=startGame(m);assert.equal(nextAction(m,start,'wait').turn,1);assert.equal(nextAction(l,startGame(l),'wait').turn,1);
 const limited=solveStage(m,{limit:1,timeMs:50});assert.ok(['limited','impossible'].includes(limited.status));assert.ok(limited.visited<=2);
});
test('mixed dense map keeps import/export, proof and gameplay intact without legacy limits',()=>{
 const rows=['#############','#S.........E#','#############',...Array.from({length:9},(_,i)=>'#'+(i<3?'PPPPPPPPPPP':i<6?'TTTTTTTTTTT':i===6?'MMMMMMMMMMM':i===7?'LLLLLLLLLLL':'VVVVVVVVVVV')+'#'),'#############'];
 const draft={schema:1,rows,turnLimit:180,startHp:5,startPotions:0}, stage=buildCustom(importDraft(exportDraft(draft)));
 assert.equal(stage.items.length,33);assert.equal(stage.traps.length,33);assert.equal(stage.foes.length,11);assert.equal(stage.lasers.length,22);
 const proof=solveStage(stage);assert.equal(proof.status,'solved');assert.equal(proof.turns,10);
 assert.equal(proof.actions.reduce((s,a)=>nextAction(stage,s,a),startGame(stage)).outcome,'clear');
});
