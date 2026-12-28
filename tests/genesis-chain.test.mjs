import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {resultCardData,drawResultCard} from '../assets/form-result-card.mjs';
const src=readFileSync(new URL('../shared/form-genesis.js',import.meta.url),'utf8');
function boot({length=2,target=10,search='?genesis=1',stored}={}){
 let val=stored??JSON.stringify({stage:'optical',bonus:0,target,...(length>2?{length,steps:[]}: {})});let links=[];
 const main={after(a){links.push(a)}};const sessionStorage={getItem:()=>val,setItem:(k,v)=>val=v};
 const document={currentScript:{dataset:{}},querySelector:q=>q==='main'?main:null,createElement:()=>({dataset:{},style:{}})};
 const window={};vm.runInNewContext(src,{window,sessionStorage,document,location:{search},URLSearchParams,Number,JSON});
 return {g:window.FormGenesis,links,value:()=>JSON.parse(val)};
}
test('original two-game path and exact v1 data shape preserved',()=>{const a=boot();a.g.optical(1,false);assert.deepEqual(a.value(),{stage:'rhythm',bonus:2,target:10});a.g.finish(10);assert.deepEqual(a.value(),{stage:'done',bonus:2,target:10,success:10});assert.match(a.links.at(-1).textContent,/CLEAR/);});
for(const length of [3,4,5])test(length+' real stage transitions, no skip or duplicate',()=>{
 const a=boot({length});a.g.complete('parking',{metric:1,clean:true});assert.equal(a.value().stage,'optical');
 a.g.optical(1,false);assert.equal(a.value().stage,'rhythm');a.g.finish(10,true);assert.equal(a.value().stage,'grid');assert.equal(a.value().bonus,2);
 a.g.complete('grid',{metric:21,clean:false});assert.equal(a.value().bonus,0);a.g.complete('grid',{metric:99,clean:true});
 if(length>=4){assert.equal(a.value().stage,'orbit');a.g.complete('orbit',{metric:3100,clean:true});}
 if(length===5){assert.equal(a.value().stage,'parking');assert.equal(a.value().bonus,2);a.g.complete('parking',{metric:14.5,clean:true})}
 assert.equal(a.value().steps.length,length);assert.equal(a.value().stage,'done');assert.equal(a.value().clear,true);
 assert.equal(a.value().steps[2].metric,21);assert.match(a.links.at(-1).textContent,/CLEAR/);
});
test('failed rhythm terminates expedition without inventing a clear',()=>{const a=boot({length:5});a.g.optical(4,true);a.g.finish(3,false);assert.equal(a.value().stage,'done');assert.equal(a.value().clear,false);assert.equal(a.value().steps.length,2);assert.match(a.links.at(-1).textContent,/RETRY/)});
test('no active route and invalid metrics cannot advance',()=>{const a=boot({length:3,search:''});a.g.optical(1,false);assert.equal(a.value().stage,'optical');const b=boot({length:3});b.g.optical(1,false);b.g.finish(10);b.g.complete('grid',{metric:Infinity,clean:true});assert.equal(b.value().stage,'grid')});
test('share card contains only actual hook values and caps unsafe metadata',()=>{const d=resultCardData({game:'GRID',detail:'STAGE 1',stats:[['턴','21']],url:'javascript:alert(1)',practice:true});assert.deepEqual(d.stats,[['턴','21']]);assert.equal(d.url,'https://semicolonxss.github.io/Formwheel/');assert.equal(d.practice,true);assert.equal(resultCardData({game:'GRID'}),null);const texts=[];const canvas={getContext:()=>({createLinearGradient:()=>({addColorStop(){}}),fillRect(){},measureText:s=>({width:s.length*8}),fillText:s=>texts.push(s)})};drawResultCard(canvas,d);assert.ok(texts.includes('연습 · 비공식 결과'));assert.ok(texts.includes('21'));assert.equal(canvas.width,1080);assert.equal(canvas.height,680)});
