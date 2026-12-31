'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const source=read('shared/form-genesis.js');
function fixture({saved=null,page=false,query='',blocked=false}={}){
 let value=saved&&JSON.stringify(saved),target='10',submit=null;
 const result={hidden:true,textContent:''},status={textContent:''},links=[];
 const form={addEventListener(type,fn){if(type==='submit')submit=fn;else assert.equal(type,'change');}};
 const main={after(link){links.push(link);},prepend(){throw Error('Legacy hub insertion');}};
 const location={search:query,href:''},window={};
 const document={currentScript:{dataset:page?{genesisPage:'1'}:{hub:'1'}},querySelector:selector=>selector==='main'?main:null,getElementById:id=>({'genesis-form':form,'genesis-result':result,'genesis-status':status}[id]),createElement:()=>({style:{},dataset:{}})};
 const sessionStorage={getItem:()=>value,setItem(k,v){if(blocked)throw Error('blocked');value=v;}};
 vm.runInNewContext(source,{window,document,location,sessionStorage,URLSearchParams,FormData:class{get(name){return name==='target'?target:null;}}});
 return {api:window.FormGenesis,location,result,status,links,submit:(v='10')=>{target=v;submit({preventDefault(){}})},state:()=>JSON.parse(value)};
}
test('GENESIS is registered once in the authoritative catalogue, not injected into hub',()=>{
 const app=read('assets/app.js'),hub=read('index.html'),page=read('genesis.html');
 const declaration=app.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/);
 assert.ok(declaration,'authoritative catalogue declaration');
 const registry=vm.runInNewContext(declaration[1]);
 const entries=registry.filter(p=>/genesis/i.test(p.name)||new URL(p.url).pathname==='/Formwheel/genesis.html');
 assert.equal(entries.length,1);assert.equal(entries[0].category,'game');
 assert.equal(entries[0].url,'https://semicolonxss.github.io/Formwheel/genesis.html');
 assert.doesNotMatch(hub,/form-genesis\.js|FORM GENESIS · 연계 도전/);
 assert.match(page,/name="target" value="10" checked/);
 assert.match(read('catalogue.html'),/genesis\.html/);
 assert.match(read('sw.js'),/\/Formwheel\/genesis\.html/);
 assert.doesNotThrow(()=>fixture());
});
test('start, optical bonus, rhythm and completion preserve session data',()=>{
 for(const target of ['5','10','20','30']){
  const start=fixture({page:true});start.submit(target);
  assert.deepEqual(start.state(),{stage:'optical',bonus:0,target:Number(target)});
  assert.equal(start.location.href,'./optical-chaos.html?genesis=1');
  const optical=fixture({saved:start.state(),query:'?genesis=1'});
  optical.api.optical(1,false);optical.api.optical(1,false);
  assert.deepEqual(optical.state(),{stage:'rhythm',bonus:2,target:Number(target)});
  assert.equal(optical.links.length,1);assert.equal(optical.links[0].href,'./polyrhythm.html?genesis=1');
  const rhythm=fixture({saved:optical.state(),query:'?genesis=1'});
  assert.equal(rhythm.api.rhythm().bonus,2);
  rhythm.api.finish(Number(target));rhythm.api.finish(Number(target));
  assert.equal(rhythm.links.length,1);assert.equal(rhythm.links[0].href,'./genesis.html?genesis=1');
  const results=fixture({page:true,saved:rhythm.state()});
  assert.equal(results.result.hidden,false);assert.match(results.result.textContent,/CLEAR/);
 }
});
test('help, attempts, ordinary modes, validation and storage errors',()=>{
 const f=fixture();
 assert.deepEqual([f.api.bonus(1,false),f.api.bonus(2,false),f.api.bonus(3,false),f.api.bonus(4,false),f.api.bonus(1,true)],[2,1,1,0,0]);
 const normal=fixture({saved:{stage:'optical',bonus:0,target:10}});
 normal.api.optical(1,false);assert.equal(normal.state().stage,'optical');assert.equal(normal.links.length,0);
 const fail=fixture({page:true,saved:{stage:'done',bonus:0,target:10,success:3}});
 assert.match(fail.result.textContent,/RETRY/);
 fail.submit('999');assert.equal(fail.location.href,'');
 const blocked=fixture({page:true,blocked:true});blocked.submit();assert.match(blocked.status.textContent,/세션 저장/);assert.equal(blocked.location.href,'');
});
