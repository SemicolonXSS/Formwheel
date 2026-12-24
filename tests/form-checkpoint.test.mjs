import test from 'node:test';import assert from 'node:assert';import {createStore} from '../shared/form-checkpoint.mjs';
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
test('limit, persistence, edit, auto',()=>{const s=mem(),a=createStore(s,'p');for(let i=0;i<5;i++)a.add('n'+i,{i});assert.throws(()=>a.add('x',{}));
 const b=createStore(s,'p'),id=b.read().slots[0].id;b.rename(id,'r');a.overwrite(id,{i:9});a.setAuto({z:1});
 assert.deepEqual([b.read().slots[0].name,b.read().slots[0].data.i,b.read().auto.data.z],['r',9,1]);b.remove(id);assert.equal(a.read().slots.length,4)});
test('corrupt backup, newer version preserved',()=>{const s=mem(),k='formwheel.checkpoint.v1.p';s.setItem(k,'{bad');assert.equal(createStore(s,'p').read().slots.length,0);assert.equal(s.getItem(k+'.corrupt'),'{bad');
 s.setItem(k,'{"v":2}');assert.throws(()=>createStore(s,'p').add('a',{}));assert.equal(s.getItem(k),'{"v":2}')});
