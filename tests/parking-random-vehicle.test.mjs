import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseParkingRound,VEHICLES,LEGACY_STAGE_COUNT,STAGES,dailySeed,seedRandom} from '../shared/parking-core.mjs';
const base={mode:'stage',index:2,vehicleChoice:'random',day:'2026-12-22',seed:123};
test('stage random draws every model and records the actual vehicle',()=>{
 for(let i=0;i<VEHICLES.length;i++){
  const r=chooseParkingRound(base,()=> (i+.5)/VEHICLES.length);
  assert.equal(r.vehicleIndex,i);
  assert.equal(r.runKey,'stage:2:'+i);
  assert.equal(chooseParkingRound({...base,previous:r},()=>{throw Error('retry rerolled')}).vehicleIndex,i);
  const next=chooseParkingRound({...base,index:3,previous:r,newRound:true},()=>0);
  assert.notEqual(next.vehicleIndex,i);
  assert.equal(next.runKey,'stage:3:'+next.vehicleIndex);
 }
});
test('infinite random always selects random vehicles regardless of user preference; retries keep the round',()=>{
 let previous=null;
 const seen=new Set(), random=seedRandom(987654321);
 for(let i=1;i<=256;i++){
  const r=chooseParkingRound({...base,mode:'random',vehicleChoice:'3',seed:i,previous,newRound:true},random);
  assert.ok(r.index>=0&&r.index<STAGES.length);
  assert.notEqual(r.vehicleIndex,previous?.vehicleIndex);
  assert.equal(r.runKey,'');
  assert.equal(chooseParkingRound({...base,mode:'random',previous:r},()=>{throw Error('retry rerolled')}),r);
  seen.add(r.vehicleIndex);
  previous=r;
 }
 assert.equal(seen.size,VEHICLES.length);
});
test('fixed selection and daily seeded model remain unchanged',()=>{
 assert.equal(chooseParkingRound({...base,vehicleChoice:'3'}).vehicleIndex,3);
 const r=chooseParkingRound({...base,mode:'daily'},()=>{throw Error('daily used random')});
 const rng=seedRandom(dailySeed(base.day));
 assert.equal(r.index,Math.floor(rng()*LEGACY_STAGE_COUNT));
 assert.equal(r.vehicleIndex,Math.floor(rng()*4));
 assert.equal(r.runKey,'daily:'+base.day);
});

test('new daily challenges include the expanded fleet without changing old days',()=>{
 const day='2026-12-24',rng=seedRandom(dailySeed(day));
 rng();
 const r=chooseParkingRound({...base,day,mode:'daily'});
 assert.equal(r.vehicleIndex,Math.floor(rng()*VEHICLES.length));
 assert.equal(VEHICLES.length,20);
 assert.deepEqual(VEHICLES.slice(16,20).map(v=>v.name),["경운기","트랙터","픽시","자전거"]);
 assert.deepEqual(VEHICLES.slice(0,4).map(v=>v.name),['경차','세단','SUV','버스']);
});

test('expanded fleet fits all stage entry and target poses',async()=>{
 const {makeStage,blocked,parked}=await import('../shared/parking-core.mjs');
 for(let index=0;index<STAGES.length;index++)for(const v of VEHICLES)for(const seed of [0,1,20261220,987654321,4294967295]){
  const stage=makeStage(index,v,seed);
  const goal={...stage.target,length:v.length,width:v.width};
  assert.ok(!blocked(stage.start,stage),`${stage.name} / ${v.name} / ${seed}: start blocked`);
  assert.ok(!blocked(goal,stage),`${stage.name} / ${v.name} / ${seed}: goal blocked`);
  assert.ok(parked(goal,stage,0));
 }
});

