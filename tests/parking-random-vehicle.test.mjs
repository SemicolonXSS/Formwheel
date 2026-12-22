import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseParkingRound,VEHICLES,LEGACY_STAGE_COUNT,STAGES,dailySeed,seedRandom} from '../shared/parking-core.mjs';
const base={mode:'stage',index:2,vehicleChoice:'random',day:'2026-12-22',seed:123};
test('stage random draws all four models and records the actual vehicle',()=>{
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
 const seen=new Set();
 for(let i=1;i<=100;i++){
  const r=chooseParkingRound({...base,mode:'random',vehicleChoice:'3',seed:i,previous,newRound:true},()=> (i%13)/13);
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
 assert.equal(r.vehicleIndex,Math.floor(rng()*VEHICLES.length));
 assert.equal(r.runKey,'daily:'+base.day);
});
